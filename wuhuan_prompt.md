# AI 开发提示词记录（wuhuan_prompt.md）

> 记录格式：时间 | 提示词全文 | 大模型名称
> 说明：本记录用于还原 AI 辅助开发（Vibe Coding）过程，便于复现与考核。

| 时间 | 提示词全文 | 大模型名称 |
| --- | --- | --- |
| 2026-11-26 09:10 | 我的项目是原生 HTML/CSS/JS 的淘宝仿制页面，现在要在课程要求下做一个 LLM 应用。请帮我设计基于 Express + 硅基流动的中间层架构，要求 API Key 不出现在前端，并给出目录结构。 | DeepSeek-V4-Flash |
| 2026-11-26 09:25 | 为淘宝店铺设计一个智能导购客服的 system prompt，包含角色、任务、约束、输出格式四部分，回答控制在 200 字以内，并给出店铺商品与优惠信息。 | DeepSeek-V4-Flash |
| 2026-11-26 09:40 | 用 Node.js 原生 fetch 写一个 chat/completions 调用封装，要求支持流式 SSE 解析、60 秒超时、错误码映射（5001/5002/5041），并在终端打印提示词与模型返回。 | DeepSeek-V4-Flash |
| 2026-11-26 10:05 | 实现多轮对话的 Token 预算控制：中文按 1 字 1 token 估算，超过 3000 token 时把最早的消息调用模型压缩为摘要，摘要失败要降级为裁剪说明，不能影响主流程。 | DeepSeek-V4-Flash |
| 2026-11-26 10:25 | 写一个原生 JS 聊天页，要求消息气泡区分用户与客服、支持 Enter 发送与 Shift+Enter 换行、流式逐字渲染、发送中可中断、会话列表支持改名删除、所有请求响应 console.log 输出。 | DeepSeek-V4-Flash |
| 2026-11-26 10:50 | 按实验指导书模板写项目报告，包含项目需求与实现、功能概述、AI 工具、模型版本、测试截图占位与项目总结，总结中要对比不同提示词的输出差异。 | DeepSeek-V4-Flash |
| 2026-11-26 11:10 | 帮我检查后端路由的参数校验、错误处理与统一响应格式是否完整，列出遗漏项并给出修复代码。 | DeepSeek-V4-Flash |
| 2026-12-03 13:48 | AI导购这个页面放在消息页面里面，替换这个图片里面的AI助手，然后消息页面的内容我需要和这个图片一样 | DeepSeek-V4-Flash |
| 2026-12-03 13:52 | 其他几个页面的AI导购可以删除 | DeepSeek-V4-Flash |
| 2026-12-03 14:40 | 根据三级项目指导书补齐缺失功能：新增 register.html 注册页与 /api/user 登录注册接口，密码用 scrypt 加盐哈希，签发 HMAC token 并加鉴权中间件拦截未登录请求；同时实现 /api/products 列表、详情、搜索接口，详情页支持 URL 传参 ?id=。 | DeepSeek-V4-Flash |
| 2026-12-03 15:10 | 实现后台管理：/api/admin 下商品、分类、用户三个实体的增删改查接口（含搜索、分页、token 鉴权，用户列表不返回密码哈希），新增 /api/admin/stat/overview 统计接口，用原生 Canvas 在 admin.html 渲染各分类商品数量柱状图，并把 admin.html 重写为带 4 个 Tab 的真实后台。 | DeepSeek-V4-Flash |
| 2026-12-07 00:04 | @C:\Users\wuhuan\Desktop\24001011028-wuhuan-高级网页设计I三级项目报告.docx 根据这个报告的一、项目需求和实现内容，检查我这个项目有没有实现这些功能。@C:/Users/wuhuan/Desktop/高级网页设计I 三级项目实验指导书.docx 然后还有这个指导书里面的内容，黄色部分是重点，帮我检查这个项目和三级项目报告哪里有问题，帮我查缺补漏。还有我没有让你提交gitee的时候不要提交。 | Tencent Hunyuan Hy |
| 2026-12-07 09:30 | 完成三级项目报告封面的"项目信息表"（项目名称、选题来源、所选端、后端路径、AI 工具、大模型、发布地址、页面数量、JS 效果、动画、接口数量、后台实体、扩展技术、开发起止时间），按指导书要求填写。 | DeepSeek-V4.1-Flash |
| 2026-12-07 09:45 | 报告我只要你填内容，不要改报告里面的字体和原来的信息——以原始模板为基准重排，只填空白处，不覆盖模板原有字体、样式和已填信息，信息表放在"一、项目需求和实现"标题正下方。 | DeepSeek-V4.1-Flash |
| 2026-12-07 09:55 | 报告不要 pdf，就用 word 报告——删除生成的 PDF，只保留 Word 版 docx，以后不再生成 PDF。 | DeepSeek-V4.1-Flash |
| 2026-12-07 10:02 | 我没让你推送到 gitee，你就不要提交推送——未经明确要求不得执行 git commit / git push。 | DeepSeek-V4.1-Flash |
| 2026-12-07 00:19 | 把你刚刚改动的地方提交到gitee上，不用提交报告。 | Tencent Hunyuan Hy |
| 2026-12-07 10:05 | 前面的报告提交也移除——把已推送的报告相关提交从 Gitee 远程历史中删除，回退到代码提交 67af27e，并保留本地报告文件和前端未提交改动，建本地备份分支兜底。 | DeepSeek-V4.1-Flash |
| 2026-12-07 10:10 | 这个项目的轮播图在哪里显示——核查首页与全站代码，确认是否有自动播放的轮播图，并核对报告中"轮播图"效果描述与实际代码是否一致。 | DeepSeek-V4.1-Flash |
| 2026-12-07 10:20 | 帮我启动服务器——在 backend 目录用 npm start 启动 Express（端口 8028），弹独立 PowerShell 窗口显示实时日志，并验证首页、AI 导购、后台三个页面可访问。 | DeepSeek-V4.1-Flash |
| 2026-12-07 10:35 | 消息和购物车页面为什么没有对齐，旁边的学号姓名不要有——定位为 body flex 布局下 footer 与手机容器同级导致横向排列，删除 about/cart/register/admin 四页的页脚元素，恢复 414px 居中与底部导航对齐。 | DeepSeek-V4.1-Flash |
| 2026-12-07 10:40 | 这个页面怎么打开；我想看这个项目的全部页面，地址是哪个——说明双击 html 走 file:// 会跨域导致"数据加载失败"，必须用 http://localhost:8028 访问，并列出全部 11 个页面地址与详情页 id 参数。 | DeepSeek-V4.1-Flash |
| 2026-12-07 10:50 | 这个项目的男装女装列表页面呢，没有的话这个页面放在视频页面的左上角的三杠里面——新增 list.html 女装/男装列表页（调 /api/products/list?category=，卡片点击带 id 进详情），逛逛视频页左上角三横线改为可点击按钮并滑出"商品分类"抽屉。 | DeepSeek-V4.1-Flash |
| 2026-12-07 11:10 | 女装不是四张图片吗——数据库原本只有 1 件女装导致列表只显示一条，向 wu_product 补录 3 件女装商品（women2~4.png），使女装列表 4 条全部走真实接口。 | DeepSeek-V4.1-Flash |
| 2026-12-07 11:20 | 一共是5张女装——再补录第 5 件女装商品（women1.png 地素针织衫 ¥723），接口 total=5，页面截图确认 5 张卡片。 | DeepSeek-V4.1-Flash |
| 2026-12-07 11:40 | 数据库记录/数据文件我在哪里看；帮我查看 wu_product 表的真实数据——定位 backend/data/taobao_ai.sqlite（wu_product/wu_category/wu_user 三表），导出 8 条商品记录为表格，并说明 DB Browser、后台管理页、命令行三种查看方式。 | DeepSeek-V4.1-Flash |
| 2026-12-07 13:00 | 仪表盘可以换一个形式吗，不是仪表盘吗——在 admin.html 仪表盘页新增"库存健康度"半圆指针仪表盘（原生 Canvas，按库存≥50 的商品占比实时计算），保留分类柱状图与近 7 天对话趋势图。 | DeepSeek-V4.1-Flash |
| 2026-12-07 13:30 | 接口测试我用 postman——生成 backend/wuhuan_postman_collection.json 集合文件，预置 baseUrl 与管理员 token 变量，覆盖商品、用户、后台、AI 四组接口。 | DeepSeek-V4.1-Flash |
| 2026-12-07 13:45 | 要5个接口；这个截图的接口都要——按截图把集合定为 8 个请求（验证码、登录、商品列表/详情/搜索、后台商品列表带与不带 token、后台统计），并用脚本逐个实测：登录 200、列表 total=8、详情连衣裙 ¥99、搜索耳机 1 条、无 token 401、带 token 200。 | DeepSeek-V4.1-Flash |
| 2026-12-07 14:00 | 给我每个接口的完整步骤——输出 Postman 逐接口操作步骤（方法、URL、Headers、Body、预期响应），并把集合改造为接口 1 自动从 SVG 提取验证码写入变量、接口 2 登录后自动保存 token，解决手动填验证码报 4002 的问题。 | DeepSeek-V4.1-Flash |
| 2026-12-07 14:30 | 这个页面的学号姓名不要（AI 导购页）——删除 ai.html 中与 .wu_ai-app 同级的 footer，修复页面被挤到左侧、学号姓名显示在右上角的问题。 | DeepSeek-V4.1-Flash |
| 2026-12-07 15:00 | 报告里面的 AI 工具使用截图，我在哪里看——说明 2.2.7 两张图为 report_assets/terminal-prompt.png（后端打印的发送给大模型的提示词）与 console-chat.png（浏览器 Console 请求响应日志），并给出重新截取方法；同时指出系统提示词中商品清单与数据库不同步的问题。 | DeepSeek-V4.1-Flash |
| 2026-12-07 16:00 | 帮我把这个项目提交到 git 上——按用户明确要求执行提交与推送：新增 list.html、Postman 集合、仪表盘图表，修复各页页脚错位，提交号 91ed54c 推送到 Gitee main。 | DeepSeek-V4.1-Flash |
| 2026-12-07 16:40 | 报告里面的 2.1 页面截图与说明，实现截图要有实现说明，帮我补充——在 2.1.1~2.1.5 每张实现图下方插入"实现说明"段落，内容对照实际代码，字符格式复制模板原有说明段，不改字体与已有信息，28 张图保持完整并另存回桌面 .doc。 | DeepSeek-V4.1-Flash |
| 2026-12-10 16:48 | 在当前项目根目录的 AGENTS.md，修改以下规则：项目结构与技术栈（前端 frontend 原生三件套、css/js/fonts/images 子目录；后端 Node.js + Express、RESTful+MVC、/api/ 前缀、端口固定 8028；express.static 托管；cors 开放跨域；npm 镜像与安装；MySQL 凭据只写 backend/.env 并加入 .gitignore；每表至少 8 条测试数据）、命名与注释（wu_ 前缀；文件头注释块）、记录文件（wuhuan_prompt.md、backend/wu_interface.md、backend/wu_database.md 追加写入；统一 JSON 响应）、前端约定（日志输出到控制台；新页面在 index.html 加入口，detail 页除外）。 | DeepSeek-V4.1-Flash |
| 2026-12-10 16:57 | 在当前项目根目录创建 AGENTS.md，写入规则：项目结构与技术栈（frontend 原生 HTML/CSS/JS、禁止第三方库与 CDN、建 css/js/fonts/images 子目录；backend Node.js + Express、RESTful+MVC、/api/ 前缀、端口固定 8028；express.static 托管；cors 开放跨域；npm 国内镜像与安装；MySQL 凭据只写 backend/.env 并加入 .gitignore；每表至少 8 条测试数据）。 | DeepSeek-V4.1-Flash |
| 2026-12-10 17:04 | 这个项目的根目录你都帮我整理好了吗——盘点根目录后按 AGENTS.md 完整重构 frontend：新建 css/js/fonts/images 子目录，迁移 style.css/ai.css 到 css、main.js/ai.js/wu_auth_ui.js 到 js、img 重命名为 images、删除与 images 重复的 icon_znzmsy6nnk9；同步修改 11 个 HTML、data.json、backend 种子数据/admin 默认值/SQL 导出/SQLite 现有 8 条商品记录及 README 的路径引用；.gitignore 增加 .idea/；关闭后端状态下验证 8028 页面与静态资源 200、接口 502。 | DeepSeek-V4.1-Flash |
| 2026-12-10 17:13 | 开启服务器——确认 8028 静态代理在运行后，以 PORT=8029、PUBLIC_URL=http://localhost:8028 启动后端接口服务，验证 /api/health 返回 code=0、女装列表 total=5、首页/AI/列表/后台页面均 200。 | DeepSeek-V4.1-Flash |
| 2026-12-10 17:16 | 为什么这个左上角是 8029，我要 8028——把后端窗口标题由 backend-8029 改为 backend-8028，重启后端窗口并验证 8028 接口正常。 | DeepSeek-V4.1-Flash |
| 2026-12-13 16:43 | 为什么我打开还是没有内容，我要的是正常看到内容啊——浏览器报 ERR_CONNECTION_REFUSED，定位为电脑重启后 8028 静态服务与 8029 后端进程均已退出；重新启动两个服务并验证首页 200、女装接口 total=5、CSS/JS/图片与 AI 页均正常。 | DeepSeek-V4.1-Flash |
| 2026-12-13 16:49 | 我现在要的是停止后端服务，一点开地址就要看到页面，要正常看到，别人点击我的地址链接也可以看到——停止 8029 后端，确认 8028 页面仍可访问；将 frontend 静态页面部署为公网站点 https://37ph2il3pwoxmpm3aig.traesite.cn（所有人可见），验证首页、CSS、图片、列表页均 200。 | DeepSeek-V4.1-Flash |
| 2026-12-13 19:39 | 帮我检查这个报告有没有哪里需要修改的——提取报告全文，对照当前代码核对：提示词记录已 41 条（报告写 11 条）、数据持久化为 SQLite（报告写 JSON 文件）、前台页面 16 个（报告写 10 个）、列表页与详情页已改为内置静态数据不再调用商品接口（报告实现说明与接口统计过时）、后台已改 PC 布局（报告截图为旧手机版）。 | DeepSeek-V4.1-Flash |
| 2026-12-13 19:51 | 按现状（静态页面）把报告改好，截图部分先重截后台页面——信息表：前台页面 10→16 个、接口 23→22 个（去掉商品详情）、大模型统一为 DeepSeek-V4-Flash、发布地址增加公网预览链接；重写列表页与详情页实现说明为静态内置数据；正文提示词 11→41 条、JSON 文件→SQLite、总结补已部署公网；临时启动后端用 CDP+Edge 截取 PC 版后台（4 KPI、3 图表）替换 2.2.5 旧手机截图，写回桌面 .doc 并备份原件。 | DeepSeek-V4.1-Flash |
| 2026-12-13 19:52 | 停止后端服务——确认 8029 后端未在运行，关闭残留后端窗口，保留 8028 静态页面可正常访问。 | DeepSeek-V4.1-Flash |
| 2026-12-13 19:56 | 停止后端服务为什么还可以与AI对话——排查发现 8028 端口一直运行着完整后端 server.js（pid 6924），之前只停了 8029 实例导致 AI 仍可用；停掉该后端并把 8028 切回纯静态服务器，实测首页 200、AI 对话接口 502。 | DeepSeek-V4.1-Flash |
| 2026-12-13 19:58 | 要8028，记住以后一直是8028——去掉双进程静态代理，改为单进程 server.js 直接监听 8028（前端页面与 /api 接口同源），控制台与访问地址统一只显示 8028，8029 停用；验证首页/health/商品列表/AI 配置均 200；将端口统一约定写入项目记忆。 | DeepSeek-V4.1-Flash |
| 2026-12-13 20:00 | 关闭后端服务——停止 8028 上的 server.js 后端，切换为纯静态页面服务（wu_static_proxy.js，日志已去除 8029 字样），实现"后端关闭、页面仍可正常显示、仅内容加载失败"；实测首页/AI 页 200、AI 对话接口 502，全程仅 8028。 | DeepSeek-V4.1-Flash |
| 2026-12-13 20:23 | 为什么右边出现红色报错，是什么意思——截图中列表页商品正常显示，控制台红色报错为 chrome-extension://invalid/ net::ERR_FAILED（来源 content.js），判定为浏览器扩展插件自身资源加载失败，与项目代码及后端是否关闭无关，可忽略或用无痕窗口消除。 | DeepSeek-V4.1-Flash |
| 2026-12-13 20:25 | 开启后端服务——停止纯静态服务，按"一直 8028"约定以单进程 server.js 监听 8028 启动后端；验证首页、/api/health、商品列表、AI 配置均 200，8029 无监听，AI 对话恢复可用。 | DeepSeek-V4.1-Flash |
| 2026-12-13 20:31 | 创建技能skill：提交到github，将本项目提交commit并push到https://github.com/wuhuan-dev/taobao.git，使用已设置公钥——新建项目技能 .trae/skills/github-push（SKILL.md + scripts/push.ps1），远程校正为 git@github.com:wuhuan-dev/taobao.git 走 ssh.github.com:443 与 id_ed25519；执行脚本后本地提交 a1d48f5 成功，推送因本机到 GitHub 20.205.243.160:443 连接被重置而失败。 | DeepSeek-V4.1-Flash |
| 2026-12-13 20:38 | 好的，执行吧——再次执行 github-push 技能：核对公钥与本机 id_ed25519 一致、SSH 认证通过（Hi wuhuan-dev!），推送成功，远端建立 main 分支（af03e26），本地与远端 0 差异，仓库页面 200。 | DeepSeek-V4.1-Flash |
| 2026-12-13 20:52 | 帮我整理演示视频的内容，含项目介绍、功能演示、技术亮点、AI使用说明。大概3分钟——核对 17 个页面（16 前台 + 1 后台）与 29 个业务接口后，编写 3 分钟分镜脚本 wuhuan_video_script.md，含录制准备、六段口播稿、时间分配速查、AI 演示提问与录制注意事项。 | DeepSeek-V4.1-Flash |
| 2026-12-13 21:00 | 请将已提交至GitHub的仓库地址提供给我，并将该GitHub仓库地址以及已提交的Gitee仓库地址共同写入 README.md——在 README 末尾新增「十、代码仓库」章节，用表格列出 GitHub（github.com/wuhuan-dev/taobao）与 Gitee（gitee.com/wu-huan-111/taobao-web-project）地址、克隆命令、远程名与推送命令，原有内容未改动。 | DeepSeek-V4.1-Flash |
| 2026-12-13 22:45 | 我要的是他们这样的（截图：同班发布网址列均为 github.io 项目地址）——用 frontend 内容生成孤儿分支 gh-pages（含 .nojekyll，142 个文件）并推送，GitHub Pages 自动生效，实测 https://wuhuan-dev.github.io/taobao/ 及 ai/list/detail/css/js/images 全部 200；README 新增「十一、在线访问地址」章节记录 Pages 与静态预览地址及更新命令。 | DeepSeek-V4.1-Flash |
| 2026-12-13 23:20 | 先只改商品数据接口和登录拦截，线上部署方案稍后决定——按答辩要求整改：新增 20 条富字段商品种子（backend/data/wu_product_seed.json）并写入 SQLite（女装 17 / 男装 8）；list.html、detail.html、index.html 商品数据改为 fetch /api/products，接口失败时保留本地兜底；接口地址用相对路径并支持 window.WU_API_BASE 覆盖；cart.html、profile.html 增加未登录跳转拦截，登录后回跳原页面；同步追加 wuhuan_database.md、wuhuan_interface.md 记录。 | DeepSeek-V4.1-Flash |
| 2026-12-13 23:35 | 把 Node 后端部署到云端（如 Render、Supabase），前端 API 地址改成可配置，线上也能取数——新增 frontend/js/wu_config.js 统一接口地址（本地同源、线上自动切云端），7 个页面与 ai.js、admin.html 全部接入；backend/services/wu_db.js 增加可写数据目录探测（WU_DATA_DIR → backend/data → 系统临时目录）；以 FunctionWeb 方式部署到 traesite，修正 run.sh 端口后部署成功（https://37pj3al4sgkwhk21cvh.traesite.cn），实测 /api/health、商品列表、详情、页面均 200 且 CORS 为 *；gh-pages 已重建推送，线上配置已生效。 | DeepSeek-V4.1-Flash |
| 2026-12-14 00:05 | 要说清楚用户访问网址后发出什么请求、请求是否带参数、走到哪个接口、访问哪个数据库表、前后端交互的数据类型，整体上要有清晰脉络（答辩问题）——整理 wuhuan_defense_qa.md：总脉络一句话 + 首页/列表/详情/登录注册/后台五条链路表 + AI 导购 SSE 链路 + 三个追问准备 + 60 秒演示顺序。 | DeepSeek-V4.1-Flash |
| 2026-12-14 10:20 | 好的，按这个方案修改 admin.html——后台仪表盘交互增强：4 个指标卡可点击（商品→商品管理、分类→分类管理、用户→用户管理、会话→新窗口打开 ai.html）并加 hover 动效；分类占比图例可点击，跳到商品管理并按该分类筛选；库存预警行可点击，跳到商品管理并搜索该商品名；新增 wu_jumpToProducts() 统一跳转逻辑，内联脚本语法检查通过。 | DeepSeek-V4.1-Flash |
| 2026-12-14 13:40 | 好的，按这个方案修改，先备份数据库——备份 taobao_ai.sqlite 与 wu_products.json；后端 wu_db.js 增加 WU_SEED_PRODUCTS 开关（默认空库）并关闭商品 JSON 迁移；清空 wu_product（28→0）；移除 index.html / list.html / detail.html 三处写死兜底数据，改为空态"暂无商品"与失败提示；端到端验证：空库 total=0 → 后台新增 → total=1 且详情可查 → 删除 → total=0；脚本语法与残留检查全部通过。 | DeepSeek-V4.1-Flash |
| 2026-12-14 16:40 | （截图反馈列表页报 ReferenceError: apiUrl is not defined）——定位为清理写死数据时误删了 list.html 的 apiUrl 函数，已在 renderItems 前补回；用浏览器实测 http://localhost:8028/list.html?type=women 显示"女装暂无商品"空态，控制台无 ReferenceError，仅一条商品接口返回 code:0、total=0 的日志；index.html、detail.html 的 apiUrl 定义确认保留。 | DeepSeek-V4.1-Flash |
| 2026-12-14 17:05 | 后台管理图片路径所有都要显示，就是我可以选择添加的类型——新增 GET /api/admin/images 递归扫描 frontend/images 返回 118 个可选图片；admin.html 新增/编辑商品弹窗把"分类"和"图片路径"改为下拉选择，分类读 /api/admin/categories，图片读 /api/admin/images 并带缩略图实时预览；编辑时保留原值（不在列表中也补一项）；接口文档同步追加。 | DeepSeek-V4.1-Flash |
| 2026-12-14 17:35 | 商品名称价格我也需要有选择——新增 GET /api/admin/product-presets 读取 wu_product_seed.json 返回 20 条预设；商品弹窗顶部增加"商品名称清单"下拉，选中后自动填入名称、价格、库存、描述，并把分类与图片下拉同步选中；名称输入框保留以支持自定义；接口文档追加。 | DeepSeek-V4.1-Flash |
| 2026-12-14 18:10 | 老师的追问：前端商品信息从哪个接口来、请求写在哪个文件、controller 与 service 各层做什么、数据表有几张、辨析"请求文件"与"请求是否带参数"——在 wuhuan_defense_qa.md 追加第六、七章：前端请求位置表、Controller/Service 分层职责表、3 张表清单（wu_product/wu_category/wu_user，AI 会话为 JSON 非表）、20 秒链路口述、两者辨析对照表。 | DeepSeek-V4.1-Flash |
| 2026-12-14 18:40 | 先做 1 和 3——①提交并推送 main（e0d6e28，19 个文件，排除数据库备份并加入 .gitignore）；②重新部署云端后端（dep_6b1f9d0b58ca79d57d8b7bf5），空库生效，实测 /api/products/list total=0，/、/api/health、列表页均 200；③重新发布 gh-pages，线上 index.html 已无写死数据，浏览器实测首页从云端接口取数。 | DeepSeek-V4.1-Flash |
| 2026-12-14 19:20 | 参考这个 README.md（7 张同班示例截图），修改本项目 README，要完整且清晰的顺序。学号 24001011028，姓名 吴欢，班级 计算机24010——按示例的九章结构重写：项目概况、技术架构、目录结构、本地运行步骤、接口一览、页面与考核点对应、常见问题、提交说明、发布链接；补充空库说明与 WU_SEED_PRODUCTS 开关、后台三处下拉与预设接口、云端与 GitHub Pages 地址。 | DeepSeek-V4.1-Flash |
| 2026-12-14 19:35 | 不能和别人的结构一模一样——重排 README 章节顺序并更换标题风格：改为作者信息表 + 快速开始（环境/三步启动/首次空库演示）→ 功能总览（AI/商品账号/后台）→ 技术选型与理由 → 请求链路 → 数据设计 → 接口清单（按模块分组）→ 工程约定与安全 → 目录导航 → 部署与在线地址 → 常见问题 → 附录文档索引，内容更侧重「为什么这样选」与「答辩能讲清楚」。 | DeepSeek-V4.1-Flash |
| 2026-12-14 19:45 | 可以简写一些——压缩 README：保留 10 个章节骨架，删除重复解释与冗长表格，接口按模块合并为一张表，目录树压缩为三行，常见问题改为单行列表，全文由约 240 行精简到约 110 行。 | DeepSeek-V4.1-Flash |
| 2026-12-14 20:00 | 我需要加上 项目概括和目录结构——README 新增「1. 项目概况」（前端/后端/数据库/大模型四条）与「3. 目录结构」（前端 16 页 + 后台、backend 各层目录与文档、根目录文件树），原三行简版目录删除，后续章节重编号为 2~11。 | DeepSeek-V4.1-Flash |
| 2026-12-14 20:10 | 帮我把这整个项目提交到 Git 上——确认 wuhuan_defense_qa.md 已从工作区删除并按删除提交（同步删除 README 目录树中的引用），git add -A 后提交 README 与提示词记录改动，推送至 GitHub（github 远程，SSH 公钥）与 Gitee（origin 远程）两个仓库。 | DeepSeek-V4.1-Flash |

## 关键提示词优化记录

1. **第一版系统提示词**只有“你是淘宝客服，请回答用户问题”，模型会闲聊、答案过长且偶尔编造优惠。
2. **第二版**增加角色设定与 200 字限制后，答案变短，但仍会在物流时效上给出“明天必达”等不确定承诺。
3. **第三版（当前版本）**补充“不得编造商品、价格、库存与优惠”“不确定时转接人工客服”两条硬约束，并给出店铺商品与优惠事实清单，回答稳定性明显提升。
