# html-share

把任意 HTML（文件 / 目录 / agent 刚生成的内容）一键变成一条**固定、可更新、HTTPS** 的分享链接，发给别人直接在浏览器打开。

> **解决的痛点**：HTML 在人与人之间只能线下传文件，一改就得重新传；很多 AI 工具生成的链接还会过期（比如 7 天）。html-share 给你一条**永不过期、改了原地更新**的链接。

这是一个 **Claude Code / Claude agent skill**，底层用 [surge.sh](https://surge.sh)（免费静态托管）。

> ⚠️ **公网托管**：内容发布到公网 surge.sh，**任何拿到链接的人都能访问**（免费版无访问控制）。请勿用于敏感或公司内部资料。

## 安装

克隆到你的 skills 目录即可：

```bash
git clone https://github.com/sliangliang/html-share ~/.claude/skills/html-share
```

再一次性登录 surge（新邮箱会自动注册，无需邮件验证）：

```bash
npx surge login
```

## 用法

在你的 agent 里直接说「**把这个 html 发出去 / 部署一下 / 生成个链接**」，skill 会自动触发。或手动：

```bash
node ~/.claude/skills/html-share/bin/publish.mjs ./report.html
```

试一下自带的示例页：

```bash
node ~/.claude/skills/html-share/bin/publish.mjs ~/.claude/skills/html-share/examples/hello.html
```

## 链接为什么稳定、还能更新

首次发布会在**当前目录**生成 `.htmlshare.json`，记住这条链接的名字；之后在同一目录再发布——无论谁发、哪个 agent 发——都更新**同一条链接**。把 `.htmlshare.json` 提交进你的项目仓库，团队就共享这条链接。每次发布还会在 `.htmlshare/versions/` 留一份本地快照，便于回滚。

## 命令

| 命令 | 作用 |
|---|---|
| `publish <文件\|目录>` | 发布 / 更新（默认命令，可省略 `publish`）|
| `list` | 列出你账号下所有已发布站点 |
| `open` | 浏览器打开当前目录发布的链接 |
| `unpublish [域名]` | 下线站点 |

`publish` 支持 `--name <slug>` 指定链接名、`--dry-run` 只演示不部署。详见 [SKILL.md](./SKILL.md)。

## 换底座

当前用 surge.sh。脚本只做两件事：把目录发出去、记住链接名。换成别的静态托管（例如公司内部对象存储 + 沙箱域名）只需替换“发布”那一步，skill 用法不变。

## License

MIT
