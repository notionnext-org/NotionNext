# HEO主题
> 迁移自：[HEO主题](https://docs.tangly1024.com/article/notionnext-heo)
> 发布日期：2023-7-18
> 最后编辑：2024-9-12
> 原栏目：⭐ 主题参数


## 主题预览

![Heo 主题预览](/images/themes-preview/heo.webp)

::: tip 提示
感谢张洪大佬的设计 [https://blog.zhheo.com/](https://blog.zhheo.com/)
:::


## 主题说明

HEO 是 NotionNext 里非常热门的一款卡片风博客主题，设计上参考了[张洪大佬](https://blog.zhheo.com/)的 [Acrylic-Promote](https://acrylic.zhheo.com/) 主题（整体相似度很高，部分细节做了适配取舍，后续也会持续打磨）。

**适用场景与选型建议**：如果你的文章数量较多、分类和标签体系比较完整，希望首页一打开就有饱满的视觉层次（顶部通知、双栏首屏、分类横幅、个人名片和公告），选 HEO 会很顺手；如果更偏好极简留白或纯粹的文字阅读体验，可以再对比看看 Magzine 或其他轻量主题。

![Untitled](/legacy/6a61730d8b966617.png)


## 使用主题

先把代码版本更新到 4.0 及以上，然后将默认主题设置为 `HEO`。

这个主题的所有专属配置都在 [themes/heo/config.js](https://github.com/notionnext-org/NotionNext/blob/main/themes/heo/config.js) 文件里。从上往下看，首页主要分为下面这 6 个功能区，你可以对照截图按需调整：

![Untitled](/legacy/c18a66ba4b1525db.png)

## HEO 主题调色

早期主题为了开发快，在代码里写死了不少固定颜色；想换个主色调，往往得去源码里一个个翻样式类名。现在 HEO 把常见部位的颜色抽成了“语义化颜色配置”——也就是按“主按钮”“页面背景”“卡片背景”这类用途来命名，你只要改对应的 `HEO_COLOR_*` 色值，就能整站统一换肤。

这些配置可以写在 Notion Config、环境变量或 `themes/heo/config.js` 中。其中 Notion Config 的优先级最高，适合站长随时在线微调。

| 配置项 | 默认值 | 影响范围 |
| --- | --- | --- |
| `HEO_COLOR_PRIMARY` | `#4f65f0` | 主按钮、选中态、信息卡主背景、重点链接 |
| `HEO_COLOR_PRIMARY_HOVER` | `#4f46e5` | 主色 hover、信息卡内按钮 |
| `HEO_COLOR_PRIMARY_TEXT` | `#ffffff` | 主色背景上的文字 |
| `HEO_COLOR_ACCENT` | `#dca846` | 深色模式强调色、徽标和辅助高亮 |
| `HEO_COLOR_BG` | `#f7f9fe` | 浅色模式页面背景 |
| `HEO_COLOR_BG_DARK` | `#18171d` | 深色模式页面背景 |
| `HEO_COLOR_CARD` | `#ffffff` | 浅色模式卡片背景 |
| `HEO_COLOR_CARD_DARK` | `#1e1e1e` | 深色模式卡片背景 |
| `HEO_COLOR_CARD_MUTED` | `#f1f3f8` | 浅色弱背景、计数徽标背景 |
| `HEO_COLOR_BORDER` | `#4f46e5` | 浅色模式 hover 边框 |
| `HEO_COLOR_BORDER_DARK` | `#dca846` | 深色模式 hover 边框 |
| `HEO_COLOR_TEXT` | `#111827` | 主文字色 |
| `HEO_COLOR_TEXT_SECONDARY` | `#4b5563` | 次级文字色 |

示例：

```js
HEO_COLOR_PRIMARY: '#7c3aed',
HEO_COLOR_PRIMARY_HOVER: '#6d28d9',
HEO_COLOR_ACCENT: '#f59e0b'
```

后续主题切换工具会逐步加入调色板入口，直接显示当前主题支持的颜色配置键和色值，方便复制到 Notion Config。

图中从上往下分别标注了6个区域，他们分别的功能和配置内容如下：


## 1. 顶部横幅

顶部通知栏使用 `HEO_NOTICE_BAR` 配置，多条通知按顺序纵向切换。可以在 `themes/heo/config.js` 中修改，也可以在 Notion Config 表中添加同名配置；Notion Config 的值优先于主题配置文件。

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `HEO_NOTICE_BAR` | 两条示例通知 | 通知数组，每项包含 `title` 和可选的 `url`；设为 `[]` 可隐藏通知栏 |
| `HEO_NOTICE_BAR_INTERVAL` | `3000` | 多条通知的切换间隔，单位为毫秒；例如 `5000` 表示每 5 秒切换一次 |

在 `themes/heo/config.js` 的 `CONFIG` 对象中修改对应配置，例如：

```js
HEO_NOTICE_BAR_INTERVAL: 5000,
HEO_NOTICE_BAR: [
  { title: '欢迎来到我的博客', url: '/' },
  {
    title: '文档更新通知：新增了主题配置、部署教程和常见问题说明，点击这条通知查看完整内容。',
    url: 'https://example.com/announcement'
  },
  {
    title: '站点维护通知：本周六晚上将进行站点维护，期间部分页面可能暂时无法访问。维护完成后会在首页发布通知，感谢您的理解与支持！'
  }
],
```

请把示例中的 `url` 换成你自己的页面地址。通知文字写在 `title` 里；如果某条通知没有填 `url`，访客点击后会弹出一个浮层来展示完整的 `title` 内容。

如果习惯直接在 Notion Config 表里改，可以把 `HEO_NOTICE_BAR_INTERVAL` 的值直接填成 `5000`；`HEO_NOTICE_BAR` 则需要填成使用双引号的合法 JSON 数组（里面不要带配置键名、注释或尾逗号）。具体填法可参考[如何配置站点](../config-site.md)。

显示与交互规则：

- 手机端（视口宽度小于 `720px`）：标题单行显示，超出部分用省略号截断。
- 桌面端：保留原有的居中展示与纵向轮播切换动画。
- 配置了 `url`：点击通知会在新标签页打开目标链接。
- 未配置 `url`：点击通知会弹出全文浮层，点关闭按钮或按 `Escape` 键都能关掉；浮层打开期间轮播会暂停，关掉后等一个完整间隔再继续切。
- 只有一条通知时不会自动轮播；如果数组设为 `[]`，整个通知栏会自动隐藏。

`HEO_NOTICE_BAR_INTERVAL` 支持填入数字或数字字符串。如果填了 `0`、负数、非数字或者大于 `2147483647` 的值，都会自动回退到默认的 `3000` 毫秒；注意 `0` 并不代表停止轮播。

::: tip 常见踩坑与排查顺序
如果改完 `HEO_NOTICE_BAR` 后页面没有变化或构建报错，通常按这个顺序检查：
1. 在 Notion Config 里填写时，是否误用了单引号或保留了末尾多余的逗号（标准 JSON 必须用双引号且不能有尾逗号）。
2. 是否只配了一条通知却在等它轮播（单条通知默认静止显示）。
:::


## 2. 英雄区

在网页设计里，首屏最显眼的那一大块视觉焦点通常叫“英雄区（Hero）”。HEO 把这里拆成了左右两栏：左边放个人/站点主视觉和快捷入口，右边放置顶与推荐文章。

### 英雄区左侧

1. **左上角的卡牌**点击后会随机跳转到站内的一篇文章。这个跳转逻辑没有抽成配置项，如果想改交互，可以在源码 [themes/heo/components/Hero.js](https://github.com/notionnext-org/NotionNext/blob/b9f52f386c1a7110a15ba5bf005c8eccb190b1f3/themes/heo/components/Hero.js#L58) 中看到：
```JavaScript
// 跳转到任意文章
  function handleClickBanner() {
    const randomIndex = Math.floor(Math.random() * latestPosts.length)
    const randomPost = latestPosts[randomIndex]
    router.push(randomPost.slug) // 跳转到此链接
  }
```

2. **左上卡牌大标题**可以在 [themes/heo/config.js](https://github.com/notionnext-org/NotionNext/blob/b9f52f386c1a7110a15ba5bf005c8eccb190b1f3/themes/heo/config.js#L12C1-L15C34) 里修改：
![Untitled](/legacy/9db05c53471e735b.png)
```JavaScript
// 英雄区(首页顶部大卡)
HERO_TITLE_1: '分享编程',
HERO_TITLE_2: '与思维认知',
HERO_TITLE_3: 'TANGLY1024.COM',
```

3. **左上角卡牌背景滚动图**会循环滚动展示一组技能或工具图标，可以在 [themes/heo/config.js](https://github.com/notionnext-org/NotionNext/blob/b9f52f386c1a7110a15ba5bf005c8eccb190b1f3/themes/heo/config.js#L38) 中替换成你常用的技能图标：
<details>
<summary>展开相关代码</summary>

```JavaScript
// 用户技能图标 ; 两两一组
  GROUP_ICONS: [
    {
      title_1: 'AfterEffect',
      img_1: '/images/heo/20239df3f66615b532ce571eac6d14ff21cf072602.webp',
      color_1: '#989bf8',
      title_2: 'Sketch',
      img_2: '/images/heo/2023e0ded7b724a39f12d59c3dc8fbdc7cbe074202.webp',
      color_2: '#ffffff'
    },
    {
      title_1: 'Docker',
      img_1: '/images/heo/20231108a540b2862d26f8850172e4ea58ed075102.webp',
      color_1: '#57b6e6',
      title_2: 'Photoshop',
      img_2: '/images/heo/2023e4058a91608ea41751c4f102b131f267075902.webp',
      color_2: '#4082c3'
    },
    {
      title_1: 'FinalCutPro',
      img_1: '/images/heo/20233e777652412247dd57fd9b48cf997c01070702.webp',
      color_1: '#ffffff',
      title_2: 'Python',
      img_2: '/images/heo/20235c0731cd4c0c95fc136a8db961fdf963071502.webp',
      color_2: '#ffffff'
    },
    {
      title_1: 'Swift',
      img_1: '/images/heo/202328bbee0b314297917b327df4a704db5c072402.webp',
      color_1: '#eb6840',
      title_2: 'Principle',
      img_2: '/images/heo/2023f76570d2770c8e84801f7e107cd911b5073202.webp',
      color_2: '#8f55ba'
    },
    {
      title_1: 'illustrator',
      img_1: '/images/heo/20237359d71b45ab77829cee5972e36f8c30073902.webp',
      color_1: '#f29e39',
      title_2: 'CSS3',
      img_2: '/images/heo/20237c548846044a20dad68a13c0f0e1502f074602.webp',
      color_2: '#2c51db'
    },
    {
      title_1: 'JS',
      img_1: '/images/heo/2023786e7fc488f453d5fb2be760c96185c0075502.webp',
      color_1: '#f7cb4f',
      title_2: 'HTML',
      img_2: '/images/heo/202372b4d760fd8a497d442140c295655426070302.webp',
      color_2: '#e9572b'
    },
    {
      title_1: 'Git',
      img_1: '/images/heo/2023ffa5707c4e25b6beb3e6a3d286ede4c6071102.webp',
      color_1: '#df5b40',
      title_2: 'Rhino',
      img_2: '/images/heo/20231ca53fa0b09a3ff1df89acd7515e9516173302.webp',
      color_2: '#1f1f1f'
    }
  ],
```

</details>

![Untitled](/legacy/447da302a4673a35.png)

4. **左下角三个导航标签**用来跳到特定页面，可以在 [themes/heo/configs.js](https://github.com/notionnext-org/NotionNext/blob/b9f52f386c1a7110a15ba5bf005c8eccb190b1f3/themes/heo/config.js#L20-L23) 中修改：
![Untitled](/legacy/e35b224d4c228111.png)
```JavaScript
// 英雄区显示三个置顶分类
HERO_CATEGORY_1: { title: '必看精选', url: '/tag/必看精选' },
HERO_CATEGORY_2: { title: '热门文章', url: '/tag/热门文章' },
HERO_CATEGORY_3: { title: '实用教程', url: '/tag/实用教程' },
```
这三个按钮默认跳到的是**标签归档页**——也就是说，系统会自动把所有打了同一个标签的文章聚在一起。比如访问 `/tag/必看精选`，就会展示所有包含 `必看精选` 标签的文章：
![Untitled](/legacy/a6d453ad6ab998d3.png)
一篇文章在 Notion 里可以同时打多个标签。所以只要给某篇文章加上 `必看精选` 标签，它就会自动出现在 `/tag/必看精选` 这个聚合页里：
![Untitled](/legacy/9907a9bffcfe3c0c.png)

### 英雄区右侧
右侧顶部展示置顶横幅文案与跳转链接，配置位于 [themes/heo/config.js](https://github.com/notionnext-org/NotionNext/blob/b9f52f386c1a7110a15ba5bf005c8eccb190b1f3/themes/heo/config.js#L16-L18)：
![Untitled](/legacy/965acb63a2b281e2.png)
```JavaScript
HERO_TITLE_4: '新版上线',
HERO_TITLE_5: 'NotionNext4.0 轻松定制主题',
HERO_TITLE_LINK: 'https://tangly1024.com',
```

#### 推荐置顶文章
点击“更多推荐”后，这里最多会展示 6 篇置顶文章。默认只抓取带有“推荐”标签的内容，如果你不想手动打标签，把下面的配置留空 `''`，它就会自动按最近更新的文章来补齐。相关配置在 `themes/heo/config.js` 中：
```JavaScript
// 英雄区右侧推荐文章标签, 例如 [推荐] , 最多六篇文章; 若留空白''，则直接推荐最近更新文章
HERO_RECOMMEND_POST_TAG: '推荐',
```
![Untitled](/legacy/ae2293f3d11de6b8.png)

## 3. 文章列表区
![Untitled](/legacy/049f0c2a0fcb13e9.png)
1. **文章分类横幅**
![Untitled](/legacy/70e274e962db7a32.png)
这里列出你 Notion 数据库里的所有文章分类。和标签不同，一篇文章可以打多个标签，但只能归属一个主分类；在 Notion 的分类栏里直接输入新名字按回车就能新建分类：
![Untitled](/legacy/ca196d12d53b0565.png)
https://notion.so/signed/https%3A%2F%2Fs3-us-west-2.amazonaws.com%2Fsecure.notion-static.com%2F4ff9b53a-b204-4696-8d8c-b4c01bc05e50%2FUntitled.mp4?table=block&id=74bfbeea-9fb8-4208-9399-4b7034d14741

2. **个人资料卡牌欢迎语**
点击卡片上的欢迎语时会循环切换文案，配置在 [themes/heo/config.js](https://github.com/notionnext-org/NotionNext/blob/b9f52f386c1a7110a15ba5bf005c8eccb190b1f3/themes/heo/config.js#L26-L34)：
![Untitled](/legacy/9221764faff2cd6d.png)
```JavaScript
INFOCARD_GREETINGS: [
    '你好！我是',
    '🔍 分享与热心帮助',
    '🤝 专修交互与设计',
    '🏃 脚踏实地行动派',
    '🏠 智能家居小能手',
    '🤖️ 数码科技爱好者',
    '🧱 团队小组发动机'
  ],
```
`HEO_INFO_CARD_AVATAR_BLUR` 用于控制文章详情页右侧信息卡的头像样式。默认值为 `true`，保留原有的大尺寸模糊装饰头像；设为 `false` 时，文章页头像会与首页信息卡保持一致，显示为普通小头像。

`CONTACT_ORCID` 用于控制 HEO 信息卡中的 ORCID 按钮。填入完整的 ORCID 主页 URL 后，按钮会和现有的 GitHub 等社交按钮并排显示；留空则不渲染。

`HEO_INFO_CARD_ICON_ORCID` 可用于覆盖该按钮的 Font Awesome 图标类名，默认值为 `fab fa-orcid`。通常不需要改；如需自定义，可以在 Notion Config 中设置同名键，或直接修改 `themes/heo/config.js`。

`CONTACT_CSDN` 和 `CONTACT_JUEJIN` 分别对应 HEO 信息卡中的 CSDN、稀土掘金按钮，填入对应个人主页的完整 URL 后就会显示，留空时不会渲染。

`HEO_INFO_CARD_ICON_CSDN` 和 `HEO_INFO_CARD_ICON_JUEJIN` 可分别覆盖这两个按钮的图标类名，默认值为 `fab fa-csdn` 和 `fab fa-juejin`。

卡片下方的作者名称（示例中的 Tangly）统一在 `blog.config.js` 中配置。

3. **公告栏**
![Untitled](/legacy/ad1cf348d91ede21.png)
卡片中间展示的文字会直接读取你 Notion 数据库中类型为 `Notice` 的文章内容：
![Untitled](/legacy/03a6ffb7ae428bd9.png)

### 移动端-英雄区
在手机端屏幕较窄时，英雄区会自动做精简适配：
- 左侧只保留前两个导航标签（默认是“必看精选”和“热门文章”），第三个标签自动隐藏。
- 右侧默认展示带有“推荐”标签的 6 篇文章。
![Untitled](/legacy/ff98ba4d842a3d0d.png)

## 原文链接

https://docs.tangly1024.com/article/notionnext-heo
