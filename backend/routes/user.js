/**
 * routes/user.js —— 用户注册 / 登录 / 当前用户
 * 学号：24001011028 姓名：wuhuan 时间：2026-12-06
 * 统一响应：{ code, msg, data }，code 为 0 表示成功
 */
const express = require('express');
const crypto = require('crypto');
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

// ================= 图形验证码 =================
// 内存存储验证码：captchaId -> { code, expiresAt }，5 分钟有效
const wu_captchas = new Map();
const WU_CAPTCHA_TTL = 5 * 60 * 1000;

function wu_purgeCaptchas() {
  const now = Date.now();
  wu_captchas.forEach((v, k) => { if (v.expiresAt < now) wu_captchas.delete(k); });
}

// 生成 SVG 图形验证码：4 位数字 + 干扰线 + 噪点
function wu_makeCaptcha() {
  const code = String(crypto.randomInt(0, 10000)).padStart(4, '0');
  const id = crypto.randomBytes(12).toString('hex');
  const width = 120, height = 40;
  const colors = ['#ff5000', '#1a1a1a', '#2e7d32', '#1565c0', '#6a1b9a'];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
  svg += '<rect width="100%" height="100%" fill="#f7f5f2"/>';
  // 干扰线
  for (let i = 0; i < 6; i++) {
    const x1 = crypto.randomInt(0, width), y1 = crypto.randomInt(0, height);
    const x2 = crypto.randomInt(0, width), y2 = crypto.randomInt(0, height);
    const c = colors[crypto.randomInt(0, colors.length)];
    svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1" opacity="0.35"/>`;
  }
  // 噪点
  for (let i = 0; i < 24; i++) {
    const x = crypto.randomInt(0, width), y = crypto.randomInt(0, height);
    svg += `<circle cx="${x}" cy="${y}" r="1" fill="#999" opacity="0.5"/>`;
  }
  // 数字
  for (let i = 0; i < code.length; i++) {
    const c = colors[crypto.randomInt(0, colors.length)];
    const x = 14 + i * 26 + crypto.randomInt(0, 5);
    const y = 28 + crypto.randomInt(-3, 4);
    const rotate = crypto.randomInt(-20, 21);
    svg += `<text x="${x}" y="${y}" fill="${c}" font-size="22" font-family="Arial,sans-serif" font-weight="bold" transform="rotate(${rotate} ${x} ${y})">${code[i]}</text>`;
  }
  svg += '</svg>';

  wu_purgeCaptchas();
  wu_captchas.set(id, { code, expiresAt: Date.now() + WU_CAPTCHA_TTL });
  return { id, svg };
}

// GET /api/user/captcha —— 获取图形验证码
router.get('/captcha', (req, res) => {
  const cap = wu_makeCaptcha();
  ok(res, { captchaId: cap.id, svg: cap.svg }, '验证码已生成');
});

function wu_checkCaptcha(captchaId, captcha) {
  if (!captchaId || !captcha) return false;
  const item = wu_captchas.get(String(captchaId));
  if (!item || item.expiresAt < Date.now()) return false;
  const matched = String(captcha).trim().toLowerCase() === item.code.toLowerCase();
  // 一次性：无论对错都删除，防止暴力尝试
  wu_captchas.delete(String(captchaId));
  return matched;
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

  if (!wu_checkCaptcha(body.captchaId, body.captcha)) {
    return fail(res, 4002, '验证码错误或已过期');
  }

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
