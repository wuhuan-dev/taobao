/**
 * services/context.js —— 多轮上下文管理
 * 学号：24001011028 姓名：wuhuan 时间：2026-12-06
 * 1. 按 Token 预算保留最近若干轮原文；
 * 2. 超出预算的早期消息调用模型压缩为摘要，写入会话记录；
 * 3. 摘要调用失败时降级为裁剪说明，保证主流程可用。
 */
const { SYSTEM_PROMPT, SUMMARY_PROMPT } = require('../prompts/system');
const { chatCompletion } = require('./llm');
const store = require('./store');

const CJK_RE = /[\u4e00-\u9fa5]/g;
const KEEP_RECENT = 6; // 至少保留最近 3 轮原文
const MIN_KEEP = 2;

// 粗略估算 Token：中文 1 字约 1 token，其他字符约 4 个 1 token
function estimateTokens(text = '') {
  const cjk = (text.match(CJK_RE) || []).length;
  const others = text.length - cjk;
  return Math.ceil(cjk + others / 4);
}

function messagesTokens(messages) {
  return messages.reduce((sum, m) => sum + estimateTokens(m.content) + 4, 0);
}

function getBudget() {
  return Number(process.env.CONTEXT_TOKEN_BUDGET || 3000);
}

/**
 * 构造发给大模型的 messages，并在必要时压缩历史
 * @returns {Promise<{messages:Array, compressed:boolean, summary:string}>}
 */
async function prepareContext(conv) {
  const budget = getBudget();
  let keep = Math.min(KEEP_RECENT, conv.messages.length);
  let kept = conv.messages.slice(conv.messages.length - keep);
  let overflow = conv.messages.slice(0, conv.messages.length - keep);

  const withSummary = () => {
    const list = [{ role: 'system', content: SYSTEM_PROMPT }];
    if (conv.summary) list.push({ role: 'system', content: '【历史对话摘要】' + conv.summary });
    return list;
  };

  // 预算仍然超限时继续减少保留轮数，但至少保留最近一轮
  while (messagesTokens([...withSummary(), ...kept]) > budget && kept.length > MIN_KEEP) {
    keep = Math.max(MIN_KEEP, keep - 2);
    kept = conv.messages.slice(conv.messages.length - keep);
    overflow = conv.messages.slice(0, conv.messages.length - keep);
  }

  let compressed = false;

  if (overflow.length > 0) {
    compressed = true;
    const dialog = overflow
      .map(m => `${m.role === 'user' ? '用户' : '客服'}：${m.content}`)
      .join('\n');

    let newSummary;
    try {
      const result = await chatCompletion(
        [
          { role: 'system', content: '你是对话摘要助手，擅长把多轮客服对话压缩成结构化摘要。' },
          { role: 'user', content: SUMMARY_PROMPT.replace('{DIALOG}', dialog) }
        ],
        { temperature: 0.2, maxTokens: 300 }
      );
      newSummary = result.content.trim();
      console.log(`[上下文压缩] 已将 ${overflow.length} 条历史消息压缩为摘要`);
    } catch (e) {
      console.warn('[上下文压缩] 摘要调用失败，降级为裁剪：', e.message);
      newSummary = `（更早的 ${overflow.length} 条对话因超出上下文预算已省略）`;
    }

    conv.summary = conv.summary ? conv.summary + '\n' + newSummary : newSummary;
    store.update(conv.id, { summary: conv.summary, messages: kept });
    conv.messages = kept;
  }

  return { messages: [...withSummary(), ...kept], compressed, summary: conv.summary };
}

module.exports = { prepareContext, estimateTokens, getBudget };
