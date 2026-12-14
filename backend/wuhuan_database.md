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

## 2026-12-13 商品数据补齐（列表页 / 详情页 / 首页瀑布流改为接口取数）

```sql
-- 为原有女装商品补充排序字段 sort，保证列表页新品优先展示
UPDATE wu_product SET data = json_set(data, '$.sort', 20) WHERE id = 1;
UPDATE wu_product SET data = json_set(data, '$.sort', 21) WHERE id = 5;
UPDATE wu_product SET data = json_set(data, '$.sort', 22) WHERE id = 6;
UPDATE wu_product SET data = json_set(data, '$.sort', 23) WHERE id = 7;
UPDATE wu_product SET data = json_set(data, '$.sort', 24) WHERE id = 8;

-- 新增 20 条女装 / 男装展示商品（含标签、销量、店铺、原价等字段）
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (301, '{"id":301,"code":"list_w1","name":"美式座山雕大毛领条纹羽绒服女","price":148.89,"originPrice":189,"img":"images/pages/list_w1.jpg","category":"女装","stock":60,"sold":"2000+人付款","pt":"补贴价","tm":true,"d12":true,"hot":"暖乎乎穿搭 热度+25%","shop":"10年老店 咖加旗舰店 进店","tags":[["限时","red"],["补贴8元","red"],["官方立减12%","red"],["热销爆款","red"]],"desc":"大毛领加厚羽绒服，90%白鸭绒填充，防风保暖，冬季通勤首选。","sort":1}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (302, '{"id":302,"code":"list_w2","name":"显瘦慵懒风条纹毛衣阔腿裤套装女","price":106.75,"originPrice":139,"img":"images/pages/list_w2.jpg","category":"女装","stock":85,"sold":"1万+人看过","pt":"补贴价","tm":false,"d12":false,"hot":"","shop":"回头客10万+ 朝九晚五衣研社","tags":[["退货宝","g"],["包邮","gray"],["满100减12","red"],["超级立减18元","red"],["冬上新","gray"]],"desc":"毛衣加阔腿裤两件套，慵懒显瘦版型，秋冬日常百搭。","sort":2}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (303, '{"id":303,"code":"list_w3","name":"JEEP粉色座山雕棉服外套女冬季","price":168,"originPrice":210,"img":"images/pages/list_w3.jpg","category":"女装","stock":42,"sold":"1000+人付款","pt":"优惠后","tm":false,"d12":true,"hot":"里外皆暖搭 热度+24%","shop":"月上新200+件 JEEPSPIRIT 品…","tags":[["官方立减20%","red"],["包邮","gray"]],"desc":"JEEP 联名款棉服，粉色系设计，宽松廓形加厚保暖。","sort":3}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (304, '{"id":304,"code":"list_w4","name":"韩系毛呢棉服女 2026冬季新款","price":123,"originPrice":158,"img":"images/pages/list_w4.jpg","category":"女装","stock":70,"sold":"1万+人付款","pt":"补贴价","tm":true,"d12":true,"hot":"同款优选·67%用户选购","shop":"","tags":[["退货宝","g"],["包邮","gray"]],"desc":"韩系毛呢拼接棉服，短款设计显高显瘦，2026 冬季新款。","sort":4}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (101, '{"id":101,"code":"101","name":"d''zzit地素长袖针织衫冬新款","price":723,"originPrice":899,"img":"images/women1.png","category":"女装","stock":25,"sold":"700+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[],"desc":"地素专柜同款针织衫，柔软亲肤，冬季内搭外穿皆宜。","sort":5}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (102, '{"id":102,"code":"102","name":"大码胖mm假两件拼接T恤美式复古","price":39.68,"originPrice":59,"img":"images/women2.png","category":"女装","stock":150,"sold":"3000+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[],"desc":"大码显瘦假两件设计，美式复古配色，宽松不挑身材。","sort":6}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (103, '{"id":103,"code":"103","name":"精梳纯棉长袖T恤2XL建议135-155斤","price":30.95,"originPrice":49,"img":"images/women3.png","category":"女装","stock":200,"sold":"200+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[],"desc":"精梳纯棉面料，亲肤透气，大码版型建议 135-155 斤。","sort":7}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (104, '{"id":104,"code":"104","name":"300斤大码正肩亨利领长袖T恤","price":35.9,"originPrice":55,"img":"images/women4.png","category":"女装","stock":180,"sold":"8000+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[],"desc":"正肩版型显精神，亨利领设计，最大可穿 300 斤。","sort":8}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (501, '{"id":501,"code":"cart_p1","name":"300斤特大码女装美式豹纹拼接刺绣牛仔裤","price":95.18,"originPrice":113,"img":"images/pages/cart_p1.jpg","category":"女装","stock":90,"sold":"800+人付款","pt":"补贴价","tm":false,"d12":true,"hot":"","shop":"","tags":[["退货宝","g"],["包邮","gray"]],"desc":"豹纹拼接刺绣设计，特大码宽松版型，高腰显瘦。","sort":9}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (502, '{"id":502,"code":"cart_p2","name":"复古撞色阔腿牛仔裤女春季新款大码胖mm","price":78.1,"originPrice":88.8,"img":"images/pages/cart_p2.jpg","category":"女装","stock":110,"sold":"1000+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[["包邮","gray"]],"desc":"撞色拼接阔腿牛仔裤，垂感面料，大码胖mm友好。","sort":10}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (503, '{"id":503,"code":"cart_p3","name":"美式复古深蓝色低腰阔腿牛仔裤女","price":104.9,"originPrice":119.9,"img":"images/pages/cart_p3.jpg","category":"女装","stock":65,"sold":"500+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[["退货宝","g"]],"desc":"深蓝原牛色，低腰阔腿版型，复古水洗工艺。","sort":11}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (504, '{"id":504,"code":"cart_p4","name":"美式复古宽松直筒休闲牛仔裤","price":89.9,"originPrice":109,"img":"images/women2.png","category":"女装","stock":120,"sold":"2000+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[["包邮","gray"]],"desc":"直筒宽松版型，美式复古水洗，四季可穿。","sort":12}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (401, '{"id":401,"code":"list_m1","name":"悟空有货美式复古解构拼接夹克男","price":119.33,"originPrice":152,"img":"images/pages/list_m1.jpg","category":"男装","stock":55,"sold":"6000+人付款","pt":"直降价","tm":false,"d12":true,"hot":"","shop":"本月上新1498件 悟空有货原创…","tags":[["限时","red"],["直降33元","red"],["满100减12","red"],["先用后付","gray"]],"desc":"解构拼接设计，美式复古风格，宽松廓形夹克外套。","sort":1}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (402, '{"id":402,"code":"list_m2","name":"拉夏贝尔假两件长袖卫衣秋季男士","price":96.18,"originPrice":107,"img":"images/pages/list_m2.jpg","category":"男装","stock":75,"sold":"1000+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"月上新1千件 拉夏贝尔品牌官方店","tags":[["正在秒杀","red"],["直降11元","red"],["满100减12","red"],["退货宝","g"],["包邮","gray"]],"desc":"假两件叠穿设计，纯棉卫衣面料，秋季通勤休闲。","sort":2}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (403, '{"id":403,"code":"list_m3","name":"真维斯美式条纹POLO领套头毛衣男","price":77.6,"originPrice":79.2,"img":"images/pages/list_m3.jpg","category":"男装","stock":95,"sold":"4000+人付款","pt":"直降价","tm":false,"d12":true,"hot":"柔系职场 热度+22%","shop":"月上新700+件 真维斯品牌男装…","tags":[["退货宝","g"],["包邮","gray"],["全网低价","red"],["限时","red"],["直降1.6元","red"],["热销爆款","red"]],"desc":"POLO 领条纹毛衣，真维斯品牌，柔系职场风格。","sort":3}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (404, '{"id":404,"code":"list_m4","name":"美式风半拉链立领卫衣男 宽松百搭","price":60.3,"originPrice":72,"img":"images/pages/list_m4.jpg","category":"男装","stock":130,"sold":"3000+人付款","pt":"直降价","tm":false,"d12":true,"hot":"入选广州产地男装店铺榜","shop":"","tags":[["退货宝","g"],["24小时内发货","gray"],["包邮","gray"]],"desc":"半拉链立领设计，宽松百搭版型，广州产地直供。","sort":4}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (201, '{"id":201,"code":"201","name":"FILA斐乐官方针织休闲运动裤男","price":393.69,"originPrice":459,"img":"images/men1.png","category":"男装","stock":40,"sold":"7000+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[],"desc":"FILA 官方针织运动裤，弹力面料，休闲运动两相宜。","sort":5}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (202, '{"id":202,"code":"202","name":"英伦雅痞假两件格纹衬衫男秋季","price":120.5,"originPrice":148,"img":"images/men2.png","category":"男装","stock":68,"sold":"1万+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[],"desc":"英伦格纹衬衫，假两件层次设计，秋季雅痞风格。","sort":6}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (203, '{"id":203,"code":"203","name":"WASSUP VALS宽松夹克套装","price":189.16,"originPrice":229,"img":"images/men3.png","category":"男装","stock":52,"sold":"2000+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[],"desc":"WASSUP VALS 夹克套装，宽松版型，街头情侣同款。","sort":7}', '2026-12-13T00:00:00.000Z');
INSERT OR REPLACE INTO wu_product (id, data, createdAt) VALUES (204, '{"id":204,"code":"204","name":"美式复古解构拼接夹克3XL","price":155,"originPrice":189,"img":"images/men4.png","category":"男装","stock":60,"sold":"1000+人付款","pt":"直降价","tm":false,"d12":false,"hot":"","shop":"","tags":[],"desc":"解构拼接夹克，最大 3XL，美式复古街头风。","sort":8}', '2026-12-13T00:00:00.000Z');
```

