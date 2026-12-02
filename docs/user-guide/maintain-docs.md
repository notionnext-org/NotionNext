# 参与维护在线文档

> 第一次来帮忙？可以先看 **[参与社区](./community-participate.md)**，了解提问、提 PR 和成为维护者的路径。

在线文档站：[https://notionnext.tangly1024.com](https://notionnext.tangly1024.com)

这套文档站的所有页面都和 GitHub 仓库里的 Markdown 文件**一一对应**；你在仓库里改好、合并进 `main` 分支，网站就会自动重新构建并发布。

很多新人建站卡住的地方，往往不是代码问题，只是文档里少了一句提醒或配图过时了。你顺手修掉的一处小问题，就能让后面的站长少走一次弯路。参与过文档维护的贡献者，都会记录在 [文档提交记录](https://github.com/notionnext-org/NotionNext/commits/main/docs) 和 [致谢页](./acknowledgements.md) 里。

## 改当前这一页

每篇教程最底下都有一个 **「在 GitHub 上维护此页」** 链接，点一下就能直接跳到对应文件开始改，不用自己翻目录。

## 浏览文档目录

| 链接 | 说明 |
| --- | --- |
| [docs/](https://github.com/notionnext-org/NotionNext/tree/main/docs) | 目录说明（本 README 在 GitHub 可见） |
| [docs/user-guide/](https://github.com/notionnext-org/NotionNext/tree/main/docs/user-guide) | 使用教程、主题配置、运营与维护 |
| [docs/developer/](https://github.com/notionnext-org/NotionNext/tree/main/docs/developer) | 架构、贡献、主题迁移与维护文档（在线站可见） |

## 推荐流程（贡献者）

1. Fork [notionnext-org/NotionNext](https://github.com/notionnext-org/NotionNext) 到自己账号下（如果你已经是组织协作者，可以直接开分支）。  
2. 修改 `docs/user-guide/**/*.md` 或 `docs/developer/**/*.md`（如果要更新主题配置表，可以运行 `node scripts/generate-theme-user-docs.mjs` 自动生成）。
3. 在本地启动预览检查排版和链接：`yarn docs:site:dev`。  
4. 提交 PR，等合并进 **`main`** 后，GitHub Actions 会自动把新版文档发到线上。  

## 代码 PR 也要顺手检查文档

很多时候代码改完能跑通，但站长们按旧教程怎么配都配不对，多半是因为文档没跟着改。所以只要你的代码改动影响了站长的使用方式，就请顺手把文档一起补上，比如：新增或改动了主题配置、环境变量、Notion Config 键名、插件开关、部署步骤、默认行为或页面交互。

PR 模板里的“用户文档不适用”只留给那些不影响外部用法的改动（例如内部重构、补测试、改 CI、升级依赖、修拼写）。只要新增了用户能配的选项，请至少补到对应的主题或配置文档里，并在 PR 描述里写清楚改了哪一篇。

详细检查清单见 [MAINTENANCE_WORKFLOW.md](./MAINTENANCE_WORKFLOW.md)，文档约定见 [DOCUMENTATION_POLICY.md](../DOCUMENTATION_POLICY.md)。

## 部署原理（简述）

```text
push main（docs/user-guide/ 等变更）
    → GitHub Actions: yarn docs:site:build
    → .vitepress/dist → Cloudflare Pages
```

## 与旧版在线手册

[docs.tangly1024.com](/user-guide/intro) 是早期的 Notion 托管手册，现在**统一以 `docs/user-guide/` 和 notionnext.tangly1024.com 为准**。

- 旧文 slug 对照与旧站直达：[help/legacy-docs.md](./help/legacy-docs.md) · [ARTICLE_INDEX.md](./ARTICLE_INDEX.md)
- 如果需要批量拉取旧文迁移：`node scripts/migrate-legacy-docs.mjs --slug <slug>`（加上 `--images` 会把图片下载到 `docs/public/legacy/`）

## 文档站评论（Giscus）

每篇教程底部都可以挂一个 **文档反馈** 评论区，底层用的是 [Giscus](https://giscus.app/zh-CN)（把仓库 [`notionnext-org/NotionNext`](https://github.com/notionnext-org/NotionNext) 的 **GitHub Discussions** 接到网页下面）。

目前复用仓库默认的 **General** 分类（可以在 [Discussions](https://github.com/notionnext-org/NotionNext/discussions) 里看到）：

| 变量 | 值（公开 ID，非密钥） |
| --- | --- |
| `VITE_GISCUS_REPO_ID` | `R_kgDOGHdxTw` |
| `VITE_GISCUS_CATEGORY_ID` | `DIC_kwDOGHdxT84CBR2I` |

**GitHub Actions**：组织仓库 Secrets 里已经配好了这两项，线上构建时会自动注入。  
**本地预览**：把根目录的 [`.env.docs.example`](https://github.com/notionnext-org/NotionNext/blob/main/.env.docs.example) 复制一份改名为 `.env.local`，再跑 `yarn docs:site:dev` 即可。  
**Cloudflare 直连构建**：如果不走 Actions、直接由 Cloudflare Pages 构建，在 Pages 环境变量里填上同上两项就行。

如果不需要评论区，可以设 `VITE_GISCUS_ENABLED=false` 关掉；没配 ID 时页底只会显示一个去提 Issue 的链接；单篇页面想关闭评论，在 frontmatter 里加 `comments: false` 即可。
