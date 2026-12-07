# 项目开发规约（AGENTS.md）

> 学号：24001011028　姓名：wuhuan　课程：高级网页设计 I　实验：LLM 应用设计

## 1. 目录结构

```
taobao/
├─ frontend/            前端页面（原生 HTML/CSS/JS，由 Express 托管）
│  ├─ index.html        淘宝首页（含 AI 导购入口）
│  ├─ ai.html           AI 智能导购客服页
│  ├─ ai.js / ai.css    聊天页逻辑与样式
│  ├─ category.html     逛逛视频页（左上角三杠菜单可进分类列表）
│  ├─ list.html         女装/男装分类列表页
│  ├─ detail.html       商品详情页
│  ├─ cart.html         购物车
│  ├─ login.html        登录页
│  ├─ register.html     注册页
│  ├─ profile.html      个人中心
│  ├─ settings.html     设置页
│  ├─ about.html        消息中心
│  ├─ admin.html        后台管理
│  ├─ main.js / wu_auth_ui.js / style.css
│  ├─ data.json         商品数据
│  └─ img/              图片与 SVG 图标
├─ backend/             后端中间层（Node.js + Express）
│  ├─ server.js         入口：静态托管、跨域、日志、路由挂载
│  ├─ routes/           ai.js / user.js / products.js / admin.js
│  ├─ services/         wu_auth.js / wu_db.js / llm.js / context.js / store.js
│  ├─ prompts/system.js 系统提示词与摘要提示词
│  ├─ data/             会话与 SQLite 数据（运行时生成，不提交）
│  ├─ .env              密钥配置（不提交）
│  ├─ .env.example      配置模板
│  ├─ package.json
│  ├─ wuhuan_interface.md 接口清单
│  ├─ wuhuan_database.md  数据表设计
│  ├─ database_export.sql SQLite 导出（含测试数据）
│  └─ schema.sql        MySQL 建表脚本
├─ AGENTS.md
├─ wuhuan_prompt.md    AI 开发提示词记录
└─ README.md
```

## 2. 技术约束

1. 前端只使用原生 HTML、CSS、JavaScript，不引入 Vue/React/Bootstrap 等框架，不使用 CDN。
2. CSS 类名统一使用 `wu_` 前缀；页面必须适配 768px 以下视口。
3. 后端使用 Node.js + Express，所有业务接口以 `/api/` 为前缀。
4. 统一响应格式：`{ "code": 0, "msg": "提示信息", "data": {} }`，`code` 为 0 表示成功。
5. 前端只传消息内容，**不得**出现任何 API Key；密钥仅保存在 `backend/.env`。
6. `.env`、`node_modules`、`backend/data/*.json` 必须写入 `.gitignore`。
7. 新增页面必须在 `frontend/index.html` 或底部导航中追加超链接入口，页面间跳转不超过两次点击。
8. 每次接口或数据库变更，同步更新 `backend/wuhuan_interface.md` 与 `backend/wuhuan_database.md`。
9. 每次向 AI 发出开发指令后，在 `wuhuan_prompt.md` 追加记录：时间 | 提示词全文 | 大模型名称。

## 3. 运行约定

- 服务端口：`8028`（本人学号 24001011028 后三位 028）。
- 启动：`cd backend && npm install && npm start`。
- 访问：`http://localhost:8028/`（首页）、`http://localhost:8028/ai.html`（AI 导购）。
- 环境变量：`LLM_API_KEY`、`LLM_BASE_URL`、`LLM_MODEL`、`CONTEXT_TOKEN_BUDGET`、`LLM_TIMEOUT`、`TOKEN_SECRET`。
