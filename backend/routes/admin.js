/**
 * routes/admin.js —— 后台管理接口（商品 / 分类 / 用户 / 统计）
 * 学号：24001011028 姓名：wuhuan
 * 所有接口需登录且具备 admin 角色：Authorization: Bearer <token>
 * 统一响应：{ code, msg, data }，code 为 0 表示成功
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const {
  wu_productStore,
  wu_categoryStore,
  wu_userStore
} = require('../services/wu_db');
const { wu_hashPassword, wu_authMiddleware } = require('../services/wu_auth');

const router = express.Router();
const ok = (res, data, msg = 'ok') => res.json({ code: 0, msg, data });
const fail = (res, code, msg) => res.json({ code, msg, data: null });

// 所有管理接口统一鉴权：先校验 token，再校验管理员角色
router.use(wu_authMiddleware);
router.use((req, res, next) => {
  const user = wu_userStore.get(req.wuUserId);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ code: 403, msg: '无管理员权限', data: null });
  }
  req.wuAdminUser = user;
  next();
});

function wu_toInt(value, def) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : def;
}

function wu_publicUser(user) {
  return { id: user.id, username: user.username, role: user.role, createdAt: user.createdAt };
}

function wu_findUserByName(username, excludeId) {
  const target = String(username || '').trim().toLowerCase();
  return wu_userStore.list().find(u =>
    String(u.username).toLowerCase() === target && String(u.id) !== String(excludeId)
  ) || null;
}

// ================= 商品管理 =================

router.get('/products', (req, res) => {
  const result = wu_productStore.searchPage({
    kw: req.query.kw,
    page: req.query.page,
    size: req.query.size,
    fields: ['name', 'desc', 'category']
  });
  ok(res, result);
});

router.post('/products', (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const price = Number(body.price);

  if (!name) return fail(res, 4001, '商品名称不能为空');
  if (!Number.isFinite(price) || price < 0) return fail(res, 4001, '商品价格不合法');

  const product = wu_productStore.create({
    name: name,
    price: Math.round(price * 100) / 100,
    img: String(body.img || 'images/goods1.png').trim(),
    category: String(body.category || '未分类').trim(),
    stock: Math.max(0, wu_toInt(body.stock, 0)),
    desc: String(body.desc || '').trim()
  });
  ok(res, product, '新增成功');
});

router.put('/products/:id', (req, res) => {
  const existing = wu_productStore.get(req.params.id);
  if (!existing) return fail(res, 4041, '商品不存在');

  const body = req.body || {};
  const patch = {};
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) return fail(res, 4001, '商品名称不能为空');
    patch.name = name;
  }
  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) return fail(res, 4001, '商品价格不合法');
    patch.price = Math.round(price * 100) / 100;
  }
  if (body.img !== undefined) patch.img = String(body.img).trim();
  if (body.category !== undefined) patch.category = String(body.category).trim() || '未分类';
  if (body.stock !== undefined) patch.stock = Math.max(0, wu_toInt(body.stock, 0));
  if (body.desc !== undefined) patch.desc = String(body.desc).trim();

  ok(res, wu_productStore.update(existing.id, patch), '保存成功');
});

router.delete('/products/:id', (req, res) => {
  const removed = wu_productStore.remove(req.params.id);
  if (!removed) return fail(res, 4041, '商品不存在');
  ok(res, { id: req.params.id }, '删除成功');
});

// ================= 商品预设（名称/价格等一键选择） =================

// 读取 backend/data/wu_product_seed.json，作为后台新增商品的候选清单
router.get('/product-presets', (req, res) => {
  const seedFile = path.join(__dirname, '..', 'data', 'wu_product_seed.json');
  let list = [];
  try {
    const parsed = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    if (Array.isArray(parsed)) {
      list = parsed.map(p => ({
        name: p.name,
        price: p.price,
        originPrice: p.originPrice || '',
        category: p.category || '',
        stock: p.stock || 0,
        img: p.img || '',
        desc: p.desc || ''
      }));
    }
  } catch (e) {
    console.warn('[admin] 商品预设读取失败：' + e.message);
  }
  ok(res, { total: list.length, list: list });
});

// ================= 图片素材 =================

// 扫描 frontend/images，返回全部可选图片路径（供后台新增/编辑商品时下拉选择）
router.get('/images', (req, res) => {
  const root = path.join(__dirname, '..', '..', 'frontend', 'images');
  const list = [];
  (function walk(dir) {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    entries.sort((a, b) => a.name.localeCompare(b.name)).forEach(ent => {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) return walk(full);
      if (/\.(png|jpe?g|gif|webp|svg)$/i.test(ent.name)) {
        list.push('images/' + path.relative(root, full).split(path.sep).join('/'));
      }
    });
  })(root);
  ok(res, { total: list.length, list: list });
});

// ================= 分类管理 =================

router.get('/categories', (req, res) => {
  const result = wu_categoryStore.searchPage({
    kw: req.query.kw,
    page: req.query.page,
    size: req.query.size,
    fields: ['name', 'code']
  });
  ok(res, result);
});

router.post('/categories', (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const code = String(body.code || '').trim();
  if (!name) return fail(res, 4001, '分类名称不能为空');
  if (!code) return fail(res, 4001, '分类标识不能为空');

  const category = wu_categoryStore.create({ name: name, code: code });
  ok(res, category, '新增成功');
});

router.put('/categories/:id', (req, res) => {
  const existing = wu_categoryStore.get(req.params.id);
  if (!existing) return fail(res, 4041, '分类不存在');

  const body = req.body || {};
  const patch = {};
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) return fail(res, 4001, '分类名称不能为空');
    patch.name = name;
  }
  if (body.code !== undefined) {
    const code = String(body.code).trim();
    if (!code) return fail(res, 4001, '分类标识不能为空');
    patch.code = code;
  }

  ok(res, wu_categoryStore.update(existing.id, patch), '保存成功');
});

router.delete('/categories/:id', (req, res) => {
  const removed = wu_categoryStore.remove(req.params.id);
  if (!removed) return fail(res, 4041, '分类不存在');
  ok(res, { id: req.params.id }, '删除成功');
});

// ================= 用户管理 =================

router.get('/users', (req, res) => {
  const result = wu_userStore.searchPage({
    kw: req.query.kw,
    page: req.query.page,
    size: req.query.size,
    fields: ['username', 'role']
  });
  ok(res, {
    list: result.list.map(wu_publicUser),
    total: result.total,
    page: result.page,
    size: result.size
  });
});

router.post('/users', (req, res) => {
  const body = req.body || {};
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const role = String(body.role || 'user') === 'admin' ? 'admin' : 'user';

  if (username.length < 3 || username.length > 20) return fail(res, 4001, '用户名长度需为 3~20 个字符');
  if (password.length < 6 || password.length > 20) return fail(res, 4001, '密码长度需为 6~20 个字符');
  if (wu_findUserByName(username)) return fail(res, 4001, '用户名已存在');

  const { salt, hash } = wu_hashPassword(password);
  const user = wu_userStore.create({
    username: username,
    passwordHash: hash,
    salt: salt,
    role: role
  });
  ok(res, wu_publicUser(user), '新增成功');
});

router.put('/users/:id', (req, res) => {
  const existing = wu_userStore.get(req.params.id);
  if (!existing) return fail(res, 4041, '用户不存在');

  const body = req.body || {};
  const patch = {};

  if (body.username !== undefined) {
    const username = String(body.username).trim();
    if (username.length < 3 || username.length > 20) return fail(res, 4001, '用户名长度需为 3~20 个字符');
    if (wu_findUserByName(username, existing.id)) return fail(res, 4001, '用户名已存在');
    patch.username = username;
  }

  if (body.role !== undefined) {
    patch.role = String(body.role) === 'admin' ? 'admin' : 'user';
  }

  // 传了新密码才重置，留空表示不修改
  if (body.password !== undefined && String(body.password) !== '') {
    const password = String(body.password);
    if (password.length < 6 || password.length > 20) return fail(res, 4001, '密码长度需为 6~20 个字符');
    const { salt, hash } = wu_hashPassword(password);
    patch.salt = salt;
    patch.passwordHash = hash;
  }

  ok(res, wu_publicUser(wu_userStore.update(existing.id, patch)), '保存成功');
});

router.delete('/users/:id', (req, res) => {
  if (String(req.params.id) === String(req.wuUserId)) {
    return fail(res, 4001, '不能删除当前登录账号');
  }
  const removed = wu_userStore.remove(req.params.id);
  if (!removed) return fail(res, 4041, '用户不存在');
  ok(res, { id: req.params.id }, '删除成功');
});

// ================= 统计概览 =================

function wu_listConversations() {
  try {
    const file = path.join(__dirname, '..', 'data', 'conversations.json');
    if (!fs.existsSync(file)) return [];
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

function wu_countConversations() {
  return wu_listConversations().length;
}

function wu_dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

router.get('/stat/overview', (req, res) => {
  const products = wu_productStore.list();
  const categories = wu_categoryStore.list();
  const users = wu_userStore.list();

  const categoryMap = new Map();
  products.forEach(item => {
    const name = item.category || '未分类';
    categoryMap.set(name, (categoryMap.get(name) || 0) + 1);
  });

  const dayKeys = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - i);
    dayKeys.push(wu_dateKey(day));
  }
  const registerMap = {};
  users.forEach(user => {
    if (!user.createdAt) return;
    const date = new Date(user.createdAt);
    if (Number.isNaN(date.getTime())) return;
    const key = wu_dateKey(date);
    registerMap[key] = (registerMap[key] || 0) + 1;
  });

  // 近 7 天对话数（按会话创建时间统计，真实数据来源）
  const conversationMap = {};
  wu_listConversations().forEach(conv => {
    if (!conv.createdAt) return;
    const date = new Date(conv.createdAt);
    if (Number.isNaN(date.getTime())) return;
    const key = wu_dateKey(date);
    conversationMap[key] = (conversationMap[key] || 0) + 1;
  });

  ok(res, {
    productCount: products.length,
    categoryCount: categories.length,
    userCount: users.length,
    conversationCount: wu_countConversations(),
    productsByCategory: Array.from(categoryMap, ([name, value]) => ({ name, value })),
    recent7Days: dayKeys.map(date => ({ date, count: registerMap[date] || 0 })),
    conversationTrend: dayKeys.map(date => ({ date, count: conversationMap[date] || 0 }))
  });
});

module.exports = router;
