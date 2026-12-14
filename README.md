# 淘宝 App 移动端还原 + AI 智能导购「小淘」

| 姓名 | 学号 | 班级 | 课程 |
| --- | --- | --- | --- |
| 吴欢 | 24001011028 | 计算机 24010 | 高级网页设计 I · 三级项目 |

用原生技术复刻淘宝移动端 16 个页面，自建 Express 后端与 SQLite 数据库，商品、用户数据全部来自真实接口，并接入大模型实现导购客服「小淘」（多轮对话、流式输出、会话管理）。课程作业，与淘宝官方无关。

## 1. 项目概况

- **前端**：原生 HTML/CSS/ES6，无框架、无 CDN；16 个前台页面（首页、分类、女装/男装列表、详情、购物车、登录、注册、个人中心、设置、关于、逛逛视频、菜鸟、工厂直供、天猫、试用中心、红包活动）+ 1 个后台页，移动端 414px 居中，类名统一 `wu_` 前缀
- **后端**：Node.js + Express，RESTful 风格，全部接口以 `/api/` 开头，路由（Controller）与业务（Service）分层，统一响应 `{ code, msg, data }`，静态托管 `frontend/`
- **数据库**：SQLite（`node:sqlite`），3 张业务表 `wu_product` / `wu_category` / `wu_user`，商品表初始为空，数据由后台新增写入；AI 会话单独存 JSON
- **大模型**：硅基流动 `deepseek-ai/DeepSeek-V4-Flash`，实现导购问答、流式输出、上下文压缩，密钥仅存 `backend/.env`

## 2. 快速开始

环境：Node.js 22.5+、Chrome/Edge；无需安装数据库；端口固定 **8028**。

```bash
cd backend
npm install
copy .env.example .env    # 填 LLM_API_KEY
npm start
```

| 入口 | 地址 |
| --- | --- |
| 首页 | <http://localhost:8028/> |
| AI 导购 | <http://localhost:8028/ai.html> |
| 后台 | <http://localhost:8028/admin.html>（`admin / 123456`） |

数据库初始为**空库**，首页显示「暂无商品」是正常现象。演示：后台「商品管理 → 新增」（名称可从预设下拉选，价格分类图片自动带出）→ 前台刷新即出现。想预置 20 条演示商品：`$env:WU_SEED_PRODUCTS='1'; npm start`。

## 3. 目录结构

```
24001011028-wuhuan/
├─ frontend/                      前端页面（Express 静态托管）
│  ├─ index.html                  首页：商品瀑布流、底部导航
│  ├─ category.html               分类：左上角三横线抽屉
│  ├─ list.html                   女装 / 男装列表（?type=women|men）
│  ├─ detail.html                 商品详情（?id=）
│  ├─ cart.html                   购物车（未登录跳转登录页）
│  ├─ login.html / register.html  登录 / 注册（图形验证码）
│  ├─ profile / settings / about.html
│  ├─ ai.html                     AI 智能导购
│  ├─ admin.html                  后台管理（PC 布局）
│  ├─ cainiao / factory / tmall / utrial / redpacket.html
│  └─ css/  js/  fonts/  images/
├─ backend/
│  ├─ server.js                   入口：跨域、日志、静态托管、路由挂载
│  ├─ routes/                     products / user / admin / ai（Controller）
│  ├─ services/                   wu_db / wu_auth / llm / context / store
│  ├─ prompts/system.js           系统提示词
│  ├─ data/                       SQLite 数据文件、商品预设清单
│  ├─ wuhuan_interface.md         接口文档（参数与响应示例）
│  ├─ wuhuan_database.md          数据库文档（建表 SQL）
│  └─ wuhuan_postman_collection.json
├─ AGENTS.md                      开发规约
├─ wuhuan_prompt.md               提示词记录
└─ README.md
```

## 4. 功能

- **AI 导购**：多轮上下文、SSE 逐字输出与中断、超 Token 自动摘要压缩、会话新建/改名/删除/导出、提示词约束不编造优惠
- **商品与账号**：首页瀑布流、分类与男女装列表、详情加购，均走接口；登录注册含图形验证码；购物车与个人中心未登录拦截
- **后台**：PC 布局，4 个 KPI、三张 Canvas 图表、库存预警；指标卡/图例/预警行可点击跳转筛选；商品分类图片名称均为下拉选择

## 5. 技术选型