> 说明：商品数据同时以种子文件 `backend/data/wu_product_seed.json` 保存，`services/wu_db.js` 在首次建表时会自动写入，新机器无需手工执行上述 SQL。

## 2026-12-14 改为空库初始（答辩要求：数据必须是真实查询结果）

执行时间：2026-12-14 13:34　修改人：吴欢

```sql
-- 清空商品表，使后端初始为空；前端只显示接口真实返回的数据
DELETE FROM wu_product;
-- 校验
SELECT COUNT(*) FROM wu_product;   -- 0
```

配套代码改动：

- `services/wu_db.js` 增加开关 `WU_SEED_PRODUCTS`，默认 `0`（空库）；设置为 `1` 时才写入 `WU_PRODUCT_SEED_BASE` + `wu_product_seed.json` 的演示数据；
- 商品的 SQLite 初始化不再从 `wu_products.json` 迁移历史数据（`migrateJson: false`），避免旧数据被自动灌入；
- 分类表、用户表仍保留初始化数据（`wu_category` 5 条、`wu_user` 含管理员），否则后台无法登录；
- 前端 `index.html`、`list.html`、`detail.html` 已移除写死的兜底商品，接口返回空时显示"暂无商品"，接口异常时提示"数据加载失败"。

演示流程（证明数据真实）：空库启动 → 首页显示"暂无商品" → 后台新增一条商品 → 前端刷新立即出现 → 后台删除后前端消失。
