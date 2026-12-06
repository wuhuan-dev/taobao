/**
 * wu_auth_ui.js —— 前台页面统一登录态入口
 * 学号：24001011028 姓名：wuhuan 时间：2026-12-06
 * 读取 login.html 登录成功后写入的 wu_token / wu_username，
 * 通过 data-wu-auth 属性自动绑定页面上的登录入口、用户名显示与结算拦截。
 */
(function () {
    function wu_logged() {
        return !!(localStorage.getItem('wu_token') && localStorage.getItem('wu_username'));
    }
    function wu_name() {
        return localStorage.getItem('wu_username') || '';
    }
    function wu_logout() {
        localStorage.removeItem('wu_token');
        localStorage.removeItem('wu_username');
        location.reload();
    }

    function wu_bind() {
        var logged = wu_logged();
        var name = wu_name();

        document.querySelectorAll('[data-wu-auth]').forEach(function (el) {
            var kind = el.getAttribute('data-wu-auth');

            if (kind === 'entry') {
                // 头像 / 昵称：未登录跳登录页，已登录跳个人中心
                el.setAttribute('href', logged ? 'profile.html' : 'login.html');
                el.setAttribute('title', logged ? name : '点击登录');
            } else if (kind === 'name') {
                // 未登录保留原图昵称，已登录显示真实用户名
                if (logged) el.textContent = name;
            } else if (kind === 'toggle') {
                // 登录 / 退出 切换按钮
                if (logged) {
                    el.textContent = '退出登录';
                    el.setAttribute('href', 'javascript:void(0)');
                    el.onclick = function (e) { e.preventDefault(); wu_logout(); };
                } else {
                    el.textContent = el.getAttribute('data-guest') || '登录 / 注册';
                    el.setAttribute('href', 'login.html');
                }
            } else if (kind === 'logout') {
                // 独立退出按钮：未登录隐藏，避免空操作
                el.style.display = logged ? '' : 'none';
                el.onclick = wu_logout;
            } else if (kind === 'account') {
                // 设置页“账号与安全”：未登录跳登录页，已登录跳个人中心
                el.setAttribute('href', logged ? 'profile.html' : 'login.html');
            } else if (kind === 'guest-only') {
                el.style.display = logged ? 'none' : '';
            } else if (kind === 'user-only') {
                el.style.display = logged ? '' : 'none';
            } else if (kind === 'checkout') {
                // 结算拦截：未登录先跳登录页，已登录保留页面原有 onclick
                if (!logged) {
                    el.onclick = function () { location.href = 'login.html'; };
                }
            }
        });
    }

    window.wu_auth = { logged: wu_logged, name: wu_name, logout: wu_logout, bind: wu_bind };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', wu_bind);
    } else {
        wu_bind();
    }
})();
