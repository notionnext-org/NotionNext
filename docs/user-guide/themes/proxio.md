# Proxio主题

> 迁移自：[Proxio主题](https://docs.tangly1024.com/article/notion-next-proxio)
> 发布日期：2025-4-13
> 最后编辑：2025-4-13
> 原栏目：⭐ 主题参数

## 主题预览

![Proxio 主题预览](/images/themes-preview/proxio.webp)

在 4.8.4 之后的版本中引入，目前处于 Alpha 1.0 体验测试阶段，后续版本会持续迭代并修复问题。

![image.png](/legacy/3d64a9f07481fef5.png)

预览地址：[https://preview.tangly1024.com/?theme=proxio&mode=dark](https://preview.tangly1024.com/?theme=proxio&mode=dark)

## 主题特性与适用场景

如果你是一个独立开发者、设计师或自由职业者，想做一个“既像个人简历、又像工作室官网”的站点，Proxio 会比传统博客主题更合适。它把个人品牌展示和文章列表揉在了一起，细节上还带了几个有辨识度的交互：

- **“一人公司”定位**：兼顾个人简介、项目展示与博客输出。
- **鼠标白点追踪特效**：指针移动时有轻微的视觉跟随。
- **Lenis 平滑滚动阻尼**：上下滑动页面时不会生硬地卡住，而是带有一点柔和的惯性停顿感。

## 使用方法

- 将 NotionNext 当前主题配置为 `proxio` 即可启用。
- 主题所有的专属配置文件都位于 [/themes/proxio/config.js](https://github.com/notionnext-org/NotionNext/blob/main/themes/proxio/config.js)。

## Proxio 主题调色

Proxio 提供了一组主色和背景变量，可以直接在 Notion Config 表或 `themes/proxio/config.js` 中覆盖：

```js
PROXIO_COLOR_PRIMARY: '#3758f9'
PROXIO_COLOR_PRIMARY_HOVER: '#1b44c8'
PROXIO_COLOR_BG: '#ffffff'
PROXIO_COLOR_DARK: '#121212'
PROXIO_COLOR_TEXT_MUTED: '#637381'
```

切换到 Proxio 后，也可以在全局主题工具中查看当前调色板，直接复制配置项。

## 首页列表与封面展示

默认情况下，首页文章列表先展示文字摘要（`summary`），等鼠标悬停上去时才会浮现背景图片。

如果你希望列表直接把每篇文章的主图亮出来，可以在 Notion Config 表或 `themes/proxio/config.js` 中开启下面这个开关：

```js
PROXIO_BLOG_AUTO_SHOW_COVER: true
```

![image.png](/legacy/dd46b067b0216714.png)

![image.png](/legacy/735ff1431cd689db.png)

如果部分文章没有单独配封面，也支持在配置中指定其他的默认占位图片，效果参考下图：

![image.png](/legacy/f7b6781a59d0c099.png)

## 文章目录

遇到长文章时，读者往往需要快速跳到某个小节。Proxio 的文章详情页支持在正文右侧展示目录侧边栏（桌面端宽度 ≥1280px 时生效），滚到哪一节会自动高亮对应条目，点击就能平滑跳转。

到了手机端，屏幕放不下常驻侧边栏，页面会自动切换成“浮动按钮 + 抽屉”的形式：向下滚动过首屏后按钮才会出现，点开后以抽屉覆盖弹出，不会挤压正文排版。

你可以在 Notion Config 表或 `themes/proxio/config.js` 中按需开启：

```js
PROXIO_POST_CATALOG_ENABLE: true, // 默认 false，不开启时页面与原版完全一致
PROXIO_POST_CATALOG_SHOW_LEVEL3: false, // 目录是否显示第三级标题
PROXIO_POST_CATALOG_SCROLL_BEHAVIOR: 'instant', // 点击目录滚动行为 smooth | instant
```

桌面端和移动端共用 `PROXIO_POST_CATALOG_ENABLE` 这个总开关；在 `xl`（1280px）以上大屏下，侧边栏会自动接管，移动端的浮动入口也会自动隐藏。

## 原文链接

https://docs.tangly1024.com/article/notion-next-proxio
