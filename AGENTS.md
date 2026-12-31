# 千逐个人官网 · 两台电脑协作指引

## 编辑方向

官网面向刚认识千逐的朋友、潜在合作伙伴和面试官。优先考虑微信里打开的手机页面。首屏让人认出千逐，知道他是 IGNAI 洋来社创始人，并找到一个能继续聊下去的话题。

[洋来社](https://yanglaishe.cn/) 介绍社区、活动和参与方式。个人站以第一人称写选择和判断。每件精选作品说明问题、取舍、个人贡献和可查看的结果。保留团队署名，避免履历列表和活动流水账。通过原图、图注、选题和排版体现品味。

先核对作者原文和作品，再写首页。可从[社区起点](https://yanglaishe.cn/records/geekathon-community-launch-node)或[3D 作品评审](https://yanglaishe.cn/records/aholo-3d-ai-hackathon-judge)找线索。未经确认的个人感受、私人 Notion 页面、内部资料和凭据不得提交到公开仓库。

## 开工和换机

1. 开始前运行 `git status -sb` 和 `git fetch origin --prune`，检查远端分支和已有改动。保留未提交的工作。工作区干净时切回 main 并执行 `git pull --ff-only origin main`。
2. 并行开发时从 origin/main 建不同的任务分支，例如 feat/mobile-intro 和 content/essays。先在 Notion 的「个人网站重新设计上线」记录当前分支和负责文件。两边避免同时修改 site/index.html。
3. 每完成一个可验证的小改动，检查 diff、运行相关测试、只暂存本次文件，提交后执行 `git push -u origin HEAD`。换机前再次检查远端提交号。推送失败时明确记录尚未同步，禁止强推或覆盖另一台电脑的工作。
4. 交接时在 Notion 写下分支、提交号、验证结果和下一步。接手同一任务时先让原设备停止编辑，fetch 后切到该分支并快进同步。出现分叉先比较双方提交，保留两边的工作。
5. 通过 PR 合并到 main。当前 GitHub Pages 由 .github/workflows/portfolio.yml 发布 site/，并从 public/images 复制头像和活动图。原 NotionNext 代码仍在仓库。变更页面后验证手机与桌面布局、链接、图片和线上发布结果。
