-- ============================================================
-- 淘宝智能导购客服 数据库建表脚本
-- 学号：24001011028 姓名：wuhuan
-- 数据库：MySQL 8.0
-- 执行：mysql -u root -p < backend/schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS taobao_ai
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_general_ci;

USE taobao_ai;

DROP TABLE IF EXISTS wu_ai_call_log;
DROP TABLE IF EXISTS wu_message;
DROP TABLE IF EXISTS wu_conversation;

-- 会话表
CREATE TABLE wu_conversation (
  id            VARCHAR(32)  NOT NULL COMMENT '会话ID',
  title         VARCHAR(100) NOT NULL DEFAULT '新会话' COMMENT '会话标题',
  summary       TEXT         NULL COMMENT '历史对话压缩摘要',
  wu_message_count INT          NOT NULL DEFAULT 0 COMMENT '消息条数',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id)
) ENGINE = InnoDB COMMENT = 'AI 会话表';

-- 消息表
CREATE TABLE wu_message (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  wu_conversation_id VARCHAR(32)     NOT NULL COMMENT '会话ID',
  role            ENUM('system', 'user', 'assistant') NOT NULL COMMENT '消息角色',
  content         TEXT            NOT NULL COMMENT '消息正文',
  token_count     INT             NOT NULL DEFAULT 0 COMMENT '估算Token数',
  created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_wu_conv_created (wu_conversation_id, created_at),
  CONSTRAINT fk_wu_message_wu_conversation FOREIGN KEY (wu_conversation_id)
    REFERENCES wu_conversation (id) ON DELETE CASCADE
) ENGINE = InnoDB COMMENT = 'AI 消息表';

-- 模型调用日志表
CREATE TABLE wu_ai_call_log (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  wu_conversation_id   VARCHAR(32)     NULL COMMENT '会话ID',
  model             VARCHAR(64)     NOT NULL COMMENT '模型名称',
  prompt_tokens     INT             NOT NULL DEFAULT 0 COMMENT '输入Token',
  completion_tokens INT             NOT NULL DEFAULT 0 COMMENT '输出Token',
  latency_ms        INT             NOT NULL DEFAULT 0 COMMENT '响应耗时(ms)',
  status            TINYINT         NOT NULL DEFAULT 1 COMMENT '1成功 0失败',
  error_msg         VARCHAR(500)    NULL COMMENT '失败原因',
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '调用时间',
  PRIMARY KEY (id),
  KEY idx_wu_conversation (wu_conversation_id)
) ENGINE = InnoDB COMMENT = '大模型调用日志表';

-- ============================================================
-- 测试数据（3 个会话 / 8 条消息 / 3 条调用日志）
-- ============================================================

INSERT INTO wu_conversation (id, title, summary, wu_message_count) VALUES
('c20261126001', '推荐一条百元以内的连衣裙', '', 4),
('c20261126002', '满300减30的券怎么领', '', 2),
('c20261126003', '耳机支持7天无理由退换吗', '用户咨询无线蓝牙耳机的退货政策。', 2);

INSERT INTO wu_message (wu_conversation_id, role, content, token_count) VALUES
('c20261126001', 'user',      '推荐一条百元以内的连衣裙', 14),
('c20261126001', 'assistant', '推荐：2024新款时尚连衣裙女装夏季（¥99）。纯棉面料，夏季透气，100元内性价比高。需要我帮您加入购物车吗？', 62),
('c20261126001', 'user',      '有别的颜色吗', 8),
('c20261126001', 'assistant', '这款目前有米白、雾蓝、黑色三种颜色，尺码 S~XL 齐全，建议按平时尺码选择。', 46),
('c20261126002', 'user',      '满300减30的券怎么领？', 13),
('c20261126002', 'assistant', '在首页悬浮广告条点击「立即领取」即可领取满300减30优惠券，领取后在提交订单页自动抵扣。', 52),
('c20261126003', 'user',      '耳机支持7天无理由退换吗', 13),
('c20261126003', 'assistant', '支持。无线蓝牙降噪耳机在不影响二次销售的情况下支持7天无理由退换，运费险已赠送。', 48);

