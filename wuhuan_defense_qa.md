
## 六、分层职责：请求写在哪个文件、Controller 与 Service 各做什么

### 1. 前端请求代码的位置

| 页面 | 请求代码写在哪个文件 | 运行时请求 |
| --- | --- | --- |
| 首页 | `frontend/index.html` 底部 `<script>`（约 486 行起） | `GET /api/products/list?page=1&size=100` |
| 女装/男装列表 | `frontend/list.html` 的 `<script>`（约 132~174 行） | `GET /api/products/list?category=女装&page=1&size=50` |
| 商品详情 | `frontend/detail.html` 的 `<script>`（约 145~215 行） | `GET /api/products/detail?id=1` |
| 登录/注册 | `frontend/login.html`、`frontend/register.html` 内联脚本 | `GET /api/user/captcha`、`POST /api/user/login` |
| 后台管理 | `frontend/admin.html` 内联脚本，统一由 `wu_api()` 封装（约 609 行） | `GET /api/admin/products?page=1&size=5` |
| AI 导购 | `frontend/js/ai.js` | `POST /api/ai/chat`（SSE 流式） |

### 2. 后端分层（没有独立的 Model 层）

| 层 | 文件 | 职责 |
| --- | --- | --- |
| 路由层 / Controller | `backend/routes/products.js`、`user.js`、`admin.js`、`ai.js` | 接收 HTTP 请求、从 `req.query` / `req.body` 取参数并校验、调用 Service 取数、把结果包成 `{code,msg,data}` 返回；不含 SQL |
| 服务层 / Service | `backend/services/wu_db.js`（数据访问：list / get / search / create / update / delete）、`wu_auth.js`（scrypt 密码、HMAC Token、角色校验）、`llm.js`（调大模型）、`context.js`（Token 预算与历史压缩） | 真正的业务与数据逻辑 |
| 数据层 | SQLite 文件 `backend/data/taobao_ai.sqlite` | 三张业务表，行结构 `id + data(JSON) + createdAt` |

### 3. 数据表一共 3 张

| 表名 | 用途 | 关键字段（存在 data 列的 JSON 里） |
| --- | --- | --- |
| `wu_product` | 商品 | name、price、originPrice、img、category、stock、desc、tags、sold |
| `wu_category` | 商品分类 | name、code |
| `wu_user` | 用户账号 | username、passwordHash、salt、role（admin / user） |

> AI 会话**不是表**，保存在 `backend/data/conversations.json`，答辩时别说成数据表。

### 4. 完整链路（20 秒口述版）

> 打开列表页 → 页面里 `list.html` 的脚本执行 `fetch('/api/products/list?category=女装')` → 请求进入 `routes/products.js` 的 `router.get('/list')`（Controller）→ 它取出 `category/page/size` 交给 `services/wu_db.js` 的 `searchPage()`（Service）→ Service 用 SQL 查 `wu_product` 表并按 `category` 过滤 → 结果逐级返回，Controller 包成 `{code:0,msg:'ok',data:{list,total}}` → 前端拿到 `data.list` 调 `renderItems()` 生成 DOM 渲染。

## 七、辨析：“请求文件”和“请求是否带参数”不是一回事

| 维度 | 请求文件 | 请求是否带参数 |
| --- | --- | --- |
| 指的是 | 发出请求的代码**写在哪个文件**（如 `list.html`、`ai.js`） | 这一次请求**运行时携带的数据**（query / body / header） |
| 性质 | 静态的代码归属，写一次就固定 | 动态的运行时数据，每次调用可以不同 |
| 会不会变 | 不改代码就不变 | 换分类、翻页、换关键词就会变 |
| 例子 | 首页和列表页是两个不同的“请求文件” | 两者都调 `/api/products/list`，但列表页多传了 `category=女装` |

一句话回答：**文件解决“代码在哪里”，参数解决“这次要什么数据”**；接口路径相同，不代表请求相同——同源接口 + 不同参数，就是不同的查询结果。
