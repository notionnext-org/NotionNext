# Editorial 主题

> 主题 ID：`editorial` · 预览：[preview.tangly1024.com/?theme=editorial](https://preview.tangly1024.com/?theme=editorial)

## 主题预览

### 浅色模式

![Editorial 浅色主题预览](/images/themes-preview/editorial.webp)

### 深色模式

![Editorial 深色主题预览](/images/themes-preview/editorial-dark.webp)

## 简介

现代杂志刊物风：原生适配暖纸白浅色纸刊与碳黑电影深色双模，严整对称双栏刊头与三栏长文阅读。

## 主题特性

- **定位**：现代杂志刊物风：原生适配暖纸白浅色纸刊与碳黑电影深色双模，严整对称双栏刊头与三栏长文阅读。
- **适用场景**：现代数字刊物博客、双模阅读体验与杂志式专题聚合
- **配置前缀**：`EDITORIAL_*`（共 **50** 项，见下方配置表）
- **在线预览**：[preview.tangly1024.com/?theme=editorial](https://preview.tangly1024.com/?theme=editorial)

## 适用场景

现代数字刊物博客、双模阅读体验与杂志式专题聚合

## 启用方式

1. Notion Config 表：`THEME` = `editorial`
2. 环境变量：`NEXT_PUBLIC_THEME=editorial`
3. `blog.config.js` 的 `THEME`

## 从 Magzine 平滑迁移与双模适配

- **配置向下兼容**：读取逻辑按 `EDITORIAL_*` → `MAGZINE_*` → 主题默认值依次回退（见 [`themes/editorial/lib/configHelper.js`](https://github.com/notionnext-org/NotionNext/blob/main/themes/editorial/lib/configHelper.js)），原 `magzine` 站长切换为 `editorial` 后，既有的首页区块、推荐标签与栏目配置可直接生效，再按需逐步补充 `EDITORIAL_*` 新键（如 `EDITORIAL_MAIN_SITE_URL`）。
- **原生双模自适应**：严格遵循 NotionNext 全局外观切换（`APPEARANCE` 与深浅模式开关，监听 `html.dark`），浅色模式为暖纸白编辑刊物（`#f7f6f3` / `#ffffff`），深色模式为碳黑电影杂志（`#07070a` / `#0e0f14`），并可在主题控制台独立定制浅/深两套色板。

## 配置说明

配置文件：[`themes/editorial/config.js`](https://github.com/notionnext-org/NotionNext/blob/main/themes/editorial/config.js)  
也可在 **Notion Config** 表中填写同名键（对象/数组用 JSON）。

<!-- theme-config-table -->

### 主要配置项

| 配置键 | 说明 |
| --- | --- |
| `EDITORIAL_COLOR_PRIMARY` | 标准浅/深双套色板（浅色为暖纸白编辑刊物，深色为碳黑电影杂志） |
| `EDITORIAL_COLOR_BG` | 见 config.js |
| `EDITORIAL_COLOR_CARD` | 见 config.js |
| `EDITORIAL_COLOR_TEXT` | 见 config.js |
| `EDITORIAL_COLOR_TEXT_SECONDARY` | 见 config.js |
| `EDITORIAL_COLOR_BORDER` | 见 config.js |
| `EDITORIAL_COLOR_PRIMARY_DARK` | 见 config.js |
| `EDITORIAL_COLOR_BG_DARK` | 见 config.js |
| `EDITORIAL_COLOR_CARD_DARK` | 见 config.js |
| `EDITORIAL_COLOR_TEXT_DARK` | 见 config.js |
| `EDITORIAL_COLOR_TEXT_SECONDARY_DARK` | 见 config.js |
| `EDITORIAL_COLOR_BORDER_DARK` | 见 config.js |
| `EDITORIAL_MAIN_SITE_URL` | 见 config.js |
| `EDITORIAL_MAIN_SITE_LABEL` | 见 config.js |
| `EDITORIAL_BRAND_BADGE` | 见 config.js |
| `EDITORIAL_POST_TITLE_ICON` | 默认关闭标题前 Notion emoji 避免杂志页面低幼视觉噪音 |
| `EDITORIAL_HOME_BANNER_ENABLE` | 首屏右上方编辑导语卡（与整站同材质、低调克制） |
| `EDITORIAL_HOME_BANNER_KICKER` | 见 config.js |
| `EDITORIAL_HOME_BUTTON` | 见 config.js |
| `EDITORIAL_HOME_BUTTON_URL` | 见 config.js |
| `EDITORIAL_HOME_BUTTON_TEXT` | 见 config.js |
| `EDITORIAL_HOME_TITLE` | 见 config.js |
| `EDITORIAL_HOME_DESCRIPTION` | 见 config.js |
| `EDITORIAL_HOME_TIPS` | 见 config.js |
| `EDITORIAL_HERO_SUB_POST_COUNT` | 首页区块配置（延续 Magazine 杂志分区骨架） |
| `EDITORIAL_LATEST_POST_COUNT` | 见 config.js |
| `EDITORIAL_HOME_HIDDEN_CATEGORY` | 见 config.js |
| `EDITORIAL_RECOMMEND_POST_TAG` | 推荐文章区块 |
| `EDITORIAL_RECOMMEND_POST_COUNT` | 见 config.js |
| `EDITORIAL_RECOMMEND_POST_TITLE` | 见 config.js |
| `EDITORIAL_RECOMMEND_POST_SORT_BY_UPDATE_TIME` | 见 config.js |
| `EDITORIAL_POST_LIST_COVER` | 列表与详情显示控制 |
| `EDITORIAL_POST_LIST_PREVIEW` | 见 config.js |
| `EDITORIAL_POST_LIST_CATEGORY` | 见 config.js |
| `EDITORIAL_POST_LIST_TAG` | 见 config.js |
| `EDITORIAL_POST_DETAIL_CATEGORY` | 见 config.js |
| `EDITORIAL_POST_DETAIL_TAG` | 见 config.js |
| `EDITORIAL_ARTICLE_ADJACENT` | 见 config.js |
| `EDITORIAL_SOCIAL_CARD` | 文章详情右侧交流社群卡 |
| `EDITORIAL_SOCIAL_CARD_KICKER` | 见 config.js |

共 **50** 项，上表列出前 40 项，完整列表见 [config.js](https://github.com/notionnext-org/NotionNext/blob/main/themes/editorial/config.js)。

<!-- /theme-config-table -->

## 相关

- [内置主题全览](./THEMES_CATALOG.md)
- [如何配置站点](../config-site.md)
- [菜单 Menu / SubMenu](../menu-secondary.md)
