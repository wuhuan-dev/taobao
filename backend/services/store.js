/**
 * services/store.js —— 会话数据持久化
 * 学号：24001011028 姓名：wuhuan 时间：2026-12-06
 * 开发环境使用 JSON 文件存储（backend/data/conversations.json），
 * 生产环境可按 backend/wuhuan_database.md 中的建表 SQL 切换到 MySQL。
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'conversations.json');

let cache = null;

function load() {
  if (cache) return cache;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DATA_FILE)) {
    try {
      cache = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    } catch (e) {
      console.error('会话数据文件损坏，已重置：', e.message);
      cache = [];
    }
  } else {
    cache = [];
  }
  return cache;
}

function save() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

function nowIso() {
  return new Date().toISOString();
}

function genId() {
  return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// 列表只返回摘要信息，避免一次传输全部消息
function list() {
  return load()
    .slice()
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .map(c => ({
      id: c.id,
      title: c.title,
      summary: c.summary || '',
      messageCount: c.messages.length,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt
    }));
}

function get(id) {
  return load().find(c => c.id === id) || null;
}

function create(title) {
  const conv = {
    id: genId(),
    title: title || '新会话',
    summary: '',
    createdAt: nowIso(),
    updatedAt: nowIso(),
    messages: []
  };
  load().push(conv);
  save();
  return conv;
}

function update(id, patch) {
  const conv = get(id);
  if (!conv) return null;
  Object.assign(conv, patch, { updatedAt: nowIso() });
  save();
  return conv;
}

function remove(id) {
  const listData = load();
  const index = listData.findIndex(c => c.id === id);
  if (index === -1) return false;
  listData.splice(index, 1);
  save();
  return true;
}

function appendMessage(id, role, content) {
  const conv = get(id);
  if (!conv) return null;
  conv.messages.push({ role, content, createdAt: nowIso() });
  conv.updatedAt = nowIso();
  save();
  return conv;
}

module.exports = { list, get, create, update, remove, appendMessage, count: () => load().length };
