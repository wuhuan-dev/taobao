/**
 * services/wu_auth.js —— 鉴权工具
 * 学号：24001011028 姓名：wuhuan
 * 仅使用 Node 内置 crypto：密码加盐哈希（scrypt）、HMAC Token、鉴权中间件。
 */
const crypto = require('crypto');

const TOKEN_SECRET = process.env.TOKEN_SECRET || 'wuhuan-dev-secret-change-me';
const TOKEN_TTL = 7 * 24 * 60 * 60 * 1000; // 7 天

// 密码加盐哈希：返回 { salt, hash }，hash 为 64 字节的 hex
function wu_hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

// 校验密码：使用 timingSafeEqual 防止时序攻击
function wu_verifyPassword(password, salt, hash) {
  if (!password || !salt || !hash) return false;
  const current = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(String(hash), 'hex');
  if (current.length !== expected.length) return false;
  return crypto.timingSafeEqual(current, expected);
}

function wu_toBase64url(text) {
  return Buffer.from(text, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function wu_fromBase64url(text) {
  const pad = text.length % 4 ? '='.repeat(4 - (text.length % 4)) : '';
  return Buffer.from(text.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
}

function wu_sign(raw) {
  return crypto.createHmac('sha256', TOKEN_SECRET).update(raw).digest('hex');
}

// 生成 token：base64url(payload).hmac，payload 含 uid 与 exp
function wu_signToken(userId) {
  const payload = { uid: userId, exp: Date.now() + TOKEN_TTL };
  const body = wu_toBase64url(JSON.stringify(payload));
  return body + '.' + wu_sign(body);
}

// 校验 token：成功返回 userId，失败返回 null
function wu_verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const body = parts[0];
  const signature = parts[1];
  const expected = wu_sign(body);
  if (signature.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expected, 'utf8'))) return null;

  let payload;
  try {
    payload = JSON.parse(wu_fromBase64url(body));
  } catch (e) {
    return null;
  }
  if (!payload || payload.uid === undefined || !payload.exp) return null;
  if (Date.now() > Number(payload.exp)) return null;
  return payload.uid;
}

// 鉴权中间件：从 Authorization: Bearer xxx 取 token
function wu_authMiddleware(req, res, next) {
  const header = req.headers['authorization'] || '';
  const token = header.indexOf('Bearer ') === 0 ? header.slice(7).trim() : '';
  const userId = wu_verifyToken(token);
  if (userId === null) {
    return res.status(401).json({ code: 401, msg: '未登录或登录已过期', data: null });
  }
  req.wuUserId = userId;
  next();
}

module.exports = {
  wu_hashPassword,
  wu_verifyPassword,
  wu_signToken,
  wu_verifyToken,
  wu_authMiddleware
};
