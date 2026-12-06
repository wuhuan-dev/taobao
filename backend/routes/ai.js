/**
 * routes/ai.js —— AI 导购客服接口
 * 学号：24001011028 姓名：wuhuan 时间：2026-12-06
 * 统一响应格式：{ code, msg, data }，code 为 0 表示成功
 */
const express = require('express');
const store = require('../services/store');
const { chatCompletion, streamChatCompletion } = require('../services/llm');
const { prepareContext } = require('../services/context');
const { SYSTEM_PROMPT } = require('../prompts/system');

const router = express.Router();
const ok = (res, data, msg = 'ok') => res.json({ code: 0, msg, data });
const fail = (res, code, msg) => res.json({ code, msg, data: null });

// 服务与大模型配置（不含密钥）
router.get('/config', (req, res) => {
  ok(res, {
    model: process.env.LLM_MODEL || '',
    baseUrl: process.env.LLM_BASE_URL || '',
    keyConfigured: Boolean(process.env.LLM_API_KEY),
    contextTokenBudget: Number(process.env.CONTEXT_TOKEN_BUDGET || 3000)
  });
});

// 系统提示词（用于报告截图取证）
router.get('/prompt', (req, res) => ok(res, { system: SYSTEM_PROMPT }));

// 会话列表
router.get('/conversations', (req, res) => ok(res, store.list()));

// 新建会话
router.post('/conversations', (req, res) => {
  const title = (req.body && req.body.title ? String(req.body.title) : '').trim().slice(0, 30);
  ok(res, store.create(title || '新会话'));
});

// 会话详情（含历史消息与摘要）
router.get('/conversations/:id', (req, res) => {
  const conv = store.get(req.params.id);
  if (!conv) return fail(res, 4041, '会话不存在');
  ok(res, conv);
});

// 重命名会话
router.patch('/conversations/:id', (req, res) => {
  const title = req.body && req.body.title ? String(req.body.title).trim().slice(0, 30) : '';
  if (!title) return fail(res, 4001, '标题不能为空');
  const conv = store.update(req.params.id, { title });
  if (!conv) return fail(res, 4041, '会话不存在');
  ok(res, { id: conv.id, title: conv.title });
});

// 删除会话
router.delete('/conversations/:id', (req, res) => {
  const removed = store.remove(req.params.id);
  if (!removed) return fail(res, 4041, '会话不存在');
  ok(res, { id: req.params.id });
});

// 导出会话为 Markdown（选做功能：会话导出）
router.get('/conversations/:id/export', (req, res) => {
  const conv = store.get(req.params.id);
  if (!conv) return fail(res, 4041, '会话不存在');
  const lines = [`# ${conv.title}`, '', `> 导出时间：${new Date().toLocaleString('zh-CN')}`, ''];
  if (conv.summary) lines.push('> 历史摘要：' + conv.summary.replace(/\n/g, ' '), '');
  conv.messages.forEach(m => {
    lines.push(`**${m.role === 'user' ? '用户' : '小淘'}：**`, '', m.content, '');
  });
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="conversation-${conv.id}.md"`);
  res.send(lines.join('\n'));
});

/**
 * 聊天主接口
 * 请求：{ conversationId?: string, content: string, stream?: boolean }
 * 响应：{ code, msg, data: { conversationId, reply, usage, compressed } }
 */
router.post('/chat', async (req, res) => {
  const body = req.body || {};
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const useStream = body.stream !== false;
  const conversationId = body.conversationId ? String(body.conversationId) : '';

  if (!content) return fail(res, 4001, '消息内容不能为空');
  if (content.length > 2000) return fail(res, 4001, '消息内容过长，请控制在 2000 字以内');

  let conv = conversationId ? store.get(conversationId) : null;
  if (conversationId && !conv) return fail(res, 4041, '会话不存在或已被删除');
  if (!conv) conv = store.create(content.slice(0, 20));

  store.appendMessage(conv.id, 'user', content);
  if (conv.title === '新会话') conv = store.update(conv.id, { title: content.slice(0, 20) });

  let ctx;
  try {
    ctx = await prepareContext(conv);
  } catch (e) {
    console.error('上下文构造失败：', e.message);
    ctx = { messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content }], compressed: false, summary: '' };
  }

  // 终端留证：发送给大模型的完整提示词
  console.log('\n========== 发送给大模型的提示词 ==========');
  ctx.messages.forEach(m => console.log(`[${m.role}] ${m.content}`));
  console.log('=========================================\n');

  // 流式返回：SSE 逐块推送
  if (useStream) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') res.flushHeaders();

    const send = obj => res.write(`data: ${JSON.stringify(obj)}\n\n`);

    try {
      const result = await streamChatCompletion(ctx.messages, {}, delta => {
        send({ type: 'delta', content: delta });
      });
      store.appendMessage(conv.id, 'assistant', result.content);
      console.log('---------- 模型返回（流式）----------');
      console.log(result.content);
      send({
        type: 'done',
        conversationId: conv.id,
        reply: result.content,
        usage: result.usage,
        elapsed: result.elapsed,
        compressed: ctx.compressed,
        summary: ctx.summary
      });
    } catch (e) {
      console.error('调用大模型失败：', e.message);
      send({ type: 'error', code: e.code || 5001, msg: e.message });
    } finally {
      res.end();
    }
    return;
  }

  // 非流式返回
  try {
    const result = await chatCompletion(ctx.messages);
    store.appendMessage(conv.id, 'assistant', result.content);
    console.log('---------- 模型返回 ----------');
    console.log(result.content);
    ok(res, {
      conversationId: conv.id,
      reply: result.content,
      usage: result.usage,
      elapsed: result.elapsed,
      compressed: ctx.compressed,
      summary: ctx.summary
    });
  } catch (e) {
    console.error('调用大模型失败：', e.message);
    fail(res, e.code || 5001, e.message);
  }
});

module.exports = router;
