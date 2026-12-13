# 数据库设计（wuhuan_database.md）

- **路径 A 实际数据库**：Node.js 内置 `node:sqlite`，库文件 `backend/data/taobao_ai.sqlite`（无需安装 MySQL）。
  - `services/wu_db.js` 用 `CREATE TABLE` 建 `wu_product` / `wu_category` / `wu_user` 三张表，首次运行自动从 `backend/data/wu_*.json` 迁移历史数据。
  - 导出文件 `backend/database_export.sql` 可直接重建这三张表与全部测试数据（`sqlite3 taobao_ai.sqlite < database_export.sql`）。
  - MySQL 8.0 等价建表脚本见 `backend/schema.sql`（库名 `taobao_ai`，字符集 `utf8mb4`）。
- AI 会话：`backend/services/store.js` 使用 JSON 文件持久化 `conversations.json`；下表 `wu_conversation` / `wu_message` / `wu_ai_call_log` 是 MySQL 迁移脚本中的逻辑表，运行时不创建 SQLite 表。
- 表清单：`wu_product`（商品表）、`wu_category`（分类表）、`wu_user`（用户表）、`wu_conversation`（会话表）、`wu_message`（消息表）、`wu_ai_call_log`（模型调用日志表）

## 0. 实际使用的 SQLite 三表（路径 A）

| 表名 | 主键 | 主要字段 | 说明 |
| --- | --- | --- | --- |
| wu_product | id (INTEGER) | name / price / img / category / stock / desc / createdAt | 商品，整行以 JSON 存于 data 列，便于字段扩展 |
| wu_category | id (INTEGER) | name / code / sort | 商品分类 |
| wu_user | id (INTEGER) | username / passwordHash / salt / role / createdAt | 用户，密码 scrypt 加盐哈希 |

> 三张表均以本人姓名拼音 `wu_` 开头，符合命名规范。CRUD、分页、模糊搜索均由 `services/wu_db.js` 提供，接口见 `wuhuan_interface.md`。

## 1. wu_conversation —— 会话表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | VARCHAR(32) | 主键，会话 ID |
| title | VARCHAR(100) | 会话标题，取首条用户消息前 20 字 |
| summary | TEXT | 历史对话压缩摘要 |
| message_count | INT | 消息条数（冗余统计） |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 最后更新时间 |

## 2. wu_message —— 消息表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT UNSIGNED | 主键，自增 |
| conversation_id | VARCHAR(32) | 外键，关联 wu_conversation.id |
| role | ENUM('system','user','assistant') | 消息角色 |
| content | TEXT | 消息正文 |
| token_count | INT | 估算 Token 数 |
| created_at | DATETIME | 创建时间 |

索引：`idx_conv_created (conversation_id, created_at)`，用于按会话回放历史消息。

## 3. wu_ai_call_log —— 模型调用日志表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT UNSIGNED | 主键，自增 |
| conversation_id | VARCHAR(32) | 关联会话 |
| model | VARCHAR(64) | 模型名称 |
| prompt_tokens | INT | 输入 Token |
| completion_tokens | INT | 输出 Token |
| latency_ms | INT | 响应耗时（毫秒） |
| status | TINYINT | 1 成功 / 0 失败 |
| error_msg | VARCHAR(500) | 失败原因 |
| created_at | DATETIME | 调用时间 |

## 4. 建表与测试数据

完整 SQL 见 [schema.sql](./schema.sql)，包含 6 张表（`wu_product` / `wu_category` / `wu_user` 及 3 张 AI 逻辑表）和 3 条会话、8 条消息、3 条调用日志测试数据。

执行方式：

```bash
mysql -u root -p < backend/schema.sql
```

## 5. 常用查询

```sql
-- 查询某会话的完整对话（按时间回放）
SELECT role, content, created_at
FROM message
WHERE conversation_id = 'c20261126001'
ORDER BY created_at;

-- 统计每个会话的消息数与最近更新时间
SELECT c.id, c.title, COUNT(m.id) AS msg_count, c.updated_at
FROM wu_conversation c
LEFT JOIN wu_message m ON m.conversation_id = c.id
GROUP BY c.id
ORDER BY c.updated_at DESC;

-- 统计模型平均耗时与 Token 消耗
SELECT model, COUNT(*) AS calls, AVG(latency_ms) AS avg_ms,
       SUM(prompt_tokens + completion_tokens) AS total_tokens
FROM ai_call_log
WHERE status = 1
GROUP BY model;
```

## 6. wu_product —— 商品表

对应运行时文件 `backend/data/wu_products.json`，由 `services/wu_db.js` 初始化。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INT UNSIGNED | 主键，自增 |
| name | VARCHAR(100) | 商品名称 |
| price | DECIMAL(10,2) | 价格（元） |
| img | VARCHAR(200) | 图片相对路径（如 `images/goods1.png`） |
| category | VARCHAR(50) | 分类名称（如 `女装`） |
| stock | INT | 库存数量 |
| description | VARCHAR(500) | 商品描述 |
| created_at | DATETIME | 创建时间 |

索引：`idx_category (category)`，用于栏目页按分类筛选。

## 7. wu_category —— 分类表

对应运行时文件 `backend/data/wu_categories.json`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INT UNSIGNED | 主键，自增 |
| name | VARCHAR(50) | 分类名称（如 `女装`） |
| code | VARCHAR(50) | 分类标识（如 `women`） |
| created_at | DATETIME | 创建时间 |

索引：`uniq_code (code)` 唯一索引，避免分类标识重复。

## 8. wu_user —— 用户表

对应运行时文件 `backend/data/wu_users.json`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INT UNSIGNED | 主键，自增 |
| username | VARCHAR(20) | 用户名，唯一 |
| password_hash | VARCHAR(128) | scrypt 密码哈希（hex） |
| salt | VARCHAR(64) | 随机盐（hex，16 字节） |
| role | ENUM('admin','user') | 角色，默认 `user` |
| created_at | DATETIME | 注册时间 |

索引：`uniq_username (username)` 唯一索引。密码由 `services/wu_auth.js` 的 `wu_hashPassword` 生成，任何情况下都不返回给前端。

## 9. 运行时持久化说明

- 当前开发环境不依赖 MySQL：`services/wu_db.js` 通过 `wu_createStore(filename, seedData)` 管理 `backend/data/wu_products.json`、`wu_categories.json`、`wu_users.json`，首次启动自动写入 seed 数据。
- 运行时的 JSON 字段与上表一一对应（JSON 使用 `desc`、`createdAt` 等驼峰命名，SQL 使用 `description`、`created_at` 等下划线命名）。
- 迁移到 MySQL 时，执行 `backend/schema.sql` 中新增的三张建表语句，并把 store 的读写替换为对应 SQL 即可，接口层无需改动。
- `backend/data/*.json` 已在 `.gitignore` 中忽略，属于运行时数据。
