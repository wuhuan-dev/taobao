/**
 * services/wu_db.js —— 数据层（路径 A：Node 内置 SQLite 真实数据库）
 * 学号：24001011028 姓名：wuhuan 时间：2026-12-06
 * 商品 / 分类 / 用户三个实体使用 SQLite 表（wu_product / wu_category / wu_user）持久化。
 * 首次运行自动从 backend/data/*.json 迁移历史数据；若运行环境不支持 node:sqlite，
 * 自动降级为 JSON 文件存储，保证接口和数据一致性。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { wu_hashPassword } = require('./wu_auth');

// 只读种子目录（随代码发布，不写入）
const BACKEND_DATA_DIR = path.join(__dirname, '..', 'data');
const SEED_FILE = path.join(BACKEND_DATA_DIR, 'wu_product_seed.json');

// 可写数据目录：优先 WU_DATA_DIR，其次 backend/data，最后系统临时目录（云平台只读时使用）
function wu_resolveDataDir() {
  const candidates = [process.env.WU_DATA_DIR, BACKEND_DATA_DIR, path.join(os.tmpdir(), 'wu_data')].filter(Boolean);
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch (e) { /* 尝试下一个候选目录 */ }
  }
  return path.join(os.tmpdir(), 'wu_data');
}

const DATA_DIR = wu_resolveDataDir();
const DB_FILE = path.join(DATA_DIR, 'taobao_ai.sqlite');

let DatabaseSync = null;
try {
  DatabaseSync = require('node:sqlite').DatabaseSync;
} catch (e) {
  DatabaseSync = null;
}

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

// ================= JSON 降级存储（原实现保留） =================
function wu_createJsonStore(filename, seedData) {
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
  function list() { return cache.slice().sort(wu_compareById).map(item => Object.assign({}, item)); }
  function get(id) { return cache.find(item => String(item.id) === String(id)) || null; }
  function create(record) {
    const maxId = cache.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    const item = Object.assign({}, record, {
      id: maxId + 1,
      createdAt: record && record.createdAt ? record.createdAt : nowIso()
    });
    cache.push(item); save();
    return Object.assign({}, item);
  }
  function update(id, patch) {
    const item = get(id);
    if (!item) return null;
    const safePatch = Object.assign({}, patch || {});
    delete safePatch.id;
    Object.assign(item, safePatch); save();
    return Object.assign({}, item);
  }
  function remove(id) {
    const index = cache.findIndex(item => String(item.id) === String(id));
    if (index === -1) return false;
    cache.splice(index, 1); save();
    return true;
  }
  function searchPage(options) { return wu_doSearchPage(list, options); }
  return { list, get, create, update, remove, searchPage, _kind: 'json' };
}

// ================= SQLite 存储 =================
function wu_createSqliteStore(db, table, jsonFile, seedData, options) {
  const columns = wu_tableColumns(table);
  const migrateJson = !(options && options.migrateJson === false);

  // 建表（字段与 schema.sql 对应，统一 wu_ 前缀）
  db.exec('CREATE TABLE IF NOT EXISTS ' + table + ' (id INTEGER PRIMARY KEY, data TEXT NOT NULL, createdAt TEXT)');

  function seedRows() {
    const seed = typeof seedData === 'function' ? seedData() : seedData;
    return JSON.parse(JSON.stringify(seed || []));
  }

  // 首次迁移：表为空时，优先从 JSON 文件读入，否则用 seed
  if (db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n === 0) {
    let rows = [];
    if (migrateJson && jsonFile && fs.existsSync(path.join(DATA_DIR, jsonFile))) {
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, jsonFile), 'utf8'));
        if (Array.isArray(parsed)) rows = parsed;
      } catch (e) { rows = []; }
    }
    if (!rows.length) rows = seedRows();
    const insert = db.prepare('INSERT INTO ' + table + ' (id, data, createdAt) VALUES (?, ?, ?)');
    rows.forEach(row => insert.run(Number(row.id) || 0, JSON.stringify(row), row.createdAt || nowIso()));
    console.log(`[wu_db] SQLite 表 ${table} 初始化 ${rows.length} 条记录`);
  }

  function rows() {
    return db.prepare('SELECT data FROM ' + table).all()
      .map(r => JSON.parse(r.data))
      .sort(wu_compareById);
  }
  function list() { return rows().map(item => Object.assign({}, item)); }
  function get(id) {
    const found = rows().find(item => String(item.id) === String(id));
    return found ? Object.assign({}, found) : null;
  }
  function create(record) {
    const maxId = rows().reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    const item = Object.assign({}, record, {
      id: maxId + 1,
      createdAt: record && record.createdAt ? record.createdAt : nowIso()
    });
    db.prepare('INSERT INTO ' + table + ' (id, data, createdAt) VALUES (?, ?, ?)')
      .run(item.id, JSON.stringify(item), item.createdAt);
    return Object.assign({}, item);
  }
  function update(id, patch) {
    const item = get(id);
    if (!item) return null;
    const safePatch = Object.assign({}, patch || {});
    delete safePatch.id;
    Object.assign(item, safePatch);
    db.prepare('UPDATE ' + table + ' SET data = ? WHERE id = ?').run(JSON.stringify(item), Number(id));
    return Object.assign({}, item);
  }
  function remove(id) {
    const info = db.prepare('DELETE FROM ' + table + ' WHERE id = ?').run(Number(id));
    return info.changes > 0;
  }
  function searchPage(options) { return wu_doSearchPage(list, options); }
  return { list, get, create, update, remove, searchPage, _kind: 'sqlite' };
}

