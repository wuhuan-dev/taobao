# 淘宝网页仿制 + 智能导购客服（LLM 应用设计）

**学号：** 24001011028  
**姓名：** wuhuan  
**课程：** 高级网页设计 I  
**实验：** LLM 应用设计（综合设计性）

## 一、项目介绍

本项目在原有淘宝仿制静态页面的基础上，增加了基于大语言模型的**智能导购客服“小淘”**。系统采用前后端分离架构：

- 前端：原生 HTML/CSS/JavaScript，共 11 个前台页面（首页、分类、女装/男装列表、详情、购物车、登录、注册、个人中心、设置、消息、AI 导购）和 1 个后台管理页；
- 中间层：Node.js + Express，负责保管 API Key、转发大模型请求、跨域处理、统一响应与日志；
- 模型服务：硅基流动 SiliconFlow，默认模型 `deepseek-ai/DeepSeek-V4-Flash`；
- 数据层：路径 A 真实数据库，使用 Node.js 内置 `node:sqlite` 存储商品 / 分类 / 用户（`wu_product` / `wu_category` / `wu_user`），AI 会话仍使用 JSON 文件持久化；首次运行自动从 JSON 迁移历史数据，并生成 `backend/database_export.sql` 数据库导出文件。另提供 MySQL 8.0 建表脚本 `backend/schema.sql` 供迁移参考。

## 二、目录结构

```
├─ frontend/                 前端页面（Express 静态托管）
│  ├─ index.html             淘宝首页（底部导航含 AI 导购入口）
│  ├─ ai.html / category.html / list.html / detail.html / cart.html
│  ├─ login.html / register.html / profile.html / settings.html
│  ├─ about.html / admin.html / data.json
│  ├─ css/                   style.css / ai.css
│  ├─ js/                    main.js / ai.js / wu_auth_ui.js
│  ├─ fonts/                 iconfont 图标（预留）
│  └─ images/                图片与 SVG 图标
├─ backend/                  后端中间层
│  ├─ server.js              入口（跨域、日志、静态托管、路由）
│  ├─ routes/                ai.js / user.js / products.js / admin.js
│  ├─ services/wu_auth.js    密码哈希、HMAC Token、后台角色鉴权
│  ├─ services/llm.js        大模型调用（流式 + 非流式）
│  ├─ services/context.js    Token 预算与历史压缩
│  ├─ services/store.js      会话存储
│  ├─ prompts/system.js      系统提示词
│  ├─ .env.example           配置模板
│  ├─ wuhuan_interface.md      接口清单
│  ├─ wuhuan_database.md       数据表设计
│  ├─ database_export.sql     SQLite 导出（含测试数据）
│  └─ schema.sql             MySQL 建表脚本
├─ AGENTS.md                 开发规约
├─ wuhuan_prompt.md         AI 开发提示词记录
└─ README.md
```

## 三、环境要求

- Node.js 22.5 及以上（SQLite 使用 Node 内置 `node:sqlite`；低版本自动降级为 JSON 存储）
- 硅基流动账号与 API Key（或任意 OpenAI 兼容平台）
- 浏览器：Chrome / Edge
- 无需额外安装数据库：SQLite 数据文件自动生成于 `backend/data/taobao_ai.sqlite`

## 四、启动步骤

```bash
# 1. 安装后端依赖
cd backend
npm install

# 2. 配置密钥
copy .env.example .env      # Windows
# 编辑 .env，填写 LLM_API_KEY=sk-xxxx
# 如需更换模型，修改 LLM_MODEL
# 部署前修改 TOKEN_SECRET 为随机字符串（后台 HMAC 令牌签名密钥）

# 3. 启动服务
npm start
```

浏览器访问：

- 首页：<http://localhost:8028/>
- AI 智能导购：<http://localhost:8028/ai.html>

`.env` 已被 `.gitignore` 排除，密钥不会进入代码仓库。

## 五、功能清单

### 1. AI 智能导购客服

- 多轮对话：按会话保存上下文，刷新页面后可从会话列表回放历史。
- 流式输出：SSE 逐字渲染，支持“停止”中断。
- 上下文压缩：估算 Token 超过 `CONTEXT_TOKEN_BUDGET`（默认 3000）时，早期消息自动摘要并写入会话摘要，页面顶部展示摘要。
- 会话管理：新建、切换、重命名、删除、导出 Markdown。
- 错误处理：未配置密钥、超时、上游异常均以统一格式提示。
- 提示词约束：角色、任务、约束、输出格式四要素 + 店铺事实清单，避免编造价格与优惠。

### 2. 原有淘宝页面

首页商品瀑布流、分类页、商品详情数量与总价计算、购物车（localStorage 持久化）、图形验证码登录、注册、个人中心、设置、消息中心、后台数据表格等，均保持原有功能与移动端布局。后台接口在 token 鉴权基础上增加管理员角色校验，普通登录用户访问返回 403。

