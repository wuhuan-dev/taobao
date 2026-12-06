/**
 * routes/products.js —— 商品公开接口
 * 学号：24001011028 姓名：wuhuan
 * 统一响应：{ code, msg, data }，code 为 0 表示成功
 */
const express = require('express');
const { wu_productStore } = require('../services/wu_db');

const router = express.Router();
const ok = (res, data, msg = 'ok') => res.json({ code: 0, msg, data });
const fail = (res, code, msg) => res.json({ code, msg, data: null });

function wu_toInt(value, def) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : def;
}

// 商品列表（支持分类过滤与分页）
router.get('/list', (req, res) => {
  const page = Math.max(1, wu_toInt(req.query.page, 1));
  const size = Math.min(100, Math.max(1, wu_toInt(req.query.size, 10)));
  const category = String(req.query.category || '').trim();

  let rows = wu_productStore.list();
  if (category) {
    rows = rows.filter(item => String(item.category || '') === category);
  }

  const total = rows.length;
  ok(res, {
    list: rows.slice((page - 1) * size, page * size),
    total: total,
    page: page,
    size: size
  });
});

// 商品详情
router.get('/detail', (req, res) => {
  const id = req.query.id;
  if (id === undefined || id === '') return fail(res, 4001, '缺少商品 ID');
  const product = wu_productStore.get(id);
  if (!product) return fail(res, 4041, '商品不存在');
  ok(res, product);
});

// 商品搜索（模糊匹配名称与描述）
router.get('/search', (req, res) => {
  const result = wu_productStore.searchPage({
    kw: req.query.kw,
    page: req.query.page,
    size: req.query.size,
    fields: ['name', 'desc']
  });
  ok(res, result);
});

module.exports = router;
