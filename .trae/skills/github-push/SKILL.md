---
name: github-push
description: Commit all changes and push this project to GitHub via the configured SSH key. Use when the user asks 提交到 github, push, 推送代码, or 同步到远程仓库. Do not use for Gitee remotes or pull requests.
---

# GitHub 提交推送

把当前项目全部改动提交并推送到 `git@github.com:wuhuan-dev/taobao.git`，走本机已配置的 SSH 公钥（`~/.ssh/id_ed25519`），不弹账号密码。

## 前置条件

- 远程地址使用 **SSH 形式**：`git@github.com:wuhuan-dev/taobao.git`。`~/.ssh/config` 中 `Host github.com` 已指向 `ssh.github.com:443`，用于绕过 22 端口封锁。
- 用户已把 `id_ed25519.pub` 添加到 GitHub 账号 SSH Keys。
- 只有用户明确要求提交/推送时才执行；不要擅自 commit 或 push。

## 执行

在项目根目录运行脚本（会自动完成 add、commit、push 三步）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\.trae\skills\github-push\scripts\push.ps1
```

自定义提交信息：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\.trae\skills\github-push\scripts\push.ps1 -Message "feat: 新增活动页"
```

脚本行为：

1. 通过 `git -C <项目根>` 定位仓库，不依赖当前目录。
2. 若不存在 `github` 远程则新增，存在则校正为 SSH 地址。
3. `git add -A`；无改动时跳过提交并直接推送。
4. `git commit -m <信息>`（默认带时间戳）。
5. `git push -u github main`，输出真实退出码。

## 失败排查

- `Connection timed out` / `Failed to connect`：本机到 GitHub 的网络被阻断。先验证隧道：
  ```powershell
  ssh -T -o ConnectTimeout=12 git@github.com
  ```
  成功会返回 `Hi <用户名>! You've successfully authenticated`。仍超时则需用户开启代理或 VPN，不要反复重试。
- `Permission denied (publickey)`：公钥未添加到 GitHub，或 `~/.ssh/config` 中 `Host github.com` 的 `IdentityFile` 指错。
- 推送被拒（`non-fast-forward`）：先 `git pull --rebase github main` 再推，**禁止** `git push --force`。
- 一旦推送成功，用 `git log --oneline -1` 与 `git ls-remote github main` 复核本地提交是否已到远端。
