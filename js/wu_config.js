/**
 * wu_config.js —— 前端接口地址配置
 * 学号：24001011028 姓名：wuhuan 时间：2026-12-13
 * 本地开发默认同源（http://localhost:8028），线上（GitHub Pages）自动切换到云端后端地址。
 */
(function () {
    // 云端后端地址（已部署）：GitHub Pages 等非本地环境自动使用该地址取数
    var WU_CLOUD_API_BASE = 'https://37pj3al4sgkwhk21cvh.traesite.cn';

    var isLocal = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/i.test(location.hostname);
    window.WU_API_BASE = (!isLocal && WU_CLOUD_API_BASE) ? WU_CLOUD_API_BASE.replace(/\/$/, '') : '';

    // 统一拼接接口地址：同源时原样返回，跨域时补上云端前缀
    window.wuApi = function (path) {
        return window.WU_API_BASE + path;
    };
})();
