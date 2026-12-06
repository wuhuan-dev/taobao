/**
 * ai.js —— 淘宝智能导购客服前端交互
 * 学号：24001011028 姓名：wuhuan
 * 说明：前端只传消息内容，不接触 API Key；所有请求/响应输出到控制台便于取证。
 */
(function () {
    const API = '/api/ai';
    const state = {
        conversationId: null,
        conversations: [],
        sending: false,
        controller: null,
        config: null
    };

    const $ = id => document.getElementById(id);
    const messagesEl = $('wu_messages');
    const convListEl = $('wu_conv_list');
    const inputEl = $('wu_input');
    const sendBtn = $('wu_send');
    const stopBtn = $('wu_stop');

    /* ---------------- 工具函数 ---------------- */
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function renderInline(text) {
        return text
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    }

    // 轻量 Markdown 渲染：代码块、行内代码、加粗、列表、换行
    function renderMarkdown(text) {
        const safe = escapeHtml(text || '');
        const parts = safe.split('```');
        let html = '';
        parts.forEach((part, index) => {
            if (index % 2 === 1) {
                const body = part.replace(/^[a-zA-Z0-9]*\n/, '');
                html += '<pre><code>' + body.replace(/\n$/, '') + '</code></pre>';
                return;
            }
            const lines = part.split('\n');
            let listOpen = false;
            let buffer = '';
            lines.forEach(line => {
                const match = line.match(/^\s*(?:\d+\.|[-*])\s+(.*)$/);
                if (match) {
                    if (!listOpen) {
                        listOpen = true;
                        buffer += '<div class="wu_ai-list">';
                    }
                    buffer += '<div class="wu_ai-list-item">' + renderInline(match[1]) + '</div>';
                } else {
                    if (listOpen) {
                        listOpen = false;
                        buffer += '</div>';
                    }
                    buffer += renderInline(line) + '<br>';
                }
            });
            if (listOpen) buffer += '</div>';
            html += buffer;
        });
        return html;
    }

    function scrollBottom() {
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function appendNotice(text) {
        const div = document.createElement('div');
        div.className = 'wu_ai-notice';
        div.textContent = text;
        messagesEl.appendChild(div);
        scrollBottom();
    }

    function appendMessage(role, text) {
        const wrap = document.createElement('div');
        wrap.className = 'wu_ai-msg ' + (role === 'user' ? 'wu_user' : 'wu_ai');
        wrap.innerHTML =
            '<div class="wu_ai-avatar">' + (role === 'user' ? '我' : '淘') + '</div>' +
            '<div class="wu_ai-bubble"></div>';
        const bubble = wrap.querySelector('.wu_ai-bubble');
        bubble.dataset.raw = text || '';
        bubble.innerHTML = text ? renderMarkdown(text) : '';
        messagesEl.appendChild(wrap);
        scrollBottom();
        return bubble;
    }

    function setSending(flag) {
        state.sending = flag;
        sendBtn.disabled = flag;
        stopBtn.style.display = flag ? 'inline-block' : 'none';
    }

    /* ---------------- 初始化 ---------------- */
    async function loadConfig() {
        try {
            const res = await fetch(API + '/config');
            const json = await res.json();
            console.log('[系统配置]', json);
            if (json.code === 0) {
                state.config = json.data;
                const statusEl = $('wu_status');
                if (json.data.keyConfigured) {
                    statusEl.textContent = '模型：' + json.data.model;
                } else {
                    statusEl.textContent = '未配置 API Key';
                    statusEl.classList.add('wu_err');
                }
            }
        } catch (e) {
            console.error('[系统配置读取失败]', e);
        }
    }

    async function loadConversations() {
        try {
            const res = await fetch(API + '/conversations');
            const json = await res.json();
            console.log('[会话列表]', json);
            if (json.code !== 0) return;
            state.conversations = json.data;
            renderConversationList();
        } catch (e) {
            console.error('[会话列表读取失败]', e);
        }
    }

    function formatTime(iso) {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        const pad = n => (n < 10 ? '0' + n : '' + n);
        return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function renderConversationList() {
        convListEl.innerHTML = '';
        if (!state.conversations.length) {
            convListEl.innerHTML = '<div style="padding:12px;color:#bbb;font-size:12px;text-align:center;">暂无历史会话</div>';
            return;
        }
        state.conversations.forEach(conv => {
            const item = document.createElement('div');
            item.className = 'wu_ai-conv' + (conv.id === state.conversationId ? ' active' : '');
            item.innerHTML =
                '<div class="wu_ai-conv-title">' + escapeHtml(conv.title) + '</div>' +
                '<div class="wu_ai-conv-time">' + formatTime(conv.updatedAt) + ' · ' + conv.messageCount + ' 条</div>' +
                '<div class="wu_ai-conv-ops">' +
                    '<button data-act="rename" title="重命名">改名</button>' +
                    '<button data-act="delete" title="删除">删除</button>' +
                '</div>';

            item.addEventListener('click', e => {
                const act = e.target.getAttribute('data-act');
                if (act === 'rename') return renameConversation(conv);
                if (act === 'delete') return deleteConversation(conv);
                openConversation(conv.id);
            });
            convListEl.appendChild(item);
        });
    }

    /* ---------------- 会话操作 ---------------- */
    function resetChat() {
        state.conversationId = null;
        messagesEl.innerHTML = '';
        appendMessage('assistant', '你好，我是淘宝店铺「小淘优选」的智能导购客服小淘。想找什么商品，或者有订单、物流、售后问题，都可以问我。');
        renderConversationList();
        inputEl.focus();
    }

    async function openConversation(id) {
        if (state.sending) return;
        try {
            const res = await fetch(API + '/conversations/' + id);
            const json = await res.json();
            console.log('[会话详情]', json);
            if (json.code !== 0) {
                alert(json.msg);
                return;
            }
            const conv = json.data;
            state.conversationId = conv.id;
            messagesEl.innerHTML = '';
            if (conv.summary) appendNotice('历史对话摘要：' + conv.summary);
            conv.messages.forEach(m => appendMessage(m.role === 'user' ? 'user' : 'assistant', m.content));
            renderConversationList();
            $('wu_sidebar').classList.remove('open');
            scrollBottom();
        } catch (e) {
            console.error('[会话详情读取失败]', e);
        }
    }

    async function renameConversation(conv) {
        const title = prompt('请输入新的会话名称', conv.title);
        if (title === null) return;
        const trimmed = title.trim();
        if (!trimmed) return;
        const res = await fetch(API + '/conversations/' + conv.id, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: trimmed })
        });
        const json = await res.json();
        console.log('[重命名会话]', json);
        loadConversations();
    }

    async function deleteConversation(conv) {
        if (!confirm('确定删除会话「' + conv.title + '」吗？')) return;
        const res = await fetch(API + '/conversations/' + conv.id, { method: 'DELETE' });
        const json = await res.json();
        console.log('[删除会话]', json);
        if (state.conversationId === conv.id) resetChat();
        loadConversations();
    }

    /* ---------------- 发送消息 ---------------- */
    async function sendMessage(text) {
        const content = (text !== undefined ? text : inputEl.value).trim();
        if (state.sending) return;
        if (!content) {
            alert('请输入消息内容');
            return;
        }

        appendMessage('user', content);
        inputEl.value = '';
        inputEl.style.height = 'auto';
        inputEl.focus();
        setSending(true);

        const bubble = appendMessage('assistant', '');
        bubble.innerHTML = '<span class="wu_ai-loading">小淘正在输入</span>';

        const payload = {
            conversationId: state.conversationId,
            content: content,
            stream: true
        };
        console.log('[发送给后端] POST ' + API + '/chat', payload);

        const controller = new AbortController();
        state.controller = controller;
        let fullText = '';

        try {
            const resp = await fetch(API + '/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            const contentType = resp.headers.get('content-type') || '';
            if (!resp.ok || contentType.includes('application/json')) {
                const json = await resp.json();
                console.log('[后端返回]', json);
                throw new Error(json.msg || ('请求失败 HTTP ' + resp.status));
            }

            const reader = resp.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (!line.startsWith('data:')) continue;
                    const raw = line.slice(5).trim();
                    if (!raw) continue;
                    let evt;
                    try {
                        evt = JSON.parse(raw);
                    } catch (err) {
                        continue;
                    }

                    if (evt.type === 'delta') {
                        fullText += evt.content;
                        bubble.innerHTML = renderMarkdown(fullText) + '<span class="wu_ai-loading"></span>';
                        scrollBottom();
                    } else if (evt.type === 'done') {
                        state.conversationId = evt.conversationId;
                        fullText = evt.reply || fullText;
                        bubble.innerHTML = renderMarkdown(fullText);
                        console.log('[收到模型信息]', evt);
                        if (evt.compressed) {
                            appendNotice('早期对话已压缩为摘要：' + (evt.summary || ''));
                        }
                    } else if (evt.type === 'error') {
                        throw new Error(evt.msg || '大模型调用失败');
                    }
                }
            }

            if (!fullText) {
                bubble.innerHTML = '<span style="color:#999">（模型未返回内容，请检查后端日志）</span>';
            }
        } catch (e) {
            if (e.name === 'AbortError') {
                bubble.innerHTML = renderMarkdown(fullText || '已停止本次回复。');
                console.log('[已中断本次回复]');
            } else {
                console.error('[请求失败]', e);
                bubble.innerHTML = '<span style="color:#d32f2f">出错了：' + escapeHtml(e.message) + '</span>';
                if (/API_KEY|未配置/.test(e.message)) {
                    appendNotice('请在 backend/.env 中填写 LLM_API_KEY 后重启服务。');
                }
            }
        } finally {
            setSending(false);
            state.controller = null;
            loadConversations();
            scrollBottom();
        }
    }

    /* ---------------- 事件绑定 ---------------- */
    sendBtn.addEventListener('click', () => sendMessage());

    stopBtn.addEventListener('click', () => {
        if (state.controller) state.controller.abort();
    });

    inputEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    inputEl.addEventListener('input', () => {
        inputEl.style.height = 'auto';
        inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
    });

    $('wu_new').addEventListener('click', resetChat);
    $('wu_menu').addEventListener('click', () => $('wu_sidebar').classList.toggle('open'));

    document.querySelectorAll('.wu_ai-chip').forEach(chip => {
        chip.addEventListener('click', () => sendMessage(chip.textContent));
    });

    /* ---------------- 启动 ---------------- */
    (async function init() {
        console.log('淘宝智能导购客服已加载，学号：24001011028');
        await loadConfig();
        await loadConversations();
        resetChat();
    })();
})();
