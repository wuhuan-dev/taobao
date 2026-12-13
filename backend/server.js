/**
 * server.js —— Express 中间层入口
 * 职责：托管前端静态页面、挂载 /api 路由（ai / user / products / admin）、统一响应、跨域、请求日志
 * 学号：24001011028 姓名：wuhuan
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const aiRouter = require('./routes/ai');
const userRouter = require('./routes/user');
const productsRouter = require('./routes/products');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = Number(process.env.PORT || 8028);

// 允许所有来源跨域（前端与后端不同端口时必需）
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// 请求日志：打印方法、路径、状态码与耗时，便于调试取证
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[${new Date().toLocaleString('zh-CN')}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ code: 0, msg: 'ok', data: { time: Date.now(), model: process.env.LLM_MODEL || '' } });
});

// AI 接口统一前缀
app.use('/api/ai', aiRouter);

// 用户注册登录、商品公开接口、后台管理接口
app.use('/api/user', userRouter);
app.use('/api/products', productsRouter);
app.use('/api/admin', adminRouter);

// 托管前端静态页面：浏览器访问 http://localhost:8028/ 即为淘宝首页
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
app.use(express.static(FRONTEND_DIR));

// 未匹配的 /api 请求返回统一 JSON，其余交给前端页面
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ code: 4040, msg: '接口不存在：' + req.path, data: null });
  }
  res.status(404).sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

// 全局异常兜底
app.use((err, req, res, next) => {
  console.error('服务异常：', err);
  if (res.headersSent) return next(err);
  res.status(500).json({ code: 5000, msg: '服务内部错误：' + err.message, data: null });
});

app.listen(PORT, () => {
  // PUBLIC_URL 用于分离部署时对外展示的访问地址（如静态服务器 8028 + 接口 8029）
  const PUBLIC_URL = process.env.PUBLIC_URL || `http://localhost:${PORT}`;
  console.log('==============================================');
  console.log(`淘宝智能导购客服已启动： ${PUBLIC_URL}/`);
  console.log(`AI 聊天页面：        ${PUBLIC_URL}/ai.html`);
  console.log(`大模型：${process.env.LLM_MODEL || '(未配置)'}`);
  console.log(`API Key：${process.env.LLM_API_KEY ? '已配置' : '未配置（请在 backend/.env 中填写 LLM_API_KEY）'}`);
  console.log('==============================================');
});
