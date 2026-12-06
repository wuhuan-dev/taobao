/**
 * services/wu_db.js —— 通用 JSON 存储
 * 学号：24001011028 姓名：wuhuan
 * 管理商品 / 分类 / 用户三个实体，首次运行用 seed 初始化并写盘。
 * 生产环境可按 backend/wuhuan_database.md 的建表 SQL 迁移到 MySQL。
 */
const fs = require('fs');
const path = require('path');
const { wu_hashPassword } = require('./wu_auth');

const DATA_DIR = path.join(__dirname, '..', 'data');

function nowIso() {
  return new Date().toISOString();
}

// 按数字 id 升序，非数字 id 退回字符串比较
function wu_compareById(a, b) {
  const na = Number(a.id);
  const nb = Number(b.id);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return String(a.id).localeCompare(String(b.id));
}

/**
 * 工厂：创建某个 JSON 文件的存储对象
 * @param {string} filename  data 目录下的文件名（或绝对路径）
 * @param {Array|Function} seedData 初始数据，支持函数（用户 seed 需要动态生成密码哈希）
 */
function wu_createStore(filename, seedData) {
  const file = path.isAbsolute(filename) ? filename : path.join(DATA_DIR, filename);
  let cache = loadStore();

  function loadStore() {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(file)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        console.error(`数据文件 ${filename} 损坏，已重置：`, e.message);
      }
      return [];
    }
    const seed = typeof seedData === 'function' ? seedData() : seedData;
    const initial = JSON.parse(JSON.stringify(seed || []));
    fs.writeFileSync(file, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }

  function save() {
    fs.writeFileSync(file, JSON.stringify(cache, null, 2), 'utf8');
  }

  function list() {
    return cache.slice().sort(wu_compareById).map(item => Object.assign({}, item));
  }

  function get(id) {
    return cache.find(item => String(item.id) === String(id)) || null;
  }

  function create(record) {
    const maxId = cache.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    const item = Object.assign({}, record, {
      id: maxId + 1,
      createdAt: record && record.createdAt ? record.createdAt : nowIso()
    });
    cache.push(item);
    save();
    return Object.assign({}, item);
  }

  function update(id, patch) {
    const item = get(id);
    if (!item) return null;
    const safePatch = Object.assign({}, patch || {});
    delete safePatch.id;
    Object.assign(item, safePatch);
    save();
    return Object.assign({}, item);
  }

  function remove(id) {
    const index = cache.findIndex(item => String(item.id) === String(id));
    if (index === -1) return false;
    cache.splice(index, 1);
    save();
    return true;
  }

  // 分页 + 关键词模糊搜索（不区分大小写）
  function searchPage(options) {
    const opts = options || {};
    const keyword = String(opts.kw || '').trim().toLowerCase();
    const fields = Array.isArray(opts.fields) ? opts.fields : [];
    const page = Math.max(1, parseInt(opts.page, 10) || 1);
    const size = Math.max(1, parseInt(opts.size, 10) || 10);

    let rows = list();
    if (keyword) {
      rows = rows.filter(item => fields.some(field => {
        const value = item[field] === undefined || item[field] === null ? '' : String(item[field]);
        return value.toLowerCase().indexOf(keyword) !== -1;
      }));
    }

    const total = rows.length;
    return {
      list: rows.slice((page - 1) * size, page * size),
      total,
      page,
      size
    };
  }

  return { list, get, create, update, remove, searchPage };
}

// ================= 初始数据 =================

const WU_PRODUCT_SEED = [
  { id: 1, name: '2024新款时尚连衣裙女装夏季', price: 99.00, img: 'img/goods1.png', category: '女装', stock: 120, desc: '修身显瘦，通勤约会皆宜，面料舒适透气。' },
  { id: 2, name: '无线蓝牙耳机入耳式降噪', price: 199.00, img: 'img/goods2.png', category: '数码', stock: 80, desc: '主动降噪，续航24小时，佩戴舒适。' },
  { id: 3, name: '北欧简约实木书桌电脑桌', price: 399.00, img: 'img/goods3.png', category: '家居', stock: 35, desc: '实木材质，稳固耐用，简约北欧风。' },
  { id: 4, name: '保湿补水面膜男女通用10片装', price: 59.90, img: 'img/goods4.png', category: '美妆', stock: 200, desc: '深层补水，温和不刺激，10片装。' }
];

const WU_CATEGORY_SEED = [
  { id: 1, name: '女装', code: 'women' },
  { id: 2, name: '数码', code: 'digital' },
  { id: 3, name: '家居', code: 'home' },
  { id: 4, name: '美妆', code: 'beauty' }
];

// 用户 seed 需要运行时生成密码哈希，避免把明文/固定哈希写死在文件里
function wu_userSeed() {
  const { salt, hash } = wu_hashPassword('123456');
  return [
    {
      id: 1,
      username: 'admin',
      passwordHash: hash,
      salt: salt,
      createdAt: '2026-11-01T00:00:00.000Z',
      role: 'admin'
    }
  ];
}

const wu_productStore = wu_createStore('wu_products.json', WU_PRODUCT_SEED);
const wu_categoryStore = wu_createStore('wu_categories.json', WU_CATEGORY_SEED);
const wu_userStore = wu_createStore('wu_users.json', wu_userSeed);

module.exports = {
  wu_createStore,
  wu_productStore,
  wu_categoryStore,
  wu_userStore
};