INSERT INTO wu_ai_call_log (wu_conversation_id, model, prompt_tokens, completion_tokens, latency_ms, status, error_msg) VALUES
('c20261126001', 'deepseek-ai/DeepSeek-V4-Flash', 486, 78, 1543, 1, NULL),
('c20261126002', 'deepseek-ai/DeepSeek-V4-Flash', 503, 64, 1321, 1, NULL),
('c20261126003', 'deepseek-ai/DeepSeek-V4-Flash', 512, 0, 60012, 0, '调用大模型超时，请稍后重试');

-- ============================================================
-- 商品 / 分类 / 用户（对应 backend/data/wu_*.json）
-- ============================================================

DROP TABLE IF EXISTS wu_product;
DROP TABLE IF EXISTS wu_category;
DROP TABLE IF EXISTS wu_user;

-- 商品表
CREATE TABLE wu_product (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT COMMENT '主键',
  name        VARCHAR(100)  NOT NULL COMMENT '商品名称',
  price       DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '价格（元）',
  img         VARCHAR(200)  NOT NULL DEFAULT '' COMMENT '图片相对路径',
  category    VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '分类名称',
  stock       INT           NOT NULL DEFAULT 0 COMMENT '库存数量',
  description VARCHAR(500)  NULL COMMENT '商品描述',
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_category (category)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '商品表';

-- 分类表
CREATE TABLE wu_category (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  name       VARCHAR(50)  NOT NULL COMMENT '分类名称',
  code       VARCHAR(50)  NOT NULL COMMENT '分类标识',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  UNIQUE KEY uniq_code (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '商品分类表';

-- 用户表
CREATE TABLE wu_user (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  username      VARCHAR(20)  NOT NULL COMMENT '用户名',
  password_hash VARCHAR(128) NOT NULL COMMENT 'scrypt 密码哈希（hex）',
  salt          VARCHAR(64)  NOT NULL COMMENT '随机盐（hex）',
  role          ENUM('admin', 'user') NOT NULL DEFAULT 'user' COMMENT '角色',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  PRIMARY KEY (id),
  UNIQUE KEY uniq_username (username)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '用户表';

-- 商品测试数据（与 services/wu_db.js 的 seed 一致）
INSERT INTO wu_product (id, name, price, img, category, stock, description) VALUES
(1, '2024新款时尚连衣裙女装夏季', 99.00, 'images/goods1.png', '女装', 120, '修身显瘦，通勤约会皆宜，面料舒适透气。'),
(2, '无线蓝牙耳机入耳式降噪', 199.00, 'images/goods2.png', '数码', 80, '主动降噪，续航24小时，佩戴舒适。'),
(3, '北欧简约实木书桌电脑桌', 399.00, 'images/goods3.png', '家居', 35, '实木材质，稳固耐用，简约北欧风。'),
(4, '保湿补水面膜男女通用10片装', 59.90, 'images/goods4.png', '美妆', 200, '深层补水，温和不刺激，10片装。');

-- 分类测试数据
INSERT INTO wu_category (id, name, code) VALUES
(1, '女装', 'women'),
(2, '数码', 'digital'),
(3, '家居', 'home'),
(4, '美妆', 'beauty');

-- 用户测试数据（与 backend/database_export.sql 一致；明文密码为 123456）
INSERT INTO wu_user (id, username, password_hash, salt, role, created_at) VALUES
(1, 'admin', '3f78f675ad326e8a1b592528ad1cdb60ce5679749bfb917b366ed2a7a689d6833fc73651ac2a88f27fb66cc97cc9e3e372c48d0f7c4f4fc64efc046fa2aabeef', '754732d8dde22a762c92ce19287762cb', 'admin', '2026-11-01 00:00:00'),
(2, 'test', '26d4bde2b69ddf80e30c8d6f297e0a2222c2b1937b3541d4ec0ad18e06ec4884dd7ec368571d51fcbb6ee76cfa09074c79a4d8ad450bec5d3a371aa672885c47', '47b6fee2cc7326465d7ec2a8e64fb0b4', 'user', '2026-12-06 07:27:05');
