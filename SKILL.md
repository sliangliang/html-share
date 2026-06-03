---
name: html-share
description: 把一个 HTML 文件/目录(或刚生成的 HTML)部署成一条固定、可更新、HTTPS 的分享链接，发给别人直接在浏览器打开。当用户说"把这个 html 发出去 / 分享 / 生成链接 / 部署网页 / 发给同事看"，或 agent 刚生成 HTML 想给一条可分享链接时使用。同一目录重复发布会原地更新同一条链接，解决"HTML 只能传文件、一改就重传、链接还会过期"。
---

# html-share

把 HTML 变成一条**永久、可更新、HTTPS** 的链接（底层用 surge.sh）。

## 一次性设置（每台机器一次）
```
npx surge login        # 新邮箱会自动注册，无需邮件验证
```

## 怎么用
本 skill 目录下有脚本 `bin/publish.mjs`（需 node）。用 skill 的**所在目录**（运行时会告诉你 "Base directory for this skill"，记为 `<SKILL_DIR>`）拼出脚本绝对路径来运行：

```
# 发布 / 更新一个文件
node <SKILL_DIR>/bin/publish.mjs ./report.html

# 发布一个目录（需含 index.html）
node <SKILL_DIR>/bin/publish.mjs ./dist

# 发布刚生成的 HTML（从 stdin，不落盘）—— 适合 agent 直接发布自己生成的内容
cat report.html | node <SKILL_DIR>/bin/publish.mjs --name weekly-report

# 指定链接名
node <SKILL_DIR>/bin/publish.mjs ./report.html --name q2-prd

# 其它命令
node <SKILL_DIR>/bin/publish.mjs list          # 列出所有已发布站点
node <SKILL_DIR>/bin/publish.mjs open          # 浏览器打开当前目录的链接
node <SKILL_DIR>/bin/publish.mjs unpublish     # 下线当前目录这条
```

输出最后一行就是链接，如 `https://q2-prd.surge.sh`。

## 关键行为（核心价值）
- 首次发布把链接名记进**当前工作目录**的 `.htmlshare.json`
- **之后在同一目录再发布（任何人 / 任何 agent）都会原地更新同一条链接**
- 每次发布在 `.htmlshare/versions/` 留快照，便于回滚
- 把 `.htmlshare.json` 提交进项目仓库 → 团队共享同一条链接；`.htmlshare/versions/` 建议 gitignore

## 给 agent 的提示
发布成功后，把最后那条 `https://…` 链接清楚地交给用户。
