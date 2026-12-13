-- SQLite 数据库导出（路径A真实数据库）
-- 学号：24001011028 姓名：wuhuan 导出时间：2026-12-06T14:48:23.540Z
-- 重建：sqlite3 taobao_ai.sqlite < database_export.sql

PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
DROP TABLE IF EXISTS wu_product;
CREATE TABLE wu_product (id INTEGER PRIMARY KEY, data TEXT NOT NULL, createdAt TEXT);
INSERT INTO wu_product VALUES (1, '{"id":1,"name":"2024新款时尚连衣裙女装夏季","price":99,"img":"images/goods1.png","category":"女装","stock":120,"desc":"修身显瘦，通勤约会皆宜，面料舒适透气。"}', '2026-12-06T14:38:50.729Z');
INSERT INTO wu_product VALUES (2, '{"id":2,"name":"无线蓝牙耳机入耳式降噪","price":199,"img":"images/goods2.png","category":"数码","stock":80,"desc":"主动降噪，续航24小时，佩戴舒适。"}', '2026-12-06T14:38:50.760Z');
INSERT INTO wu_product VALUES (3, '{"id":3,"name":"北欧简约实木书桌电脑桌","price":399,"img":"images/goods3.png","category":"家居","stock":35,"desc":"实木材质，稳固耐用，简约北欧风。"}', '2026-12-06T14:38:50.782Z');
INSERT INTO wu_product VALUES (4, '{"id":4,"name":"保湿补水面膜男女通用10片装","price":59.9,"img":"images/goods4.png","category":"美妆","stock":200,"desc":"深层补水，温和不刺激，10片装。"}', '2026-12-06T14:38:50.807Z');
DROP TABLE IF EXISTS wu_category;
CREATE TABLE wu_category (id INTEGER PRIMARY KEY, data TEXT NOT NULL, createdAt TEXT);
INSERT INTO wu_category VALUES (1, '{"id":1,"name":"女装","code":"women"}', '2026-12-06T14:38:50.873Z');
INSERT INTO wu_category VALUES (2, '{"id":2,"name":"数码","code":"digital"}', '2026-12-06T14:38:50.900Z');
INSERT INTO wu_category VALUES (3, '{"id":3,"name":"家居","code":"home"}', '2026-12-06T14:38:50.927Z');
INSERT INTO wu_category VALUES (4, '{"id":4,"name":"美妆","code":"beauty"}', '2026-12-06T14:38:50.946Z');
DROP TABLE IF EXISTS wu_user;
CREATE TABLE wu_user (id INTEGER PRIMARY KEY, data TEXT NOT NULL, createdAt TEXT);
INSERT INTO wu_user VALUES (1, '{"id":1,"username":"admin","passwordHash":"3f78f675ad326e8a1b592528ad1cdb60ce5679749bfb917b366ed2a7a689d6833fc73651ac2a88f27fb66cc97cc9e3e372c48d0f7c4f4fc64efc046fa2aabeef","salt":"754732d8dde22a762c92ce19287762cb","createdAt":"2026-11-01T00:00:00.000Z","role":"admin"}', '2026-11-01T00:00:00.000Z');
INSERT INTO wu_user VALUES (2, '{"username":"test","passwordHash":"26d4bde2b69ddf80e30c8d6f297e0a2222c2b1937b3541d4ec0ad18e06ec4884dd7ec368571d51fcbb6ee76cfa09074c79a4d8ad450bec5d3a371aa672885c47","salt":"47b6fee2cc7326465d7ec2a8e64fb0b4","role":"user","id":2,"createdAt":"2026-12-06T07:27:05.083Z"}', '2026-12-06T07:27:05.083Z');
INSERT INTO wu_user VALUES (3, '{"username":"verify_test2","passwordHash":"91f2ff959a0a187bb153a47c4a04d2e31c002f2a1e1820ad174b913fc1c93b1957cae0fc923800896c4ab5a4e761793ed1f4b1b10c942144f0166442c9ebc571","salt":"c49f16b5546769123062926f156deec5","role":"user","id":3,"createdAt":"2026-12-06T07:32:42.065Z"}', '2026-12-06T07:32:42.065Z');
COMMIT;