| 层 | 选型 | 理由 |
| --- | --- | --- |
| 页面 | 原生 HTML/CSS/ES6 | 课程禁用框架与 CDN，手写 Flex/Grid 可控 |
| 服务 | Node.js + Express | 轻量，路由/服务分层清晰便于答辩 |
| 数据 | SQLite（`node:sqlite`） | 零安装单文件，易打包演示 |
| 鉴权 | scrypt 加盐 + HMAC Token | 不存明文密码，无状态适合前后端分离 |
| 模型 | 硅基流动 DeepSeek-V4-Flash | 国内直连，OpenAI 兼容，支持流式 |

```
页面 fetch ─▶ routes/（Controller：取参、校验、包响应）
                 └▶ services/（Service：取数、鉴权、调模型）
                        ├▶ SQLite 三张表
                        ├▶ conversations.json（AI 会话）
                        └▶ 大模型 API（SSE）
```

## 6. 请求链路

| 动作 | 请求 | 入口 | 表 |
| --- | --- | --- | --- |
| 首页 | `GET /api/products/list?page=1&size=100` | `routes/products.js` | `wu_product` |
| 女装列表 | `GET /api/products/list?category=女装` | 同上 | `wu_product`（过滤） |
| 详情 | `GET /api/products/detail?id=3` | 同上 | `wu_product`（主键） |
| 登录 | `GET /api/user/captcha` + `POST /api/user/login` | `routes/user.js` | `wu_user` |
| 后台 | `GET /api/admin/stat/overview`（Bearer） | `routes/admin.js` | 三表聚合 |
| AI | `POST /api/ai/chat`（`stream:true`） | `routes/ai.js` | 不查表，读会话 JSON，返回 SSE |

请求文件指代码写在哪（`list.html`），请求参数指本次携带的数据（`category=女装`），同路径不同参数即不同结果。AI 会话存 JSON，不是数据库表。

## 7. 数据表（3 张）

| 表 | 内容 | 关键字段 |
| --- | --- | --- |
| `wu_product` | 商品 | name、price、img、category、stock、desc |
| `wu_category` | 分类 | name、code |
| `wu_user` | 账号 | username、passwordHash、salt、role |

行结构统一 `id + data(JSON) + createdAt`。库文件 `backend/data/taobao_ai.sqlite`，建表 SQL 见 [wuhuan_database.md](backend/wuhuan_database.md)。

## 8. 接口

响应统一 `{ code, msg, data }`，`code=0` 成功；未登录 401、无权限 403。完整示例见 [wuhuan_interface.md](backend/wuhuan_interface.md)，可导入 [Postman 集合](backend/wuhuan_postman_collection.json)。

| 模块 | 接口 |
| --- | --- |
| 商品 | `GET /api/products/list`、`/detail?id=`、`/search?keyword=` |
| 用户 | `GET /api/user/captcha`、`POST /api/user/register`、`/login`、`GET /api/user/me` |
| 后台 | `GET /api/admin/stat/overview`、`/products`、`/categories`、`/users`（增删改查）、`/images`、`/product-presets` |
| AI | `GET /api/ai/config`、`/prompt`、`/conversations`（增删改查）、`POST /api/ai/chat`、`GET /api/ai/conversations/:id/export` |

## 9. 约定与安全

- 密钥只存 `backend/.env`（已 gitignore），接口只返回"是否已配置"
- token 用 HMAC-SHA256 签名，含 uid 与 7 天有效期，篡改即失效
- CSS 类名、JS 变量/函数、表名统一 `wu_` 前缀；文件头注释含姓名、学号、时间、模型
- 前端接口日志与错误统一输出到控制台

## 10. 在线地址

| 用途 | 地址 |
| --- | --- |
| 页面（GitHub Pages） | <https://wuhuan-dev.github.io/taobao/> |
| 云端后端 | <https://37pj3al4sgkwhk21cvh.traesite.cn> |
| GitHub / Gitee | <https://github.com/wuhuan-dev/taobao> / <https://gitee.com/wu-huan-111/taobao-web-project> |

接口地址在 `frontend/js/wu_config.js` 维护：本地走同源，线上自动切云端。发布前端：`git subtree push --prefix frontend github gh-pages`。云端为临时目录，重启回到空库；未注入密钥，在线 AI 不可用。

## 11. 常见问题

- **首页暂无商品**：初始空库，后台新增后出现
- **关掉后端页面也打不开**：本机单进程，属正常；云端版页面可开
- **AI 提示未配置密钥**：`.env` 缺 `LLM_API_KEY`
- **双击 HTML 取不到数据**：须用 `http://localhost:8028/`，`file://` 会被跨域拦截
- **后台改完前台没变**：Ctrl+F5 强刷，或后端未启动
