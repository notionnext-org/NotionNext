# 参与社区

NotionNext 已经从个人仓库移交到组织 **[notionnext-org](https://github.com/notionnext-org)** 一起维护了。很多站长自己就是开发者，欢迎大家带着真实建站经验，一起来改代码、修主题、补文档。所有提交过代码、主题、文档、Issue 复现、PR 审阅和发布维护的朋友，都会在 [致谢页](./acknowledgements.md) 和 GitHub 贡献记录里留下名字。

## 四步参与路径

```text
1. 使用站点 / 读文档
       ↓
2. 提问（Discussions 或 Issue）
       ↓
3. 贡献（文档 PR 或代码 PR）
       ↓
4. 成为维护者（可选，认领负责域）
```

### 1. 使用与阅读

- **在线文档**：[notionnext.tangly1024.com](https://notionnext.tangly1024.com)  
- **快速开始**：[介绍](./intro.md) → [Vercel 部署](./deploy-vercel.md)  
- **旧版 Notion 教程**：[docs.tangly1024.com](/user-guide/intro)（历史截图）

### 2. 提问与讨论

| 场景 | 去哪里 |
| --- | --- |
| 部署或配置「怎么用」 | [GitHub Discussions · 使用问答](https://github.com/notionnext-org/NotionNext/discussions) |
| 某篇教程没看懂或过时了 | 该页底部的 **文档反馈**（Giscus）或 [Discussions · 文档](https://github.com/notionnext-org/NotionNext/discussions) |
| 确认遇到了 Bug | [Bug Report Issue](https://github.com/notionnext-org/NotionNext/issues/new/choose) |
| 有新的功能想法 | 先在 [Discussions · 想法](https://github.com/notionnext-org/NotionNext/discussions) 聊聊，再开 Issue |

遇到技术问题**建议优先发到 GitHub**，这样问题能被搜到，也方便社区志愿者顺着上下文接手。微信群和 Telegram 入口见 [交流社群](./help/community.md)（群里主要是站长互相帮忙，没有官方值班承诺的响应时间，也就是不提供 SLA）。

### 3. 报告 Bug 与 AI Agent 修复

提 Bug 时，先把这三件事写清楚，排查速度会快很多：

- **实际现象**：现在页面或功能到底哪里不对。
- **期望现象**：按理说正常应该出现什么结果。
- **复现步骤**：从哪个页面点进去、做了什么操作、怎么稳定触发这个问题。

如果问题已经能稳定复现，你也可以直接让 AI Agent（比如 Codex、Cursor、Claude Code、WorkBuddy 等能自动读代码、改代码、提拉取请求 PR 的工具）帮忙修。NotionNext 仓库里已经放了不少给 AI 看的开发文档、维护手册和文档站助手指令，它们能比较快地摸清项目结构。

推荐这样配合：

1. 先在 Issue 里把实际现象、期望现象和复现步骤写明白。
2. 让 AI Agent 先读一下 `docs/developer/`、`docs/user-guide/` 里相关的页面，以及仓库里的维护手册。
3. 让它从最新的 `main` 分支拉一个新分支出来改，千万别直接混在自己站点的分支里。
4. 先定位根因，再做最小改动，不要顺手重构或者把你自己的个人配置带进去。
5. 跑一遍必要的本地检查，把跑过的命令和结果写进 PR 描述。
6. 提交 PR 后，回原 Issue 留一下 PR 链接和验证结果。

你可以直接参考这段提示词：

```text
根据我的 Bug 描述，创建一个新分支修复这个问题，然后提交 PR 到云端仓库。
要求：
1. 只修复这个 Bug，不要混入我自己站点的个性化配置或无关改动。
2. 在能修复相同问题的前提下，尽量改动最少的代码，降低对其他用户的影响。
3. 修复前先阅读项目内置的开发文档、维护手册和相关主题文档。
4. 保留必要的本地检查结果，并在 PR 描述中说明改动范围、风险和验证步骤。
```

### 4. 第一次贡献（推荐从文档开始）

想先试试手的话，改文档是最稳妥的起点：

1. Fork [notionnext-org/NotionNext](https://github.com/notionnext-org/NotionNext)（把仓库复制到自己名下）  
2. 编辑 `docs/user-guide/**/*.md`（或者挑一个带 `good first issue` 标签的 Issue）  
3. 本地启动预览看看效果：`yarn docs:site:dev`  
4. 按 [CONTRIBUTING.zh-CN.md](https://github.com/notionnext-org/NotionNext/blob/main/CONTRIBUTING.zh-CN.md) 提交修改请求（PR）  

详细流程：[参与维护在线文档](./maintain-docs.md) · [维护工作流](./MAINTENANCE_WORKFLOW.md) · [致谢](./acknowledgements.md)

**想改代码或主题**：先看 [开发者文档（GitHub）](https://github.com/notionnext-org/NotionNext/blob/main/docs/developer/README.md) · [贡献指南](https://github.com/notionnext-org/NotionNext/blob/main/CONTRIBUTING.zh-CN.md)；如果是涉及面比较大的改动，先写一份设计说明（[RFC（GitHub）](https://github.com/notionnext-org/NotionNext/blob/main/docs/developer/rfc/README.md)）和大家对齐。

### 5. 成为维护者与加入组织

- 合并过 **1～2 个 PR** 之后，欢迎到 [Discussions](https://github.com/notionnext-org/NotionNext/discussions) **自荐**认领一块你熟悉的方向（比如文档、CI 或某个主题）。  
- 具体规则看 [GOVERNANCE.zh-CN.md](https://github.com/notionnext-org/NotionNext/blob/main/GOVERNANCE.zh-CN.md)，当前名单见 [MAINTAINERS.md](https://github.com/notionnext-org/NotionNext/blob/main/MAINTAINERS.md)。

::: info 已符合条件但未被邀请？
如果你已经满足组织协作的合并 PR 等条件，却**还没收到组织邀请**，请到 **[GitHub Discussions 发帖](https://github.com/notionnext-org/NotionNext/discussions/new/choose)**（可选用「组织成员申请」模板），标题写 **组织成员申请**，顺便附上你的 GitHub 用户名、已合并 PR 链接和希望负责的领域。维护者会按队列处理，邀请有时会慢一点，放心发帖就行。
:::

## 行为与治理

- [行为准则（CODE_OF_CONDUCT）](https://github.com/notionnext-org/NotionNext/blob/main/CODE_OF_CONDUCT.md)  
- [项目治理](https://github.com/notionnext-org/NotionNext/blob/main/GOVERNANCE.zh-CN.md)  
- [维护与变更尺度（GitHub）](https://github.com/notionnext-org/NotionNext/blob/main/docs/developer/MAINTENANCE_PHILOSOPHY.zh-CN.md)

## 当前最需要帮助的事

如果你暂时不知道从哪下手，可以在仓库 [Issues](https://github.com/notionnext-org/NotionNext/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) 里按 **`good first issue`** 和 **`help wanted`** 筛选，目前最缺人手的是这几类：

- 文档迁移、错别字修改，以及 4.9.x 版本配置说明同步  
- 单个主题的使用说明或预览截图更新  
- 多语言翻译与 `lib/lang` 词条补充  

维护者也会在 [Discussions](https://github.com/notionnext-org/NotionNext/discussions) 置顶「欢迎贡献」帖；草稿内容可见 [PINNED_DISCUSSION_POSTS.zh-CN.md](../community/PINNED_DISCUSSION_POSTS.zh-CN.md)。
