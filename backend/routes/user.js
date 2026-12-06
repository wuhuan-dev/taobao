/**
 * routes/user.js —— 用户注册 / 登录 / 当前用户
 * 学号：24001011028 姓名：wuhuan
 * 统一响应：{ code, msg, data }，code 为 0 表示成功
 */
const express = require('express');
const { wu_userStore } = require('../services/wu_db');
const {
  wu_hashPassword,
  wu_verifyPassword,
  wu_signToken,
  wu_authMiddleware
} = require('../services/wu_auth');

const router = express.Router();
const ok = (res, data, msg = 'ok') => res.json({ code: 0, msg, data });
const fail = (res, code, msg) => res.json({ code, msg, data: null });

// 按用户名查找（不区分大小写）
function wu_findByUsername(username) {
  const target = String(username || '').trim().toLowerCase();
  return wu_userStore.list().find(u => String(u.username).toLowerCase() === target) || null;
}

// 注册
router.post('/register', (req, res) => {
  const body = req.body || {};
  const username = String(body.username || '').trim();
  const password = String(body.password || '');

  if (username.length < 3 || username.length > 20) {
    return fail(res, 4001, '用户名长度需为 3~20 个字符');
  }
  if (password.length < 6 || password.length > 20) {
    return fail(res, 4001, '密码长度需为 6~20 个字符');
  }
  if (wu_findByUsername(username)) {
    return fail(res, 4001, '用户名已存在');
  }

  const { salt, hash } = wu_hashPassword(password);
  const user = wu_userStore.create({
    username: username,
    passwordHash: hash,
    salt: salt,
    role: 'user'
  });
  ok(res, { id: user.id, username: user.username }, '注册成功');
});

// 登录
router.post('/login', (req, res) => {
  const body = req.body || {};
  const username = String(body.username || '').trim();
  const password = String(body.password || '');

  const user = wu_findByUsername(username);
  if (!user || !wu_verifyPassword(password, user.salt, user.passwordHash)) {
    return fail(res, 4001, '用户名或密码错误');
  }

  ok(res, {
    token: wu_signToken(user.id),
    user: { id: user.id, username: user.username }
  });
});

// 当前登录用户
router.get('/me', wu_authMiddleware, (req, res) => {
  const user = wu_userStore.get(req.wuUserId);
  if (!user) return fail(res, 4041, '用户不存在');
  ok(res, { id: user.id, username: user.username });
});

module.exports = router;