// 供建表文档核对的字段名（保留占位，实际以 JSON data 列统一存储）
function wu_tableColumns(table) {
  const map = {
    wu_product: ['id', 'name', 'price', 'img', 'category', 'stock', 'desc', 'createdAt'],
    wu_category: ['id', 'name', 'code', 'sort'],
    wu_user: ['id', 'username', 'passwordHash', 'salt', 'role', 'createdAt']
  };
  return map[table] || [];
}

// 通用分页 + 关键词模糊搜索（不区分大小写）
function wu_doSearchPage(listFn, options) {
  const opts = options || {};
  const keyword = String(opts.kw || '').trim().toLowerCase();
  const fields = Array.isArray(opts.fields) ? opts.fields : [];
  const page = Math.max(1, parseInt(opts.page, 10) || 1);
  const size = Math.max(1, parseInt(opts.size, 10) || 10);

  let rows = listFn();
  if (keyword) {
    rows = rows.filter(item => fields.some(field => {
      const value = item[field] === undefined || item[field] === null ? '' : String(item[field]);
      return value.toLowerCase().indexOf(keyword) !== -1;
    }));
  }
  const total = rows.length;
  return { list: rows.slice((page - 1) * size, page * size), total, page, size };
}

// ================= 初始数据 =================
// 基础种子：4 条跨品类商品（数码 / 家居 / 美妆等）
const WU_PRODUCT_SEED_BASE = [
  { id: 1, name: '2024新款时尚连衣裙女装夏季', price: 99.00, img: 'images/goods1.png', category: '女装', stock: 120, desc: '修身显瘦，通勤约会皆宜，面料舒适透气。' },
  { id: 2, name: '无线蓝牙耳机入耳式降噪', price: 199.00, img: 'images/goods2.png', category: '数码', stock: 80, desc: '主动降噪，续航24小时，佩戴舒适。' },
  { id: 3, name: '北欧简约实木书桌电脑桌', price: 399.00, img: 'images/goods3.png', category: '家居', stock: 35, desc: '实木材质，稳固耐用，简约北欧风。' },
  { id: 4, name: '保湿补水面膜男女通用10片装', price: 59.90, img: 'images/goods4.png', category: '美妆', stock: 200, desc: '深层补水，温和不刺激，10片装。' }
];

// 扩展种子：女装 / 男装列表与详情商品（含标签、销量、店铺等展示字段），存于 data/wu_product_seed.json
const WU_PRODUCT_SEED_EXTRA = (() => {
  try {
    if (!fs.existsSync(SEED_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('[wu_db] 商品扩展种子读取失败：' + e.message);
    return [];
  }
})();

// 商品初始数据：默认空库（答辩要求"后端初始为空，数据是真实查询结果"）
// 需要演示数据时，启动前设置 WU_SEED_PRODUCTS=1 即可自动播种
const WU_SEED_PRODUCTS = process.env.WU_SEED_PRODUCTS === '1';

const WU_PRODUCT_SEED = WU_SEED_PRODUCTS ? WU_PRODUCT_SEED_BASE.concat(WU_PRODUCT_SEED_EXTRA) : [];

const WU_CATEGORY_SEED = [
  { id: 1, name: '女装', code: 'women' },
  { id: 2, name: '数码', code: 'digital' },
  { id: 3, name: '家居', code: 'home' },
  { id: 4, name: '美妆', code: 'beauty' }
];

function wu_userSeed() {
  const { salt, hash } = wu_hashPassword('123456');
  return [{
    id: 1, username: 'admin', passwordHash: hash, salt: salt,
    createdAt: '2026-11-01T00:00:00.000Z', role: 'admin'
  }];
}

// ================= 选择存储后端 =================
let wu_productStore, wu_categoryStore, wu_userStore, wu_db = null;

try {
  if (!DatabaseSync) throw new Error('node:sqlite 不可用');
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  wu_db = new DatabaseSync(DB_FILE);
  wu_productStore = wu_createSqliteStore(wu_db, 'wu_product', 'wu_products.json', WU_PRODUCT_SEED, { migrateJson: false });
  wu_categoryStore = wu_createSqliteStore(wu_db, 'wu_category', 'wu_categories.json', WU_CATEGORY_SEED);
  wu_userStore = wu_createSqliteStore(wu_db, 'wu_user', 'wu_users.json', wu_userSeed);
  console.log('[wu_db] 数据层：SQLite 真实数据库 ' + DB_FILE);
} catch (e) {
  console.warn('[wu_db] SQLite 初始化失败，降级为 JSON：' + e.message);
  wu_productStore = wu_createJsonStore('wu_products.json', WU_PRODUCT_SEED);
  wu_categoryStore = wu_createJsonStore('wu_categories.json', WU_CATEGORY_SEED);
  wu_userStore = wu_createJsonStore('wu_users.json', wu_userSeed);
}

module.exports = {
  wu_createStore: wu_createJsonStore,
  wu_productStore,
  wu_categoryStore,
  wu_userStore,
  wu_db,
  wu_dbKind: wu_db ? 'sqlite' : 'json'
};
