# 接口清单（wuhuan_interface.md）

- 服务地址：`http://localhost:8028`
- 统一响应：`{ "code": 0, "msg": "ok", "data": ... }`
- 错误码：`4001` 参数错误 / `4002` 验证码错误或已过期 / `401` 未登录或登录已过期 / `403` 无管理员权限 / `4040` 接口不存在 / `4041` 资源不存在 / `5000` 服务内部错误 / `5001` 大模型调用失败 / `5002` 未配置 API Key / `5041` 调用超时

## 1. GET /api/health

服务健康检查。

响应示例：

```json
{ "code": 0, "msg": "ok", "data": { "time": 1795675404407, "model": "deepseek-ai/DeepSeek-V4-Flash" } }
```

## 2. GET /api/ai/config

读取模型配置（不含密钥），用于前端展示与判断密钥是否配置。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "model": "deepseek-ai/DeepSeek-V4-Flash",
    "baseUrl": "https://api.siliconflow.cn/v1",
    "keyConfigured": true,
    "contextTokenBudget": 3000
  }
}
```

## 3. GET /api/ai/prompt

返回系统提示词全文，便于报告截图取证。

```json
{ "code": 0, "msg": "ok", "data": { "system": "你是淘宝店铺「小淘优选」的智能导购客服…" } }
```

## 4. GET /api/ai/conversations

会话列表（按更新时间倒序，不含消息正文）。

```json
{
  "code": 0,
  "msg": "ok",
  "data": [
    {
      "id": "cmwx6s072ie29",
      "title": "推荐一条百元以内的连衣裙",
      "summary": "",
      "messageCount": 6,
      "createdAt": "2026-11-26T06:43:32.990Z",
      "updatedAt": "2026-11-26T06:45:10.198Z"
    }
  ]
}
```

## 5. POST /api/ai/conversations

新建会话。

请求体：

```json
{ "title": "新会话" }
```

响应：返回完整会话对象 `{ id, title, summary, createdAt, updatedAt, messages: [] }`。

## 6. GET /api/ai/conversations/:id

会话详情，包含 `messages` 历史消息与 `summary` 历史摘要。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "id": "cmwx6s072ie29",
    "title": "推荐一条百元以内的连衣裙",
    "summary": "用户预算 100 元以内，想买夏季连衣裙，已推荐时尚连衣裙 ¥99。",
    "createdAt": "2026-11-26T06:43:32.990Z",
    "updatedAt": "2026-11-26T06:45:10.198Z",
    "messages": [
      { "role": "user", "content": "推荐一条百元以内的连衣裙", "createdAt": "2026-11-26T06:43:40.000Z" },
      { "role": "assistant", "content": "推荐：2024新款时尚连衣裙女装夏季（¥99）…", "createdAt": "2026-11-26T06:43:42.000Z" }
    ]
  }
}
```

## 7. PATCH /api/ai/conversations/:id

重命名会话。请求体 `{ "title": "新标题" }`，标题长度 1~30。

## 8. DELETE /api/ai/conversations/:id

删除会话及其消息。

```json
{ "code": 0, "msg": "ok", "data": { "id": "cmwx6s072ie29" } }
```

## 9. GET /api/ai/conversations/:id/export

导出会话为 Markdown 文件（`Content-Disposition: attachment`），用于会话导出功能演示。

## 10. POST /api/ai/chat

聊天主接口。**流式**（默认）返回 `text/event-stream`，`stream: false` 时返回普通 JSON。

请求体：

```json
{
  "conversationId": "cmwx6s072ie29",
  "content": "满300减30的券怎么领？",
  "stream": true
}
```

非流式响应：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "conversationId": "cmwx6s072ie29",
    "reply": "在首页点击「立即领取」即可领取满 300 减 30 优惠券…",
    "usage": { "prompt_tokens": 512, "completion_tokens": 86, "total_tokens": 598 },
    "elapsed": 1234,
    "compressed": false,
    "summary": ""
  }
}
```

流式事件（每行 `data: {json}`）：

```text
data: {"type":"delta","content":"在首页"}
data: {"type":"delta","content":"点击「立即领取」"}
data: {"type":"done","conversationId":"cmwx6s072ie29","reply":"…","usage":{...},"elapsed":1234,"compressed":false,"summary":""}
data: {"type":"error","code":5002,"msg":"未配置 LLM_API_KEY，请在 backend/.env 中填写后重启服务"}
```

错误示例（未配置密钥，非流式）：

```json
{ "code": 5002, "msg": "未配置 LLM_API_KEY，请在 backend/.env 中填写后重启服务", "data": null }
```

## 11. 说明

- 上下文压缩：当`系统提示词 + 摘要 + 最近消息`估算 token 超过 `CONTEXT_TOKEN_BUDGET`（默认 3000）时，服务端把早期消息摘要化并写入会话 `summary` 字段，历史消息只保留最近若干轮。
- 请求与响应均打印到后端终端，前端 `console.log` 同时输出请求参数与模型返回内容，便于截图取证。

## 11.1 GET /api/user/captcha

获取图形验证码，返回 4 位数字 SVG 与一次性 `captchaId`，5 分钟有效。

```json
{ "code": 0, "msg": "验证码已生成", "data": { "captchaId": "a1b2...", "svg": "<svg ...>...</svg>" } }
```

## 12. POST /api/user/register

用户注册（无需登录）。

请求体：

```json
{ "username": "test", "password": "123456" }
```

参数校验：用户名 3~20 个字符、密码 6~20 个字符、用户名唯一。

成功响应：

```json
{ "code": 0, "msg": "注册成功", "data": { "id": 2, "username": "test" } }
```

失败响应：

```json
{ "code": 4001, "msg": "用户名已存在", "data": null }
```

## 13. POST /api/user/login

用户登录，返回 7 天有效期的 HMAC Token。

请求体：

```json
{ "username": "admin", "password": "123456", "captchaId": "a1b2...", "captcha": "3821" }
```

`captchaId` 与 `captcha` 必须来自 `/api/user/captcha`，校验一次后即失效。

成功响应：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "token": "eyJ1aWQiOjEsImV4cCI6MTc5NjU2MDAwMDAwMH0.9f2c...",
    "user": { "id": 1, "username": "admin" }
  }
}
```