## 六、接口摘要

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | /api/ai/config | 模型配置（不含密钥） |
| GET | /api/ai/prompt | 系统提示词全文 |
| GET | /api/ai/conversations | 会话列表 |
| POST | /api/ai/conversations | 新建会话 |
| GET | /api/ai/conversations/:id | 会话详情 |
| PATCH | /api/ai/conversations/:id | 重命名 |
| DELETE | /api/ai/conversations/:id | 删除 |
| GET | /api/ai/conversations/:id/export | 导出 Markdown |
| POST | /api/ai/chat | 聊天（默认 SSE 流式） |

完整请求/响应示例见 [backend/wuhuan_interface.md](backend/wuhuan_interface.md)。

## 七、数据库

默认使用文件存储，无需 MySQL 即可运行。若需切换 MySQL：

```bash
mysql -u root -p < backend/schema.sql
```

表结构与测试数据说明见 [backend/wuhuan_database.md](backend/wuhuan_database.md)。

## 八、测试取证建议

1. 启动后端后，终端会打印每次请求的完整提示词与模型返回内容，可截图作为“发送给 LLM 的提示词”。
2. 浏览器按 F12 打开控制台，发送消息后可看到 `[发送给后端]` 与 `[收到模型信息]` 日志。
3. 连续发送 10 轮以上对话，可触发“上下文压缩”，终端会打印 `[上下文压缩] 已将 N 条历史消息压缩为摘要`。

## 九、说明

前端页面未使用 Vue/React/Bootstrap 等第三方框架与 CDN，所有 CSS 类名使用 `wu_` 前缀；AI 相关新增代码同样遵循该约定。

## 十、代码仓库

| 平台 | 仓库地址 | 克隆命令 | 说明 |
| --- | --- | --- | --- |
| GitHub | <https://github.com/wuhuan-dev/taobao> | `git clone git@github.com:wuhuan-dev/taobao.git` | 主仓库，`main` 分支已提交推送 |
| Gitee | <https://gitee.com/wu-huan-111/taobao-web-project> | `git clone https://gitee.com/wu-huan-111/taobao-web-project.git` | 国内镜像仓库，与 GitHub 保持同一份提交历史 |

- 本地远程名称：GitHub 为 `github`，Gitee 为 `origin`。
- 推送 GitHub（使用本机已配置的 SSH 公钥）：`git push github main`
- 推送 Gitee：`git push origin main`

## 十一、在线访问地址（发布网址）

| 用途 | 地址 | 说明 |
| --- | --- | --- |
| GitHub Pages | <https://wuhuan-dev.github.io/taobao/> | 由 `gh-pages` 分支发布，公网可直接访问，纯静态 |
| 云端后端（Node.js） | <https://37pj3al4sgkwhk21cvh.traesite.cn> | FunctionWeb 部署，提供 `/api` 接口，同时托管同一套前端页面 |
| API 健康检查 | <https://37pj3al4sgkwhk21cvh.traesite.cn/api/health> | 返回 `{ "code": 0 }` 说明后端在线 |
| 静态预览（备用） | <https://37ph2il3pwoxmpm3aig.traesite.cn> | 托管于公网 CDN，内容与 `gh-pages` 一致 |

**接口地址配置**：统一在 `frontend/js/wu_config.js` 中维护。

- 本地访问（`localhost` / `127.0.0.1`）：自动使用同源接口，即 `http://localhost:8028/api/...`
- 线上访问（GitHub Pages 等）：自动使用 `WU_CLOUD_API_BASE` 配置的云端后端地址

```js
// frontend/js/wu_config.js
var WU_CLOUD_API_BASE = 'https://37pj3al4sgkwhk21cvh.traesite.cn';
```

> 云端后端使用 Node.js 20 运行，`node:sqlite` 不可用时自动降级为 JSON 存储；云平台文件系统为临时目录，重启或重新部署后数据会重置为种子数据。AI 对话需要 `LLM_API_KEY`，云端当前未注入密钥，因此在线版 AI 对话不可用，本机 `npm start` 后可用。

本地运行（页面 + 接口 + AI 对话全部可用）：

```bash
cd backend
npm start
# 访问 http://localhost:8028/
```

> `gh-pages` 分支只包含 `frontend/` 的静态文件，供 GitHub Pages 托管，不含后端接口；因此在线版可浏览页面与商品展示，AI 对话、登录注册、后台管理需在本机 `npm start` 后使用。

### 更新 GitHub Pages

前端改动提交到 `main` 后，用以下命令把最新静态文件重新发布到 `gh-pages`：

```powershell
git subtree push --prefix frontend github gh-pages
```

