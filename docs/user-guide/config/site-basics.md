# 基础信息
> 迁移自：[基础信息](https://docs.tangly1024.com/article/notion-next-guide)
> 发布日期：2023-2-10
> 最后编辑：2024-10-30
> 原栏目：🛠 站点配置
> 标签：NotionNext
> 摘要：介绍NotionNext的所有功能和常见问题说明

## 前言

站点成功部署跑起来之后，第一步通常是把“你是谁、网站叫什么、大家怎么找到你”这些基本信息补齐。这一页把日常最常调整的基础配置集中到了一起，你可以按需对照修改。

::: tip 提示
如果还没有部署自己的 NotionNext 站点，可以先按这份教程把基础环境搭起来：[/user-guide/intro](/user-guide/intro)
:::


## 配置说明


### 1. 站点信息

作者昵称、个人简介、站点域名、SEO 关键词以及建站年份，统一放在根目录的 [blog.config.js](https://github.com/notionnext-org/NotionNext/blob/fd29df3b26211aad04a9e6462cae038d7006e826/blog.config.js#L20-L34) 中，直接修改对应字段即可：

```JavaScript
AUTHOR: process.env.NEXT_PUBLIC_AUTHOR || 'NotionNext', // 您的昵称 例如 tangly1024
BIO: process.env.NEXT_PUBLIC_BIO || '一个普通的干饭人🍚', // 作者简介
LINK: process.env.NEXT_PUBLIC_LINK || '/user-guide/intro', // 网站地址
KEYWORDS: process.env.NEXT_PUBLIC_KEYWORD || 'Notion, 博客', // 网站关键词 英文逗号隔开
SINCE: process.env.NEXT_SINCE || 2021, // 建站年份
```

::: tip 提示
如果你想直接在 Notion 表格里在线改配置，而不想每次动代码仓库，可以先看上一篇《[配置入门](/user-guide/config-site)》。
:::

把社交主页链接填进去之后，Hexo、Next 等主题的侧边栏就会自动渲染出一排联系方式图标：

```JavaScript
// 社交链接，不需要可留空白，例如 CONTACT_WEIBO:''
CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL || '', // 邮箱地址 例如mail@tangly1024.com
CONTACT_WEIBO: process.env.NEXT_PUBLIC_CONTACT_WEIBO || '', // 你的微博个人主页
CONTACT_TWITTER: process.env.NEXT_PUBLIC_CONTACT_TWITTER || '', // 你的twitter个人主页
CONTACT_GITHUB: process.env.NEXT_PUBLIC_CONTACT_GITHUB || '', // 你的github个人主页 例如 https://github.com/tangly1024
CONTACT_TELEGRAM: process.env.NEXT_PUBLIC_CONTACT_TELEGRAM || '', // 你的telegram 地址 例如 https://t.me/tangly_1024
CONTACT_LINKEDIN: process.env.NEXT_PUBLIC_CONTACT_LINKEDIN || '', // 你的linkedIn 首页
CONTACT_INSTAGRAM: process.env.NEXT_PUBLIC_CONTACT_INSTAGRAM || '', // 您的instagram地址
CONTACT_BILIBILI: process.env.NEXT_PUBLIC_CONTACT_BILIBILI || '', // B站主页
CONTACT_YOUTUBE: process.env.NEXT_PUBLIC_CONTACT_YOUTUBE || '', // Youtube主页
```

比如下图里只填了 GitHub、Telegram 和邮箱这三项（最后一个是站内默认的 RSS 订阅图标）；如果后续补上 `CONTACT_BILIBILI`，这里就会自动多出一个 B 站图标：

![Untitled](/legacy/14e6e6a034876e68.png)


#### 分享功能

别小看 `LINK` 这项配置——它不只是展示用，文章底部的分享链接、RSS 订阅（Feed）以及给搜索引擎看的站点地图（Sitemap）都会读取它。如果这里没填你自己的正式域名，分享出来的链接就会带着默认地址：

```JavaScript
LINK: process.env.NEXT_PUBLIC_LINK || '/user-guide/intro', // 网站地址
```

![Untitled](/legacy/476ef048a1f71931.png)


#### 自定义社交图标按钮

如果想在 Hexo 主题里增删或替换社交图标，可以去 [SocialButton.js](https://github.com/notionnext-org/NotionNext/blob/main/themes/hexo/components/SocialButton.js) 里调整。图标使用的是 Font Awesome 图标库，比如 GitHub 对应 `fab fa-github`，其他免费图标名可以在 [fontawesome](https://fontawesome.com/search?o=r&m=free) 搜到：

```JavaScript
return &lt;div className='w-full justify-center flex-wrap flex'&gt;
    &lt;div className='space-x-3 text-xl text-gray-600 dark:text-gray-300 '&gt;
      {BLOG.CONTACT_GITHUB && &lt;a target='_blank' rel='noreferrer' title={'github'} href={BLOG.CONTACT_GITHUB} &gt;
        &lt;i className='transform hover:scale-125 duration-150 fab fa-github dark:hover:text-indigo-400 hover:text-indigo-600'/&gt;
      &lt;/a&gt;}
      {BLOG.CONTACT_TWITTER && &lt;a target='_blank' rel='noreferrer' title={'twitter'} href={BLOG.CONTACT_TWITTER} &gt;
        &lt;i className='transform hover:scale-125 duration-150 fab fa-twitter dark:hover:text-indigo-400 hover:text-indigo-600'/&gt;
      &lt;/a&gt;}
      {BLOG.CONTACT_TELEGRAM && &lt;a target='_blank' rel='noreferrer' href={BLOG.CONTACT_TELEGRAM} title={'telegram'} &gt;
        &lt;i className='transform hover:scale-125 duration-150 fab fa-telegram dark:hover:text-indigo-400 hover:text-indigo-600'/&gt;
      &lt;/a&gt;}
      {BLOG.CONTACT_LINKEDIN && &lt;a target='_blank' rel='noreferrer' href={BLOG.CONTACT_LINKEDIN} title={'linkIn'} &gt;
        &lt;i className='transform hover:scale-125 duration-150 fab fa-linkedin dark:hover:text-indigo-400 hover:text-indigo-600'/&gt;
      &lt;/a&gt;}
      {BLOG.CONTACT_WEIBO && &lt;a target='_blank' rel='noreferrer' title={'weibo'} href={BLOG.CONTACT_WEIBO} &gt;
        &lt;i className='transform hover:scale-125 duration-150 fab fa-weibo dark:hover:text-indigo-400 hover:text-indigo-600'/&gt;
      &lt;/a&gt;}
      {BLOG.CONTACT_INSTAGRAM && &lt;a target='_blank' rel='noreferrer' title={'instagram'} href={BLOG.CONTACT_INSTAGRAM} &gt;
        &lt;i className='transform hover:scale-125 duration-150 fab fa-instagram dark:hover:text-indigo-400 hover:text-indigo-600'/&gt;
      &lt;/a&gt;}
      {BLOG.CONTACT_EMAIL && &lt;a target='_blank' rel='noreferrer' title={'email'} href={`mailto:${BLOG.CONTACT_EMAIL}`} &gt;
        &lt;i className='transform hover:scale-125 duration-150 fas fa-envelope dark:hover:text-indigo-400 hover:text-indigo-600'/&gt;
      &lt;/a&gt;}
      {BLOG.ENABLE_RSS && &lt;a target='_blank' rel='noreferrer' title={'RSS'} href={'/feed'} &gt;
        &lt;i className='transform hover:scale-125 duration-150 fas fa-rss dark:hover:text-indigo-400 hover:text-indigo-600'/&gt;
      &lt;/a&gt;}
    &lt;/div&gt;
  &lt;/div&gt;
```


#### 站点多语言

修改 `blog.config.js` 里的 `LANG` 就能切换全站的默认界面语言：

```JavaScript
LANG: 'zh-CN', // e.g 'zh-CN','en-US'  see /lib/lang.js for more.
```

::: tip 提示
目前已支持的语言包括 `en-US`、`zh-CN`、`zh-HK`、`zh-TW`、`fr-FR`、`tr-TR`、`ja-JP`；如果你熟悉其他语种，也欢迎向仓库发起 PR 补充翻译。
想先看效果的话，可以直接在站点链接后面拼上语言参数在线预览：
例如：[https://preview.tangly1024.com/?lang=en-US](https://preview.tangly1024.com/?lang=en-US)
:::


#### 浏览器站点图标

想把浏览器标签页上的默认小图标换成自己的 Logo，只需替换 `/public` 目录下的 `favicon.ico` 文件即可：

![Untitled](/legacy/70cb442041bca1b8.png)
![Untitled](/legacy/98ee5763e2255880.png)

<details>
<summary>❓如何制作您的icon（点击展开说明）</summary>

[favicon制作](https://tool.lu/favicon/)

打开上面的在线工具，上传一张方形图片就能生成 ICO 图标文件；分辨率按需要选即可，我这里选的是 48x48：
![Untitled](/legacy/5f22d262cf0ac60f.png)
下载到本地后，记得把文件名重命名为 `favicon.ico`。

</details>

<details>
<summary>❓如何在Github中替换文件 (点击展开说明)</summary>

  1. 在你的 GitHub 仓库里点击进入 `public` 目录：
![Untitled](/legacy/911efecc29ff8950.png)
  2. 点击右上角 **Add file**，在下拉菜单中选择 **Upload files**：
![Untitled](/legacy/2a8c17fffffea819.png)
  3. 在上传页面点击 **choose your files**，选中准备好的图标文件：
![Untitled](/legacy/046d39aa2b5868a2.png)
::: tip 常见踩坑
上传前先确认文件名已经是小写的 `favicon.ico`，否则浏览器不会自动识别。
![Untitled](/legacy/377bc212bc6fe1e3.png)
**✅** 最后点击 `Commit changes` 提交这次替换，等部署平台重新构建即可生效。
:::

</details>


### 4. 自定义样式、自定义脚本

如果想在不改主题源码的前提下微调页面样式或加一段统计脚本，NotionNext 提供了两种引入 CSS 和 JS 的方式：

- **方式一：引入外部文件**
在 [blog.config.js](https://github.com/notionnext-org/NotionNext/blob/main/blog.config.js#L34-L35) 中配置 `CUSTOM_EXTERNAL_JS` 和 `CUSTOM_EXTERNAL_CSS` 即可：
```Bash
// 自定义外部脚本，外部样式
CUSTOM_EXTERNAL_JS: [''], // e.g. ['http://xx.com/script.js','http://xx.com/script.js']
CUSTOM_EXTERNAL_CSS: [''], // e.g. ['http://xx.com/style.css','http://xx.com/style.css']
```

- **方式二：编辑本地自定义文件**
  - [/public/css/custom.css](https://github.com/notionnext-org/NotionNext/blob/main/public/css/custom.css)：直接写你想覆盖的全局样式。
  - [/public/js/custom.js](https://github.com/notionnext-org/NotionNext/blob/main/public/js/custom.js)：这里面的脚本会被自动引入到页面中。
  - 各个主题也有对应的样式文件，例如 `/public/css/theme-hexo.css`。

::: info 延伸阅读
如果只是加几行 CSS/JS 还是满足不了你的想法，可以参考《[NotionNext二次开发手册](/user-guide/development/getting-started)》直接动手改组件。
:::


### 5. 文章路径

Notion 数据库里主要支持 `Post` 和 `Page` 两种页面类型：`Post` 是普通博文，会出现在首页和博客列表里；`Page` 则是像“关于我”“友链”这样的独立单页，不会混进文章时间线。

每篇博文的默认访问地址是 `http://[域名]/article/[slug]`。其中 `slug`（可以理解成链接末尾的“短别名”）默认取自 Notion 页面的 ID，你也可以在 Notion 表格的 `slug` 列里手动指定成好记的英文单词。

如果不喜欢链接中间固定带一个 `article` 目录，可以在配置文件里修改 `POST_URL_PREFIX`：

```JavaScript
POST_URL_PREFIX: process.env.NEXT_PUBLIC_POST_URL_PREFIX || 'article', // POST类型文章的默认路径前缀，例如默认POST类型的路径是  /article/[slug]
```

::: tip 提示
举两个常见改法：

  - 设为`空字符串`，文章路径就会变成直接跟在域名后面 `http://[域名]/[slug]`：
```JavaScript
POST_URL_PREFIX: '',
```
  - 设为 `post`，文章路径就会变成 `http://[域名]/post/[slug]`：
```JavaScript
POST_URL_PREFIX: 'post',
```
:::


### 6. Notion字段名自定义

NotionNext 的默认模板表头都是英文（如 `title`、`tags`、`category`）。如果你更习惯用全中文的 Notion 数据库表头和状态选项，可以通过修改下面这组映射关系来对应：

```JavaScript
// 自定义配置notion数据库字段名
NOTION_PROPERTY_NAME: {
  password: process.env.NEXT_PUBLIC_NOTION_PROPERTY_PASSWORD || 'password',
  type: process.env.NEXT_PUBLIC_NOTION_PROPERTY_TYPE || 'type', // 文章类型，
  type_post: process.env.NEXT_PUBLIC_NOTION_PROPERTY_TYPE_POST || 'Post', // 当type文章类型与此值相同时，为博文。
  type_page: process.env.NEXT_PUBLIC_NOTION_PROPERTY_TYPE_PAGE || 'Page', // 当type文章类型与此值相同时，为单页。
  type_notice: process.env.NEXT_PUBLIC_NOTION_PROPERTY_TYPE_NOTICE || 'Notice', // 当type文章类型与此值相同时，为公告。
  title: process.env.NEXT_PUBLIC_NOTION_PROPERTY_TITLE || 'title', // 文章标题
  status: process.env.NEXT_PUBLIC_NOTION_PROPERTY_STATUS || 'status',
  status_publish: process.env.NEXT_PUBLIC_NOTION_PROPERTY_STATUS_PUBLISH || 'Published', // 当status状态值与此相同时为发布，可以为中文
  status_invisible: process.env.NEXT_PUBLIC_NOTION_PROPERTY_STATUS_INVISIBLE || 'Invisible', // 当status状态值与此相同时为隐藏发布，可以为中文 ， 除此之外其他页面状态不会显示在博客上
  summary: process.env.NEXT_PUBLIC_NOTION_PROPERTY_SUMMARY || 'summary',
  slug: process.env.NEXT_PUBLIC_NOTION_PROPERTY_SLUG || 'slug',
  category: process.env.NEXT_PUBLIC_NOTION_PROPERTY_CATEGORY || 'category',
  date: process.env.NEXT_PUBLIC_NOTION_PROPERTY_DATE || 'date',
  tags: process.env.NEXT_PUBLIC_NOTION_PROPERTY_TAGS || 'tags',
  icon: process.env.NEXT_PUBLIC_NOTION_PROPERTY_ICON || 'icon'
},
```


### 7. 自定义菜单（二级菜单）

从 V3.13.0 版本开始，所有主题都支持在 Notion 里灵活配置自定义导航和二级下拉菜单，效果如下：

![Untitled](/legacy/42a7b429ece3fac3.png)
![Untitled](/legacy/3dcebd91bf05a17a.png)

具体配置步骤可以直接看这篇专门的教程：

[NotionNext二级菜单使用说明 | TANGLY’s BLOG](/user-guide/menu-secondary)


### 8. 伪静态

::: tip 提示
NotionNext 基于 Next.js 开发，访客打开页面时拿到的**本来就是静态渲染好的页面**。
:::

为了既保证打开速度、又不用每次有人访问都去请求 Notion 接口，系统会给页面设一个“缓存保鲜期”——在 `NEXT_REVALIDATE_SECOND` 设定的秒数内直接返回缓存，超过时间后再在后台向 Notion 同步最新内容。

另外，如果你习惯让网址看起来更像传统静态网页，把 `PSEUDO_STATIC` 改成 `true`，所有文章链接末尾就会自动加上 `.html` 后缀：

```JavaScript
PSEUDO_STATIC: false, // 伪静态路径，开启后所有文章URL都以 .html 结尾。
NEXT_REVALIDATE_SECOND: process.env.NEXT_PUBLIC_REVALIDATE_SECOND || 5, // 更新内容缓存间隔 单位(秒)；即每个页面有5秒的纯静态期、此期间无论多少次访问都不会抓取notion数据；调大该值有助于节省Vercel资源、同时提升访问速率，但也会使文章更新有延迟。
```


### 9. 其它样式

<details>
<summary>备案: 域名备案、公安备案</summary>

如果站点域名已备案，建议直接在 `Notion_Config` 中添加这两项配置：
```YAML
BEI_AN: process.env.NEXT_PUBLIC_BEI_AN || '', // 备案号 闽ICP备XXXXXXX
BEI_AN_GONGAN: '' , // 添加公安备案 京公网安备 xxxxx号
```
公安备案的页脚展示效果如下：
![image.png](/legacy/ee4f784543d7254b.png)

</details>

<details>
<summary>博客列表展现形式</summary>

你可以按自己的阅读习惯调整列表页的翻页方式、每页篇数，以及是否直接在列表里展开文章摘要/预览内容：
```JavaScript
POST_LIST_STYLE: 'page', // ['page','scroll'] 文章列表样式:页码分页、单页滚动加载
POST_LIST_PREVIEW: process.env.NEXT_PUBLIC_POST_PREVIEW || 'false', //  是否在列表加载文章预览
POSTS_PER_PAGE: 12, // post counts per page
```

</details>

<details>
<summary>博客列表排序</summary>

```JavaScript
POSTS_SORT_BY: 'notion', // 排序方式 'date'按时间,'notion'由notion控制
```

</details>

<details>
<summary>代码渲染样式</summary>

```JavaScript
// PrismJs 代码相关
PRISM_JS_AUTO_LOADER: 'https://npm.elemecdn.com/prismjs@1.29.0/plugins/autoloader/prism-autoloader.min.js',
PRISM_JS_PATH: 'https://npm.elemecdn.com/prismjs@1.29.0/components/',
PRISM_THEME_PATH: 'https://npm.elemecdn.com/prism-themes/themes/prism-a11y-dark.min.css', // 代码样式主题 更多参考 https://github.com/PrismJS/prism-themes
CODE_MAC_BAR: true, // 代码左上角显示mac的红黄绿图标
CODE_LINE_NUMBERS: process.env.NEXT_PUBLIC_CODE_LINE_NUMBERS || 'false', // 是否显示行号
```
- 修改 `PRISM_THEME_PATH` 可以更换代码高亮配色，可选主题参考 [prism-themes](https://github.com/PrismJS/prism-themes)。
- 修改 `CODE_MAC_BAR` 可以控制代码块左上角是否显示类似 Mac 窗口的红黄绿三点装饰。
- 把 `CODE_LINE_NUMBERS` 设为 `true` 会在代码左侧显示行号（注意：开启行号后，过长的代码会自动换行而不支持横向滚动）。
![Untitled](/legacy/a81b21150381dc24.png)

</details>

<details>
<summary>左右布局颠倒</summary>

Hexo 等主题默认是“文章在左、个人信息侧栏在右”。如果更习惯把侧栏放左边，把 `LAYOUT_SIDEBAR_REVERSE` 改为 `true` 即可对调：
```JavaScript
// 侧栏布局 是否反转(左变右,右变左) 已支持主题: hexo next medium fukasawa example
LAYOUT_SIDEBAR_REVERSE: false,
```

</details>

<details>
<summary>鼠标点击特效</summary>

```JavaScript
// 鼠标点击烟花特效
FIREWORKS: process.env.NEXT_PUBLIC_FIREWORKS || false, // 开关
// 烟花色彩，感谢 https://github.com/Vixcity 提交的色彩
FIREWORKS_COLOR: ['255, 20, 97', '24, 255, 146', '90, 135, 255', '251, 243, 140'],
```

</details>

<details>
<summary>动态背景特效</summary>

```JavaScript
// 樱花飘落特效
SAKURA: process.env.NEXT_PUBLIC_SAKURA || false, // 开关

// 漂浮线段特效
NEST: process.env.NEXT_PUBLIC_NEST || false, // 开关

// 动态彩带特效
FLUTTERINGRIBBON: process.env.NEXT_PUBLIC_FLUTTERINGRIBBON || false, // 开关
// 静态彩带特效
RIBBON: process.env.NEXT_PUBLIC_RIBBON || false, // 开关

// 星空雨特效 黑夜模式才会生效
STARRY_SKY: process.env.NEXT_PUBLIC_STARRY_SKY || false, // 开关
```

</details>


## Notion 隐私安全

很多朋友会担心把 Notion 数据库分享出来安不安全。默认开启“公开共享”时，其他人对你的 Notion 页面只有查看权限，无法修改或删除内容（除非你自己手动打开了允许编辑或评论）。

如果你希望连源 Notion 页面也不对外暴露，还可以直接关闭 Notion 页面公开共享，改用 Notion 的 [access_token](https://github.com/notionnext-org/NotionNext/issues/116#issuecomment-1081260413) 授权读取数据。

![Untitled](/legacy/e39a99d8b73be154.png)

## 原文链接

https://docs.tangly1024.com/article/notion-next-guide
