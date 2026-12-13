/**
 * ai.js —— 淘宝智能导购客服前端交互
 * 学号：24001011028 姓名：wuhuan
 * 说明：前端只传消息内容，不接触 API Key；所有请求/响应输出到控制台便于取证。
 */
(function () {
    const wu_apiBase = (window.WU_API_BASE || '') + '/api/ai';
    const wu_state = {
        conversationId: null,
        conversations: [],
        sending: false,
        controller: null,
        config: null
    };

    const wu_getEl = id => document.getElementById(id);
    const wu_messagesEl = wu_getEl('wu_messages');
    const wu_convListEl = wu_getEl('wu_conv_list');
    const wu_inputEl = wu_getEl('wu_input');
    const wu_sendBtn = wu_getEl('wu_send');
    const wu_stopBtn = wu_getEl('wu_stop');

    /* ---------------- 工具函数 ---------------- */
    function wu_escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function wu_renderInline(text) {
        return text
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    }

    // 轻量 Markdown 渲染：代码块、行内代码、加粗、列表、换行
    function wu_renderMarkdown(text) {
        const safe = wu_escapeHtml(text || '');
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
                    buffer += '<div class="wu_ai-list-item">' + wu_renderInline(match[1]) + '</div>';
                } else {
                    if (listOpen) {
                        listOpen = false;
                        buffer += '</div>';
                    }
                    buffer += wu_renderInline(line) + '<br>';
                }
            });
            if (listOpen) buffer += '</div>';
            html += buffer;
        });
        return html;
    }

    function wu_scrollBottom() {
        wu_messagesEl.scrollTop = wu_messagesEl.scrollHeight;
    }

    function wu_appendNotice(text) {
        const div = document.createElement('div');
        div.className = 'wu_ai-notice';
        div.textContent = text;
        wu_messagesEl.appendChild(div);
        wu_scrollBottom();
    }

    function wu_appendMessage(role, text) {
        const wrap = document.createElement('div');
        wrap.className = 'wu_ai-msg ' + (role === 'user' ? 'wu_user' : 'wu_ai');
        wrap.innerHTML =
            '<div class="wu_ai-avatar">' + (role === 'user' ? '我' : '淘') + '</div>' +
            '<div class="wu_ai-bubble"></div>';
        const bubble = wrap.querySelector('.wu_ai-bubble');
        bubble.dataset.raw = text || '';
        bubble.innerHTML = text ? wu_renderMarkdown(text) : '';
        wu_messagesEl.appendChild(wrap);
        wu_scrollBottom();
        return bubble;
    }

    function wu_setSending(flag) {
        wu_state.sending = flag;
        wu_sendBtn.disabled = flag;
        wu_stopBtn.style.display = flag ? 'inline-block' : 'none';
    }

    /* ---------------- 初始化 ---------------- */
    async function wu_loadConfig() {
        try {
            const res = await fetch(wu_apiBase + '/config');
            const json = await res.json();
            console.log('[系统配置]', json);
            if (json.code === 0) {
                wu_state.config = json.data;
                const statusEl = wu_getEl('wu_status');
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

    async function wu_loadConversations() {
        try {
            const res = await fetch(wu_apiBase + '/conversations');
            const json = await res.json();
            console.log('[会话列表]', json);
            if (json.code !== 0) return;
            wu_state.conversations = json.data;
            wu_renderConversationList();
        } catch (e) {
            console.error('[会话列表读取失败]', e);
        }
    }

    function wu_formatTime(iso) {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        const pad = n => (n < 10 ? '0' + n : '' + n);
        return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function wu_renderConversationList() {
        wu_convListEl.innerHTML = '';
        if (!wu_state.conversations.length) {
            wu_convListEl.innerHTML = '<div style="padding:12px;color:#bbb;font-size:12px;text-align:center;">暂无历史会话</div>';
            return;
        }
        wu_state.conversations.forEach(conv => {
            const item = document.createElement('div');
            item.className = 'wu_ai-conv' + (conv.id === wu_state.conversationId ? ' wu_active' : '');
            item.innerHTML =
                '<div class="wu_ai-conv-title">' + wu_escapeHtml(conv.title) + '</div>' +
                '<div class="wu_ai-conv-time">' + wu_formatTime(conv.updatedAt) + ' · ' + conv.messageCount + ' 条</div>' +
                '<div class="wu_ai-conv-ops">' +
                    '<button data-act="rename" title="重命名">改名</button>' +
                    '<button data-act="delete" title="删除">删除</button>' +
                '</div>';

            item.addEventListener('click', e => {
                const act = e.target.getAttribute('data-act');
                if (act === 'rename') return wu_renameConversation(conv);
                if (act === 'delete') return wu_deleteConversation(conv);
                wu_openConversation(conv.id);
            });
            wu_convListEl.appendChild(item);
        });
    }

    /* ---------------- 会话操作 ---------------- */
    function wu_resetChat() {
        wu_state.conversationId = null;
        wu_messagesEl.innerHTML = '';
        wu_appendMessage('assistant', '你好，我是淘宝店铺「小淘优选」的智能导购客服小淘。想找什么商品，或者有订单、物流、售后问题，都可以问我。');
        wu_renderConversationList();
        wu_inputEl.focus();
    }

    async function wu_openConversation(id) {
        if (wu_state.sending) return;
        try {
            const res = await fetch(wu_apiBase + '/conversations/' + id);
            const json = await res.json();
            console.log('[会话详情]', json);
            if (json.code !== 0) {
                alert(json.msg);
                return;
            }
            const conv = json.data;
            wu_state.conversationId = conv.id;
            wu_messagesEl.innerHTML = '';
            if (conv.summary) wu_appendNotice('历史对话摘要：' + conv.summary);
            conv.messages.forEach(m => wu_appendMessage(m.role === 'user' ? 'user' : 'assistant', m.content));
            wu_renderConversationList();
            wu_getEl('wu_sidebar').classList.remove('wu_open');
            wu_scrollBottom();
        } catch (e) {
            console.error('[会话详情读取失败]', e);
        }
    }

    async function wu_renameConversation(conv) {
        const title = prompt('请输入新的会话名称', conv.title);
        if (title === null) return;
        const trimmed = title.trim();
        if (!trimmed) return;
        const res = await fetch(wu_apiBase + '/conversations/' + conv.id, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: trimmed })
        });
        const json = await res.json();
        console.log('[重命名会话]', json);
        wu_loadConversations();
    }

    async function wu_deleteConversation(conv) {
        if (!confirm('确定删除会话「' + conv.title + '」吗？')) return;
        const res = await fetch(wu_apiBase + '/conversations/' + conv.id, { method: 'DELETE' });
        const json = await res.json();
        console.log('[删除会话]', json);
        if (wu_state.conversationId === conv.id) wu_resetChat();
        wu_loadConversations();
    }

    /* ---------------- 发送消息 ---------------- */
    async function wu_sendMessage(text) {
        const content = (text !== undefined ? text : wu_inputEl.value).trim();
        if (wu_state.sending) return;
        if (!content) {
            alert('请输入消息内容');
            return;
        }

        wu_appendMessage('user', content);
        wu_inputEl.value = '';
        wu_inputEl.style.height = 'auto';
        wu_inputEl.focus();
        wu_setSending(true);

        const bubble = wu_appendMessage('assistant', '');
        bubble.innerHTML = '<span class="wu_ai-loading">小淘正在输入</span>';

        const payload = {
            conversationId: wu_state.conversationId,
            content: content,
            stream: true
        };
        console.log('[发送给后端] POST ' + wu_apiBase + '/chat', payload);

        const controller = new AbortController();
        wu_state.controller = controller;
        let fullText = '';

        try {
            const resp = await fetch(wu_apiBase + '/chat', {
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
                        bubble.innerHTML = wu_renderMarkdown(fullText) + '<span class="wu_ai-loading"></span>';
                        wu_scrollBottom();
                    } else if (evt.type === 'done') {
                        wu_state.conversationId = evt.conversationId;
                        fullText = evt.reply || fullText;
                        bubble.innerHTML = wu_renderMarkdown(fullText);
                        console.log('[收到模型信息]', evt);
                        if (evt.compressed) {
                            wu_appendNotice('早期对话已压缩为摘要：' + (evt.summary || ''));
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
                bubble.innerHTML = wu_renderMarkdown(fullText || '已停止本次回复。');
                console.log('[已中断本次回复]');
            } else {
                console.error('[请求失败]', e);
                bubble.innerHTML = '<span style="color:#d32f2f">出错了：' + wu_escapeHtml(e.message) + '</span>';
                if (/API_KEY|未配置/.test(e.message)) {
                    wu_appendNotice('请在 backend/.env 中填写 LLM_API_KEY 后重启服务。');
                }
            }
        } finally {
            wu_setSending(false);
            wu_state.controller = null;
            wu_loadConversations();
            wu_scrollBottom();
        }
    }

    /* ---------------- 事件绑定 ---------------- */
    wu_sendBtn.addEventListener('click', () => wu_sendMessage());

    wu_stopBtn.addEventListener('click', () => {
        if (wu_state.controller) wu_state.controller.abort();
    });

    wu_inputEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            wu_sendMessage();
        }
    });

    wu_inputEl.addEventListener('input', () => {
        wu_inputEl.style.height = 'auto';
        wu_inputEl.style.height = Math.min(wu_inputEl.scrollHeight, 120) + 'px';
    });

    wu_getEl('wu_new').addEventListener('click', wu_resetChat);
    wu_getEl('wu_menu').addEventListener('click', () => wu_getEl('wu_sidebar').classList.toggle('wu_open'));

    document.querySelectorAll('.wu_ai-chip').forEach(chip => {
        chip.addEventListener('click', () => wu_sendMessage(chip.textContent));
    });

    /* ---------------- 启动 ---------------- */
    (async function wu_init() {
        console.log('淘宝智能导购客服已加载，学号：24001011028');
        await wu_loadConfig();
        await wu_loadConversations();
        wu_resetChat();
    })();
})();