失败响应：

```json
{ "code": 4002, "msg": "验证码错误或已过期", "data": null }
```

```json
{ "code": 4001, "msg": "用户名或密码错误", "data": null }
```

## 14. GET /api/user/me

获取当前登录用户，需在请求头携带 `Authorization: Bearer <token>`。

```json
{ "code": 0, "msg": "ok", "data": { "id": 1, "username": "admin" } }
```

未登录：

```json
{ "code": 401, "msg": "未登录或登录已过期", "data": null }
```

## 15. GET /api/products/list

商品列表（公开接口，无需登录）。

请求参数（query）：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | int | 否 | 页码，默认 1 |
| size | int | 否 | 每页条数，默认 10，最大 100 |
| category | string | 否 | 分类名称（如 `女装`），为空不过滤 |

响应示例：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [
      { "id": 1, "name": "2024新款时尚连衣裙女装夏季", "price": 99, "img": "images/goods1.png", "category": "女装", "stock": 120, "desc": "修身显瘦，通勤约会皆宜，面料舒适透气。" }
    ],
    "total": 4,
    "page": 1,
    "size": 10
  }
}
```

## 16. GET /api/products/detail

商品详情（公开接口）。

请求参数：`id`（必填，商品 ID）。

```json
{
  "code": 0,
  "msg": "ok",
  "data": { "id": 1, "name": "2024新款时尚连衣裙女装夏季", "price": 99, "img": "images/goods1.png", "category": "女装", "stock": 120, "desc": "修身显瘦，通勤约会皆宜，面料舒适透气。" }
}
```

商品不存在：

```json
{ "code": 4041, "msg": "商品不存在", "data": null }
```

## 17. GET /api/products/search

商品搜索（公开接口），对 `name`、`desc` 做不区分大小写的模糊匹配。

请求参数：`kw`（关键词）、`page`（默认 1）、`size`（默认 10）。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [
      { "id": 2, "name": "无线蓝牙耳机入耳式降噪", "price": 199, "img": "images/goods2.png", "category": "数码", "stock": 80, "desc": "主动降噪，续航24小时，佩戴舒适。" }
    ],
    "total": 1,
    "page": 1,
    "size": 10
  }
}
```

## 18. 后台管理接口鉴权说明

以下 `/api/admin/*` 接口全部需要登录且账号角色为 `admin`，请求头必须携带：

```text
Authorization: Bearer <token>
```

未携带或 token 过期时统一返回 HTTP 401：

```json
{ "code": 401, "msg": "未登录或登录已过期", "data": null }
```

普通用户调用时返回 HTTP 403：

```json
{ "code": 403, "msg": "无管理员权限", "data": null }
```

列表类接口统一支持 `kw`（关键词）、`page`（默认 1）、`size`（默认 10），返回 `{ list, total, page, size }`。

## 19. GET /api/admin/products

商品列表（管理端），`kw` 模糊匹配商品名 / 描述 / 分类。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [
      { "id": 1, "name": "2024新款时尚连衣裙女装夏季", "price": 99, "img": "images/goods1.png", "category": "女装", "stock": 120, "desc": "修身显瘦，通勤约会皆宜，面料舒适透气。" }
    ],
    "total": 4,
    "page": 1,
    "size": 10
  }
}
```

## 20. POST /api/admin/products

新增商品。

请求体：

```json
{ "name": "春季薄款风衣", "price": 299, "img": "images/goods1.png", "category": "女装", "stock": 50, "desc": "轻薄防风，百搭通勤。" }
```

成功响应返回新增后的商品对象（含自增 `id` 与 `createdAt`）。

## 21. PUT /api/admin/products/:id

编辑商品，请求体字段可选（只更新传入字段）：

```json
{ "price": 259, "stock": 60 }
```

商品不存在时返回 `{ "code": 4041, "msg": "商品不存在", "data": null }`。

## 22. DELETE /api/admin/products/:id

删除商品。

```json
{ "code": 0, "msg": "删除成功", "data": { "id": "3" } }
```

## 23. GET /api/admin/categories

分类列表（管理端），`kw` 模糊匹配分类名称 / 标识。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [{ "id": 1, "name": "女装", "code": "women" }],
    "total": 4,
    "page": 1,
    "size": 10
  }
}
```

