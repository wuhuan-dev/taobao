/**
 * services/llm.js —— 大模型调用封装（硅基流动，OpenAI 兼容协议）
 * 学号：24001011028 姓名：wuhuan 时间：2026-12-06
 * API Key 只在本文件从 process.env 读取，前端永远接触不到。
 */
const DEFAULT_TIMEOUT = Number(process.env.LLM_TIMEOUT || 60000);

class LlmError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function ensureConfig() {
  if (!process.env.LLM_API_KEY) {
    throw new LlmError(5002, '未配置 LLM_API_KEY，请在 backend/.env 中填写后重启服务');
  }
}

function buildUrl() {
  const base = (process.env.LLM_BASE_URL || 'https://api.siliconflow.cn/v1').replace(/\/+$/, '');
  return base + '/chat/completions';
}

function buildHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + process.env.LLM_API_KEY
  };
}

/**
 * 非流式调用
 * @returns {Promise<{content:string, usage:object|null, elapsed:number}>}
 */
async function chatCompletion(messages, options = {}) {
  ensureConfig();
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeout || DEFAULT_TIMEOUT);

  try {
    const resp = await fetch(buildUrl(), {
      method: 'POST',
      headers: buildHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.LLM_MODEL,
        messages,
        stream: false,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 800
      })
    });

    const text = await resp.text();
    if (!resp.ok) {
      throw new LlmError(5001, `大模型服务返回 ${resp.status}：${text.slice(0, 300)}`);
    }

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new LlmError(5001, '大模型返回内容不是合法 JSON');
    }

    const content = data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : '';
    if (!content) throw new LlmError(5001, '大模型返回内容为空');

    return { content, usage: data.usage || null, elapsed: Date.now() - started };
  } catch (e) {
    if (e.name === 'AbortError') throw new LlmError(5041, '调用大模型超时，请稍后重试');
    if (e instanceof LlmError) throw e;
    throw new LlmError(5001, '大模型调用失败：' + e.message);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 流式调用：逐块回调增量文本，返回完整内容
 * @param {Function} onDelta (deltaText) => void
 */
async function streamChatCompletion(messages, options = {}, onDelta = () => {}) {
  ensureConfig();
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeout || DEFAULT_TIMEOUT);

  try {
    const resp = await fetch(buildUrl(), {
      method: 'POST',
      headers: buildHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.LLM_MODEL,
        messages,
        stream: true,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 800
      })
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new LlmError(5001, `大模型服务返回 ${resp.status}：${text.slice(0, 300)}`);
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let content = '';
    let usage = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const chunk = JSON.parse(payload);
          if (chunk.usage) usage = chunk.usage;
          const delta = chunk.choices && chunk.choices[0] && chunk.choices[0].delta
            ? chunk.choices[0].delta.content
            : '';
          if (delta) {
            content += delta;
            onDelta(delta);
          }
        } catch (e) {
          // 忽略无法解析的心跳行
        }
      }
    }

    if (!content) throw new LlmError(5001, '大模型返回内容为空');
    return { content, usage, elapsed: Date.now() - started };
  } catch (e) {
    if (e.name === 'AbortError') throw new LlmError(5041, '调用大模型超时，请稍后重试');
    if (e instanceof LlmError) throw e;
    throw new LlmError(5001, '大模型调用失败：' + e.message);
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { chatCompletion, streamChatCompletion, LlmError };
