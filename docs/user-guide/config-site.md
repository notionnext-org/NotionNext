# 如何配置站点
> 迁移自：[如何配置站点](https://docs.tangly1024.com/article/how-to-config-notion-next)
> 发布日期：2024-5-13
> 最后编辑：2026-5-2
> 原栏目：🛠 站点配置
> 标签：NotionNext
> 摘要：如何配置NotionNext站点

站点部署跑通之后，接下来就可以把它调整成适合自己的样子——比如换一套主题、改作者名和简介、挂上音乐组件、开启评论或调整字体。

NotionNext 把站点配置放在三个入口里，按生效优先级从高到低分别是：

1. 在 Notion 笔记的 Config 表中修改（改完不用动代码，优先级最高）
2. 在 Vercel 环境变量中添加配置（适合存放敏感 Key，也不容易和代码升级冲突）
3. 在 GitHub 仓库的配置文件中修改（直接改代码默认值）

下面按从简单到进阶的顺序展开说明。

## 新手先看：固定主题并关闭主题切换

如果你只是想把网站固定成 `simple` 主题，并去掉页面上的“切换主题”按钮，优先在 Notion Config 表里添加：

```text
THEME=simple
THEME_SWITCH=false
WIDGET_PET_SWITCH_THEME=false
```

如果你使用 Vercel 环境变量，则添加：

```text
NEXT_PUBLIC_THEME=simple
NEXT_PUBLIC_THEME_SWITCH=false
NEXT_PUBLIC_WIDGET_PET_SWITCH_THEME=false
```

改完后重新部署一次。若部署后仍然不是 `simple`，先检查 Notion Config 表里是否已有其它 `THEME` 配置；Notion Config 会覆盖 Vercel 环境变量和 GitHub 代码默认值。


## 1. 在 Notion 中修改

网站最基础的图标、标题、描述和顶部封面图，会直接读取你复制过来的 Notion 模板页面：

![Untitled](/legacy/f13022d184ee3a2d.png)
![图标①、标题②、描述③及封面图④ 分别对应站点的**作者头像**、**站点标题****站点描述**和**封面大图**。](/legacy/a3c865bb3bc262dd.png)

::: tip 版本演进说明
在 4.1 之前的版本（1.0 - 4.0）中，修改大部分配置都需要打开代码编辑器、登录 GitHub 或进入 Vercel 后台改环境变量。从 4.1 版本开始，NotionNext 支持直接在 Notion 里建一张 Config 配置表，以后开关功能或调整参数，在 Notion 里改表格就能同步生效。
:::


### 使用 Notion Config

::: tip 提示
在 Notion 里维护一张配置表，就能调整站点开关和各项参数，日常改配置基本不用再登录 GitHub、Vercel 或服务器。
:::


#### 如何使用？

在你最初复制的模板数据库里，包含了一篇 **type** 为 **Config** 的文档，里面有一张内置数据表格，结构如下：

![配置中心-Config](/legacy/c0a66c338d215735.png)
![配置中心的内置表格](/legacy/175d91ab905f2e22.png)


#### 配置中心使用说明

1. 仅 **V4.1.0** 及之后的版本支持该配置页面。

2. 这里的配置优先级最高，会覆盖 Vercel 环境变量以及仓库里 `blog.config.js` 的默认值。

3. 所有支持的配置项都可以在仓库的 `blog.config.js` 和各主题的 `config.js` 里查到。从 4.8.0 版本开始，为了避免 `blog.config.js` 过于庞大，不同模块的配置已经拆分到了 `/conf/xx.js` 中：
![image.png](/legacy/13a2b97c3617197f.png)
各类配置的参考路径：[https://github.com/notionnext-org/NotionNext/tree/main/conf](https://github.com/notionnext-org/NotionNext/tree/main/conf)
主题支持的配置内容参考路径：[https://github.com/notionnext-org/NotionNext/blob/main/themes/example/config.js](https://github.com/notionnext-org/NotionNext/blob/main/themes/example/config.js)

4. `NOTION_PAGE_ID` 是系统定位数据源的入口，需要在 Vercel 环境变量或代码里配置，不支持放在 Notion Config 文档里。

5. 配置表里已经预置了几个常用项，想加其他配置时，点击表格右上角的 `new` 或左侧加号 `+` 新增一行，填入对应的“配置名”和“配置值”即可：
![Untitled](/legacy/dfa8945c4ec07eff.png)

6. 建议优先补齐这三项基础信息：
- `AUTHOR`：作者名
- `LINK`：你的站点网址
- `CONTACT_EMAIL`：你的联系邮箱（更多社交与联系方式配置可参考：[https://github.com/notionnext-org/NotionNext/blob/main/conf/contact.config.js](https://github.com/notionnext-org/NotionNext/blob/main/conf/contact.config.js)）


#### 支持主题配置与复杂格式

绝大部分主题配置项都可以写进 `NOTION_CONFIG`。需要注意的一点是：如果某项配置在代码里是一个对象或数组（也就是带花括号 `{}` 或中括号 `[]` 的结构），放进 `NOTION_CONFIG` 时需要转成**双引号的 JSON 格式**，否则程序无法解析。例如 HEO 主题下的这四项配置：

```JavaScript
// 以下三种配置分别代表布尔、普通字符、对象、数组四种类型。
HEO_HOME_BANNER_ENABLE: true,
HEO_SITE_CREATE_TIME: '2024-05-09',
HEO_HERO_CATEGORY_1: { title: '必看精选', url: '/tag/必看精选' },
HEO_NOTICE_BAR: [
  { title: '欢迎来到我的博客', url: '/user-guide/intro' },
  { title: '访问文档中心获取更多帮助', url: '/user-guide/intro' }
],
```

放进 Notion Config 表格时，对象和数组需要写成标准的双引号 JSON 格式。配置后的效果可以参考示例表：

[CONFIG-TABLE | Notion](https://www.notion.so/tanghh/1e9b9ee182c6474782b55cd3a2e1c396?v=a573d986661d402aac46970d8f20c083&pvs=4)

Built with Notion, the all-in-one connected workspace with publishing capabilities.


### 如何把代码里的 Config 转成 JSON？

如果不确定怎么把 JavaScript 对象转成严格的双引号 JSON，可以直接让 AI 帮忙转换，或者用在线 JSON 格式化工具校验一下括号和引号是否成对。

![image.png](/legacy/0f62bc102d9f0c2e.png)


### 老用户升级

- **2024 年及之后复制模板的新用户**：数据库里已经自带了这个配置页面，直接用即可。
- **2023 年及以前的老用户**：可以从下面链接里复制《配置中心》文档，粘贴到自己的 Notion 数据库中即可启用 Notion Config 功能：

[Notion – The all-in-one workspace for your notes, tasks, wikis, and databases.](https://www.notion.so/tanghh/02ab3b8678004aa69e9e415905ef32a5)

A new tool that blends your everyday work apps into one. It's the all-in-one workspace for you and your team

操作方法：鼠标移到该文档左侧的六个点图标上选中它，按 `Ctrl+C` 复制，再切回你的 Notion 模板页面按 `Ctrl+V` 粘贴即可。

![Untitled](/legacy/8551ccd7c1216e06.png)


## 2. 在 GitHub 修改代码

::: tip 说明
站点的大部分配置项都集中在仓库的 [blog.config.js](https://github.com/notionnext-org/NotionNext/blob/main/blog.config.js) 以及 `conf/` 目录下的各模块配置文件中。你在 GitHub 修改并保存后，Vercel 会自动拉取最新代码重新部署。

不过如果你使用的是 4.1 之后的版本，更建议优先在 Notion Config 里维护配置，这样后续同步官方代码升级时不容易发生冲突。
:::

修改方法：在自己的 GitHub 仓库里找到目标配置文件，点击右上角的铅笔图标进入编辑模式即可修改参数：

![Untitled](/legacy/5f24f0f166a05643.png)

::: tip 部署结果说明
每次提交代码修改，Vercel 都会新建一条部署任务并生成预览地址：
- **构建成功**：你的正式域名会自动切换到最新版本。
- **构建失败**：比如不小心漏了引号、逗号导致语法报错，这次部署会中止，线上正在运行的旧版网站**不会受影响**。你可以打开部署日志定位具体报错行。

<details>
<summary>附：如何查看和截取部署日志</summary>

如果自己看不出报错原因，可以把完整日志截图发给[社区群友](/user-guide/help/feedback)一起排查：
1. 在 Vercel 项目后台的 Deployments 列表里找到失败的那条部署记录并点进去：
![Untitled](/legacy/8b4050dd2f9d0b67.png)
2. 展开 Building 阶段的错误日志，尽量截取完整报错信息：
![Untitled](/legacy/665f2e790c2ff248.png)

</details>
:::


#### 修改示例

> 示例一：修改网站默认作者名

- 修改前
```JavaScript
AUTHOR: process.env.NEXT_PUBLIC_AUTHOR || 'NotionNext', // 修改前 作者 NotionNext
```

- 修改后
```JavaScript
AUTHOR: process.env.NEXT_PUBLIC_AUTHOR || 'momo', // 修改后 作者 momo
```

> 示例二：修改当前网站的网址

- 修改前
```JavaScript
LINK: process.env.NEXT_PUBLIC_LINK || '/user-guide/intro', // 修改前网址
```

- 修改后
```JavaScript
LINK: process.env.NEXT_PUBLIC_LINK || 'https://qq.com', // 修改后
```
::: tip 提示
建议把 `LINK` 改成你自己的实际站点域名，否则文章分享链接和版权声明里的跳转地址会指向默认值。
:::


## 3. 在环境变量中配置

除了直接改 `blog.config.js`，也可以在 Vercel 后台添加环境变量（可以理解为在服务器运行环境里注入一组“外部参数”）。这样做的好处是不需要动仓库代码，后续拉取官方更新时不容易产生代码冲突；而且像第三方插件密钥这类敏感信息，放在环境变量里也更安全。

::: tip 配置优先级顺序
改完配置如果发现没生效，可以按这个优先级从高到低排查：
**Notion Config** ＞ **环境变量** ＞ **代码配置文件默认值**。
:::


#### 内置主题名称一览（与仓库同步）

`NEXT_PUBLIC_THEME` / `THEME` 的取值需与仓库 `[themes/](https://github.com/notionnext-org/NotionNext/tree/main/themes)` 下的**文件夹名**一致（`next.config.js` 会在构建时扫描该目录）。以当前 **main** 分支为例，内置主题包括：**claude**、**commerce**、**example**、**fukasawa**、**fuwari**、**game**、**gitbook**、**heo**、**hexo**、**landing**、**magzine**、**matery**、**medium**、**movie**、**nav**、**next**、**nobelium**、**opc**、**photo**、**plog**、**proxio**、**simple**、**starter**、**typography**。

- **默认**一般为 **simple**；与 `blog.config.js` 中 `THEME` 的写法保持一致即可。

- **example** 多为主题/配置的参考示例，生产站点更常选用 simple、hexo、heo、fuwari、claude 等其它主题。

- 文件夹名为 **magzine**（与英文 magazine 拼写不同，请勿写错）。

- 各主题个性化选项与预览方式见文档 [《⭐️主题配置》](/user-guide/themes/overview)；若你本地或 fork 的 `themes/` 与官方不一致，以实际目录为准。

- 在 `blog.config.js` 文件中可以看到类似 `process.env.NEXT_PUBLIC_THEME` 的格式，这说明该参数支持在 Vercel 中用环境变量覆盖。默认主题为 `simple`；若需在页面上显示主题切换菜单，可在仓库 `conf/widget.config.js` 中配置 `THEME_SWITCH`（可选用环境变量 `NEXT_PUBLIC_THEME_SWITCH`）。
```JavaScript
NOTION_PAGE_ID: process.env.NOTION_PAGE_ID || '02ab3b8678004aa69e9e415905ef32a5',
THEME: process.env.NEXT_PUBLIC_THEME || 'simple', // 默认主题（与仓库 blog.config.js 一致）
LINK: process.env.NEXT_PUBLIC_LINK || '/user-guide/intro', // 站点域名
```

- 读取顺序上，环境变量会优先于代码文件里的默认值生效。

<details>
<summary>Vercel 环境变量如何操作（点击展开步骤）</summary>

1. 进入项目主页，点击 `Settings`，在左侧菜单选择 `Environment Variables`：
![Untitled](/legacy/42709cbcd16f30f9.png)
2. 找到 `Settings → Environment Variables` 面板：
![Untitled](/legacy/85bd32320336be3a.png)
3. 在 `Key` 中填写环境变量名，在 `Value` 中填写配置值，然后保存：
![4DA432EF-AC19-46EA-AF59-DD0BC45C6483.jpeg](/legacy/604775d846955850.jpg)
4. 环境变量保存后不会立刻作用于已上线版本，需要切到顶部 `Deployments` 标签，对最新一条记录点击 `Redeploy` 重新部署一次：
![Untitled](/legacy/964e0c08eaa8c73f.png)

### 如何知道环境变量的 Key 叫什么？
打开 [blog.config.js](https://github.com/notionnext-org/NotionNext/blob/main/blog.config.js)，可以看到配置项里常见 `process.env.NEXT_PUBLIC_THEME` 这样的写法，其中 `process.env.` 后面的 `NEXT_PUBLIC_THEME` 就是环境变量的 Key。
```JavaScript
THEME: process.env.NEXT_PUBLIC_THEME || 'simple', // 默认主题
```
如果想把主题切换成 hexo，就在环境变量里新增 `NEXT_PUBLIC_THEME` 并把值设为 `hexo`。

#### 示例 2：配置联系邮箱
在 `blog.config.js` 中，联系邮箱的配置行如下：
```JavaScript
CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL || ''  // 填写邮箱地址
```
如果直接改代码，会写成：
```JavaScript
CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL || '123456@qq.com'  // 填写邮箱地址
```
如果不想改代码文件，只通过环境变量配置，那么在后台添加 `NEXT_PUBLIC_CONTACT_EMAIL` 即可。

</details>


### VPS 本地部署如何操作环境变量

如果你不是用 Vercel 托管，而是部署在自己的服务器上，可以直接在项目根目录的 `.env.local` 文件里写入这些环境变量：

```JavaScript
# 环境变量 @see https://www.nextjs.cn/docs/basic-features/environment-variables
NOTION_PAGE_ID=xxxxxxxx
NEXT_PUBLIC_THEME=simple
NEXT_PUBLIC_LINK=http://xxx.com
```


## 4. 不同主题的个性化配置

每个主题都有一套自己专属的界面参数，比如 Hexo 主题首页那句打字机欢迎语：

> hi，我是一个程序员

这类主题专属字段该怎么改、支持哪些参数，可以到对应的主题文档里对照查看：[《⭐️主题配置》](/user-guide/themes/overview)

## 原文链接

https://docs.tangly1024.com/article/how-to-config-notion-next
