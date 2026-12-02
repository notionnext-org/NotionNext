# 内置主题全览（27 个）

> 与 `themes/` 目录及 `conf/themeSwitch.manifest.js` 同步 · 当前版本 **4.10.10**
> 选主题不用一次看遍 27 套：先想清楚自己要搭什么类型的网站，再点进对应主题文档看细节。

NotionNext 把外观样式拆成了独立的主题包，你只需要改一个主题 ID，同一份 Notion 内容就能换上完全不同的页面结构。

- **在线预览**：`https://preview.tangly1024.com/?theme=<id>`（`id` 为下表主题 ID，全小写）。
- **切换方式**：在环境变量设置 `NEXT_PUBLIC_THEME=<id>`、在 Notion Config 里设置 `THEME`，或开启 `THEME_SWITCH` 挂件在页面上实时体验。

## 按场景选主题

| 你想做什么 | 优先看 | 备选 | 选择理由 |
| --- | --- | --- | --- |
| 个人博客 / 日常写作 | [simple](./simple.md)、[hexo](./hexo.md) | [xuhome](./xuhome.md)、[nobelium](./nobelium.md)、[typography](./typography.md) | 结构清楚、文章优先；XuHome 适合希望强化视觉辨识度的站长 |
| 文档 / 知识库 / 教程站 | [gitbook](./gitbook.md)、[claude](./claude.md) | [thoughtlite](./thoughtlite.md) | 侧边栏、目录和阅读连续性更强 |
| 作品集 / 个人品牌 | [opc](./opc.md)、[proxio](./proxio.md) | [starter](./starter.md)、[landing](./landing.md) | 首屏表达强，适合展示身份、作品、服务和 AI 任务流水线 |
| 产品官网 / SaaS 落地页 | [starter](./starter.md)、[landing](./landing.md) | [commerce](./commerce.md) | 有产品介绍、功能区块、价格和 CTA 结构 |
| 图片 / 摄影 / 视觉内容 | [photo](./photo.md)、[plog](./plog.md) | [magzine](./magzine.md) | 图片展示密度更高，适合视觉浏览 |
| 导航站 / 资源聚合 | [nav](./nav.md) | [gitbook](./gitbook.md) | 更适合分类入口、链接集合和资源导航 |
| 杂志感 / 强视觉首页 | [magzine](./magzine.md)、[heo](./heo.md) | [fuwari](./fuwari.md) | 首页表现力强，适合内容品牌化 |
| 游戏 / 互动展示 | [game](./game.md) | [movie](./movie.md) | 适合特殊内容形态和沉浸式展示 |

## 新手怎么选？

如果你还没有明确偏好，按下面规则选择：

- 只是想先跑起来：选 `simple`。
- 想做传统博客：选 `hexo` 或 `next`。
- 想做教程/知识库：选 `gitbook`。
- 想展示个人品牌或服务：选 `proxio`。
- 想做产品落地页：选 `starter`。
- 想突出图片：选 `photo`。

部署成功后再换主题也可以，主题 ID 改完重新部署即可。

## 4.10.10 主题体验修复

- Magzine：恢复文章页广告与侧栏间距，避免正文和广告区域贴得过近。
- 主题设置抽屉：增加更顺滑的动效反馈，打开和关闭时更自然。
- XuHome：完成主线集成，并补充深色模式对比度与调色板实时生效修复。

## 4.10.9 主题体验修复

- Matery：优化移动端文章标题、标签换行和正文页间距。
- Claude / Typography：修复菜单与子菜单图标条件，避免空图标占位。
- Game / Nobelium / Plog：补齐折叠菜单子项图标显示。
- 多个主题：修复加密文章提交按钮在窄屏下被输入框挤压的问题。
- 公共分享栏：移动端改为横向滚动，避免分享按钮被压缩变形。

## 常见踩坑与排查顺序

### 主题预览图显示空白或缺失

主题切换面板里的预览图存放在 `public/images/themes-preview/` 目录。如果本地或线上看到某套主题预览图没显示出来，按下面顺序排查：

1. 检查 `public/images/themes-preview/` 下是否存在对应主题的 `<id>.webp` 或 `<id>.png` 文件。
2. 确认主题 ID 拼写是否与下表一致（例如杂志主题目录名为 `magzine`，少一个 `a`）。

