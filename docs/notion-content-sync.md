# Notion 内容同步管线

本文档记录当前个人博客的 Notion 同步状态，以及如何把本地 Markdown 内容上传为 NotionNext 可读取的文章或页面。

## 当前状态

- 博客读取链路已配置：`.env.local` 中存在 `NOTION_PAGE_ID` 与 `NOTION_TOKEN_V2`，NotionNext 可以通过非官方 v3 API 读取当前私有库。
- 当前博客库：`千逐的个人博客`。
- 当前读取到的数据库字段：`title`、`status`、`type`、`summary`、`slug`、`category`、`date`、`tags`、`icon`、`password`。
- 官方 Notion API 写入链路尚未完成授权：`NOTION_ACCESS_TOKEN` 存在，但当前数据库没有共享给 integration `千逐的知识星球`，因此官方 API 返回 `object_not_found`。

## 需要先完成的 Notion 权限动作

在 Notion 中打开博客数据库页面，然后：

1. 点击右上角 `...` 或 `Share`。
2. 找到 `Connections` / `Add connections`。
3. 添加 integration：`千逐的知识星球`。
4. 确认该 integration 具备读取、插入和更新内容权限。

完成后在项目目录运行：

```bash
yarn notion:check
```

如果返回数据库标题和字段列表，说明官方写入管线已打通。

## 首次个人信息同步

本轮整理好的公开版个人信息稿在：

```bash
content/notion-sync/personal-profile.md
```

先预览将要同步的页面：

```bash
yarn notion:sync:profile:dry
```

确认无误后执行真实同步：

```bash
yarn notion:sync:profile
```

脚本会按 `slug: about` 查找现有页面。找到后会更新属性并替换页面正文；找不到则创建新页面。默认写入属性为：

- `title`: 关于千逐 / Qianzhu
- `slug`: about
- `type`: Page
- `status`: Published
- `category`: 社群总结
- `tags`: 社群文化、人工智能、产品解析
- `summary`: 个人简介摘要
- `date`: 2026-06-09
- `icon`: fas fa-user

## 后续批量内容维护建议

后续要上传产品经理拆解作品集时，建议每篇 Markdown 都保留同样的 frontmatter：

```markdown
---
title: 产品拆解标题
slug: product-case-example
type: Post
status: Published
category: 产品
tags: 产品解析,人工智能
summary: 一句话说明这篇拆解解决什么问题。
date: 2026-06-09
---
```

再执行：

```bash
node scripts/notion-sync.js --source path/to/article.md --dry-run
node scripts/notion-sync.js --source path/to/article.md
```

也可以把多篇 Markdown 放在同一个目录中批量同步：

```bash
yarn notion:sync:dir:dry
yarn notion:sync:dir
```

目录同步会递归读取 `.md` 文件，并跳过文件名以下划线开头的模板文件。产品拆解模板在：

```bash
content/notion-sync/_product-case-template.md
```

脚本目前支持标题、段落、引用、分割线、无序列表、有序列表和代码块。图片和本地附件建议先上传到稳定图床或 Notion 页面后再补链路，避免博客端渲染失效。