## 24. POST /api/admin/categories

新增分类。

```json
{ "name": "男装", "code": "men" }
```

## 25. PUT /api/admin/categories/:id

编辑分类。

```json
{ "name": "男装", "code": "men" }
```

## 26. DELETE /api/admin/categories/:id

删除分类。

```json
{ "code": 0, "msg": "删除成功", "data": { "id": "5" } }
```

## 27. GET /api/admin/users

用户列表（管理端），不返回 `passwordHash` / `salt`。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [
      { "id": 1, "username": "admin", "role": "admin", "createdAt": "2026-11-01T00:00:00.000Z" }
    ],
    "total": 2,
    "page": 1,
    "size": 10
  }
}
```

## 28. POST /api/admin/users

新增用户，密码由服务端加盐哈希后存储。

```json
{ "username": "tester", "password": "123456", "role": "user" }
```

## 29. PUT /api/admin/users/:id

编辑用户：可修改 `username`、`role`；传入非空 `password` 时重置密码，留空则不修改。

```json
{ "username": "tester", "role": "admin", "password": "" }
```

## 30. DELETE /api/admin/users/:id

删除用户（不能删除当前登录账号）。

```json
{ "code": 0, "msg": "删除成功", "data": { "id": "3" } }
```

## 31. GET /api/admin/stat/overview

后台统计概览。

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "productCount": 4,
    "categoryCount": 4,
    "userCount": 2,
    "conversationCount": 3,
    "productsByCategory": [
      { "name": "女装", "value": 1 },
      { "name": "数码", "value": 1 },
      { "name": "家居", "value": 1 },
      { "name": "美妆", "value": 1 }
    ],
    "recent7Days": [
      { "date": "2026-11-30", "count": 0 },
      { "date": "2026-12-01", "count": 0 },
      { "date": "2026-12-02", "count": 0 },
      { "date": "2026-12-03", "count": 0 },
      { "date": "2026-12-04", "count": 0 },
      { "date": "2026-12-05", "count": 0 },
      { "date": "2026-12-06", "count": 0 }
    ]
  }
}
```

## 2026-12-13 前端接入说明（商品数据统一走接口）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | GET /api/products/list、GET /api/products/detail |
| HTTP 方法 | GET |
| 请求参数 | list：category=女装/男装、page=1、size=50；detail：id=301 |
| 变更说明 | 列表页 list.html、详情页 detail.html、首页瀑布流 index.html 的商品数据改为从接口获取；接口在原有字段基础上返回展示字段：code、originPrice、tags、sold、pt、hot、shop、tm、d12、sort |
| 接口地址 | 前端统一使用相对路径 /api/...，并支持 window.WU_API_BASE 覆盖，未写死 localhost |
| 修改时间 | 2026-12-13 |

响应示例（list）：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [
      { "id": 301, "code": "list_w1", "name": "美式座山雕大毛领条纹羽绒服女", "price": 148.89, "originPrice": 189, "img": "images/pages/list_w1.jpg", "category": "女装", "stock": 60, "sold": "2000+人付款", "pt": "补贴价", "tm": true, "d12": true, "hot": "暖乎乎穿搭 热度+25%", "shop": "10年老店 咖加旗舰店 进店", "tags": [["限时","red"],["补贴8元","red"]], "sort": 1 }
    ],
    "total": 17, "page": 1, "size": 50
  }
}
```

## 2026-12-14 新增接口：后台图片素材列表

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/admin/images` |
| HTTP 方法 | GET |
| 请求参数 | 无（需请求头 `Authorization: Bearer <token>`，且当前用户 `role=admin`） |
| 响应格式 | `{ "code": 0, "msg": "ok", "data": { "total": 118, "list": ["images/ai.svg", "images/goods1.png", "..."] } }` |
| 说明 | 递归扫描 `frontend/images` 目录，返回全部可选图片的相对路径，供后台新增/编辑商品时下拉选择；未登录返回 401，非管理员返回 403 |
| 修改时间 | 2026-12-14 17:05 |

## 2026-12-14 新增接口：商品预设清单（名称/价格一键选择）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/admin/product-presets` |
| HTTP 方法 | GET |
| 请求参数 | 无（需请求头 `Authorization: Bearer <token>`，且 `role=admin`） |
| 响应格式 | `{ "code": 0, "msg": "ok", "data": { "total": 20, "list": [ { "name": "美式座山雕大毛领条纹羽绒服女", "price": 148.89, "originPrice": 189, "category": "女装", "stock": 60, "img": "images/pages/list_w1.jpg", "desc": "..." } ] } }` |
| 说明 | 读取 `backend/data/wu_product_seed.json`，供后台新增商品时下拉选择；选中后前端自动填价格、分类、库存、图片、描述 |
| 修改时间 | 2026-12-14 17:35 |