常用入口：

- [主题预览站](https://preview.tangly1024.com/)
- [主题总览说明](./overview.md)
- [配置站点](../config-site.md)

## 完整主题表

| ID | 名称 | 定位 | 说明文档 |
| --- | --- | --- | --- |
| `simple` | Simple | 默认极简文字博客 | [simple.md](./simple.md) |
| `hexo` | Hexo | 经典双栏博客 | [hexo.md](./hexo.md) |
| `heo` | Heo | 模块化首页、通知条、英雄区 | [heo.md](./heo.md) |
| `gitbook` | GitBook | 文档/手册侧栏目录 | [gitbook.md](./gitbook.md) |
| `next` | Next | 双栏 + 移动悬浮目录 | [next.md](./next.md) |
| `medium` | Medium | Medium 风阅读 | [medium.md](./medium.md) |
| `matery` | Matery | Material 卡片列表 | [matery.md](./matery.md) |
| `nobelium` | Nobelium | 极简 | [nobelium.md](./nobelium.md) |
| `fukasawa` | Fukasawa | 多栏高密度 | [fukasawa.md](./fukasawa.md) |
| `fuwari` | Fuwari | 日系双栏色板 | [fuwari.md](./fuwari.md) · [FUWARI.md](../../developer/themes/FUWARI.md) |
| `typography` | Typography | 排版优先 | [typography.md](./typography.md) |
| `nav` | Nav | 导航站/聚合 | [nav.md](./nav.md) |
| `plog` | Plog | 图文/轻博客 | [plog.md](./plog.md) |
| `photo` | Photo | 摄影相册 | [photo.md](./photo.md) |
| `movie` | Movie | 影视海报墙 | [movie.md](./movie.md) |
| `game` | Game | 游戏像素风 | [game.md](./game.md) |
| `landing` | Landing | 单页着陆 | [landing.md](./landing.md) |
| `starter` | Starter | 营销落地页区块 | [starter.md](./starter.md) |
| `proxio` | Proxio | 作品集/品牌站 | [proxio.md](./proxio.md) |
| `opc` | Opc | 一人公司/AI 任务流水线入口 | [opc.md](./opc.md) |
| `commerce` | Commerce | 商品展示 | [commerce.md](./commerce.md) |
| `magzine` | Magazine | 杂志封面风（目录名 `magzine`） | [magzine.md](./magzine.md) |
| `claude` | Claude | 文档风 + 贡献热力图首页 | [claude.md](./claude.md) · [CLAUDE.md](../../developer/themes/CLAUDE.md) |
| `endspace` | Endspace | 终末工业风加载与侧栏 | [endspace.md](./endspace.md) · [ENDSPACE.md](../../developer/themes/ENDSPACE.md) |
| `example` | Example | 主题开发骨架 | [example.md](./example.md) |
| `thoughtlite` | ThoughtLite | 时间线首页 + Latest 卡片 | [thoughtlite.md](./thoughtlite.md) · [THOUGHTLITE.md](../../developer/themes/THOUGHTLITE.md) |
| `xuhome` | XuHome | 新粗野主义卡片博客 + Hero 打字机 | [xuhome.md](./xuhome.md) |

## 主题切换挂件

`NEXT_PUBLIC_THEME_SWITCH=true` 时，使用 `THEME_SWITCH_MANIFEST` 中的名称、简介与 `public/images/themes-preview/<id>.png|webp`。

新增主题贡献需提交预览图并更新 manifest，见 [THEME_MIGRATION_GUIDE.zh-CN.md](../../developer/THEME_MIGRATION_GUIDE.zh-CN.md)。

## 维护说明

修改 `themes/<id>/config.js` 后，运行 `node scripts/generate-theme-user-docs.mjs` 可刷新对应 `docs/user-guide/themes/<id>.md` 中的配置表。

## 主题菜单键（HEO 命名遗留）

在查看配置表时，你可能会发现像 **Proxio** 等其他主题也用到了 `HEO_MENU_ARCHIVE` 这类前缀。这是早期功能复用时留下的历史命名，只负责控制默认顶栏四项，与你当前是否启用 HEO 主题没有关系，按文档照常配置即可。详见 [proxio.md](./proxio.md#右上角导航定制)。
