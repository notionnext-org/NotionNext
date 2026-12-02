# Magzine主题
> 迁移自：[Magzine主题](https://docs.tangly1024.com/article/notion-next-magzine)
> 发布日期：2024-9-14
> 最后编辑：2024-9-14
> 原栏目：⭐ 主题参数


## 主题预览

![Magazine 主题预览](/images/themes-preview/magzine.webp)

::: tip 提示
新主题，需要升级到V4.7.1之后的版本才能使用
:::

::: tip 4.10.10 更新
文章页广告与右侧栏间距已恢复，升级到 `4.10.10` 后同步最新代码并重新部署即可，无需新增配置。
:::

![桌面端](/legacy/e5089e1db6109fc0.png)
![移动端](/legacy/aa0f0b759ff50dec.png)


## 首页说明

如果说 HEO 走的是丰富卡片流，Magzine 走的则是简约、扁平、像电子杂志一样的栏目化路线。首页直接把文章按分类和重点区块铺开，展示逻辑很清晰。

**适用场景与选型建议**：如果你的博客偏重专栏写作、资讯整理，或者文章分类明确，希望访客像翻杂志目录一样按栏目找内容，Magzine 会非常契合。

### 首屏重点推荐区

1. Notion 中的第一篇文章会作为置顶，放大展示在左上角最显眼的位置。

2. 右侧上方是一个宣传位，可以配置标语和跳转按钮；配置项在 `config.js` 中，也可以配合 `NOTION_CONFIG` 直接在 Notion 里修改。

3. 右侧下方展示的是 Notion 中排在第二和第三位的文章。

![image.png](/legacy/68eb43ec152ffbce.png)


### 最新文章栏目

除了首屏已经展示的文章，Notion 中排名靠前的其余文章会依次排在这里，最多展示 4 篇。点击“查看全部”会跳转到归档页面，方便按发布时间浏览所有文章。


### 分类栏目

这里把所有文章按分类分组，一行对应一个分类；点击“全部”即可进入该分类下的完整文章列表。

![image.png](/legacy/57e778fec3f55d49.png)


### 推荐文章

这个区块默认标题是“推荐文章”，会自动抓取标签里包含“推荐”的文章。标题文案和匹配的标签都可以按需替换，配置项就在 `config.js` 里。

比如你可以把标题改成“热门文章”，再把匹配标签改成读取 Notion 中带有 `hot` 标签的文章。

![image.png](/legacy/7f77dc58f53fb13e.png)


### 公告

公告内容在 Notion 中将文章类型设为 `Notice` 即可。目前公告区域的绿色背景暂未开放配置项修改，如果和你的站点配色不搭，可以通过自定义 CSS 微调。

![image.png](/legacy/a664d6044de7702f.png)


### 页脚

深色背景的页脚分为左右两块：左侧显示作者信息和网站标题，右侧是分组排列的自定义导航菜单（比如友情链接、常用入口都可以放在这里），每组顶部显示分组名，下方列出跳转链接。具体配置格式在后面会展开说明。


## 文章详情页面说明

点进文章后，首屏从上往下依次展示分类标签、标题、摘要和封面图，阅读聚焦度很高。

![image.png](/legacy/fa619a4ca6096f49.png)

继续往下滚动，第二屏中间是正文，左侧固定着文章目录，右侧上方显示发布时间，中间列出最近更新的文章（注意这里是按最后修改时间排序，而不是创建时间）。

![image.png](/legacy/4889139d65984b9e.png)

再往下滚，会看到分类导航和交流卡片；交流卡片的文案和跳转链接同样可以在 `config.js` 里调整。

![image.png](/legacy/ec1f8d1081abc341.png)

页面最下方是一个宣传栏：左侧显示站点封面图，右侧展示的内容与首页右上角的宣传位保持一致。

![image.png](/legacy/1a03465abe8b4d24.png)


## 配置部分

在 `/themes/magzine/config.js` 中可以找到该主题支持的所有配置，常用项和改法如下：

### Magzine 主题调色

如果默认的米白纸张底色不是你想要的，Magzine 也把背景和滚动条颜色抽成了配置变量，直接覆盖即可：

```js
MAGZINE_COLOR_BG: '#f6f6f1',
MAGZINE_COLOR_SCROLLBAR: '#4e4e4e'
```

主题工具中的调色板会展示当前值，并可直接复制配置项到 Notion Config。

<details>
<summary>主题支持配置的相关代码，点击展开：</summary>

```JavaScript
const CONFIG = {
  MAGZINE_COLOR_BG: '#f6f6f1',
  MAGZINE_COLOR_SCROLLBAR: '#4e4e4e',

  // 首屏信息栏按钮文字
  MAGZINE_HOME_BANNER_ENABLE: true, // 首屏右上角的宣传位是否开启
  MAGZINE_HOME_BUTTON: true,
  MAGZINE_HOME_BUTTON_URL: '/about',
  MAGZINE_HOME_BUTTON_TEXT: '了解更多',
  MAGZINE_HOME_TITLE: '立即开创您的在线业务。完全免费。',
  MAGZINE_HOME_DESCRIPTION:
    '借助NotionNext，获得助您开创、经营和扩展业务所需的全部工具和帮助。',
  MAGZINE_HOME_TIPS: 'AI时代来临，这是属于超级个体的狂欢盛宴！',

  // 首页按照分类展示的文章列表组件，这里可以设置要屏蔽的分类
  MAGZINE_HOME_HIDDEN_CATEGORY: '分享杂文', //不希望在首页展示的文章分类，用英文逗号隔开

  // 首页底部推荐文章标签, 例如 [推荐] , 最多六篇文章; 若留空白''，则推荐最近更新文章
  MAGZINE_RECOMMEND_POST_TAG: '推荐',
  MAGZINE_RECOMMEND_POST_COUNT: 6,
  MAGZINE_RECOMMEND_POST_TITLE: '推荐文章',
  MAGZINE_RECOMMEND_POST_SORT_BY_UPDATE_TIME: false, // 推荐文章排序，为`true`时将强制按最后修改时间倒序

  // Style
  MAGZINE_RIGHT_PANEL_DARK: process.env.NEXT_PUBLIC_MAGZINE_RIGHT_DARK || false, // 右侧面板深色模式

  MAGZINE_POST_LIST_COVER: true, // 文章列表显示图片封面
  MAGZINE_POST_LIST_PREVIEW: true, // 列表显示文章预览
  MAGZINE_POST_LIST_CATEGORY: true, // 列表显示文章分类
  MAGZINE_POST_LIST_TAG: true, // 列表显示文章标签

  MAGZINE_POST_DETAIL_CATEGORY: true, // 文章显示分类
  MAGZINE_POST_DETAIL_TAG: true, // 文章显示标签

  // 文章页面联系卡
  MAGZINE_SOCIAL_CARD: true, // 是否显示右侧，点击加入社群按钮
  MAGZINE_SOCIAL_CARD_TITLE_1: '交流频道',
  MAGZINE_SOCIAL_CARD_TITLE_2: '加入社群讨论分享',
  MAGZINE_SOCIAL_CARD_TITLE_3: '点击加入社群',
  MAGZINE_SOCIAL_CARD_URL: '/user-guide/help/community',

  // 页脚菜单 结构是 [分组,分组,分组] ，分组对象内容是： {name:'标题',menus:[链接,链接]}
  MAGZINE_FOOTER_LINKS: [
    {
      name: '友情链接',
      menus: [
        { title: 'tangly博客', href: 'https://blog.tangly1024.com' },
        { title: '尘世の歌', href: 'https://chenge.ink' },
        { title: 'LUCEN', href: 'https://www.lucenczz.top/' }
      ]
    },
    {
      name: '开发者',
      menus: [
        { title: 'Github', href: 'https://github.com/notionnext-org/NotionNext' },
        { title: '关于作者', href: '/about' }
      ]
    },

    {
      name: '支持',
      menus: [
        {
          title: '站长社群',
          href: '/user-guide/help/community'
        }
      ]
    },
    {
      name: '解决方案',
      menus: [
        { title: '建站工具', href: 'https://www.tangly1024.com/' },
        { title: 'NotionNext', href: '/user-guide/intro' }
      ]
    }
  ]
}
export default CONFIG
```

</details>


### 页脚菜单详细

页脚菜单结构是 [分组,分组,分组,…] 支持无数个分组。

分组对象内容是： { name:'标题',menus:[链接,链接,…]} ，name是组名，menus是这个分组下有几个链接。

链接对象内容是： { title:’链接显示标题’, href: ’/user-guide/intro’} ，链接可以配置标题和跳转位置。

```JavaScript
// 页脚菜单 结构是 [分组,分组,分组] ，分组对象内容是： {name:'标题',menus:[链接,链接]}
  MAGZINE_FOOTER_LINKS: [
    {
      name: '友情链接',
      menus: [
        { title: 'tangly博客', href: 'https://blog.tangly1024.com' },
        { title: '尘世の歌', href: 'https://chenge.ink' },
        { title: 'LUCEN', href: 'https://www.lucenczz.top/' }
      ]
    },
    {
      name: '开发者',
      menus: [
        { title: 'Github', href: 'https://github.com/notionnext-org/NotionNext' },
        { title: '关于作者', href: '/about' }
      ]
    },

    {
      name: '支持',
      menus: [
        {
          title: '站长社群',
          href: '/user-guide/help/community'
        }
      ]
    },
    {
      name: '解决方案',
      menus: [
        { title: '建站工具', href: 'https://www.tangly1024.com/' },
        { title: 'NotionNext', href: '/user-guide/intro' }
      ]
    }
  ]
```


### 在 Notion_Config 中配置

除了直接改代码文件，这个菜单也支持放进 Notion 的 `NOTION_CONFIG` 里在线管理（NotionNext 里绝大多数配置项都支持这种方式）。因为页脚菜单是一组嵌套的对象数组，填进表格时需要写成标准的 JSON 格式。

做法很简单：在 `NOTION_CONFIG` 表中添加一行，键名填 `MAGZINE_FOOTER_LINKS`，值填 JSON 内容即可：

![image.png](/legacy/11f99a973dcfc574.png)

<details>
<summary>可以直接复制使用的模板配置 - 点击展开</summary>

直接复制这里的内容，粘贴到NOTION_CONFIG中的 MAGZINE_FOOTER_LINKS后面即可。
```JavaScript
[
    {
        "name": "友情链接",
        "menus": [
            {
                "title": "Tangly博客",
                "href": "https://blog.tangly1024.com"
            },
            {
                "title": "NotionNext",
                "href": "https://tangly1024.com/"
            }
        ]
    },
    {
        "name": "开发者",
        "menus": [
            {
                "title": "Github",
                "href": "https://github.com/notionnext-org/NotionNext"
            },
            {
                "title": "开发帮助",
                "href": "/user-guide/development/getting-started"
            },
            {
                "title": "功能反馈",
                "href": "https://github.com/notionnext-org/NotionNext/issues/new/choose"
            },
            {
                "title": "技术讨论",
                "href": "https://github.com/notionnext-org/NotionNext/discussions"
            },
            {
                "title": "关于作者",
                "href": "https://blog.tangly1024.com/about"
            }
        ]
    },
    {
        "name": "支持",
        "menus": [
            {
                "title": "站长社群",
                "href": "/user-guide/help/community"
            },
            {
                "title": "咨询与定制",
                "href": "/user-guide/help/support"
            },
            {
                "title": "升级手册",
                "href": "/user-guide/help/support"
            },
            {
                "title": "安装教程",
                "href": "/user-guide/update"
            },
            {
                "title": "SEO推广",
                "href": "https://seo.tangly1024.com/"
            }
        ]
    },
    {
        "name": "解决方案",
        "menus": [
            {
                "title": "建站工具",
                "href": "https://www.tangly1024.com/"
            },
            {
                "title": "NotionNext",
                "href": "/user-guide/intro"
            }
        ]
    }
]
```

</details>

效果如下：

![image.png](/legacy/708c8c565be1518f.png)


## 常见踩坑与排查顺序

把 `config.js` 里的复杂 JS 对象搬进 `NOTION_CONFIG` 时，可以交给 AI 转换，也可以自己把键名和字符串都加上英文双引号：

![image.png](/legacy/66649f5a34b48b2f.png)

如果填完后页脚菜单没生效，通常按下面顺序排查：
1. 检查 JSON 是否把单引号混成了双引号之外的引号，或者最后一项后面多了一个逗号。
2. 确认配置键名 `MAGZINE_FOOTER_LINKS` 拼写无误且没有多余空格。

掌握这个转换方式后，NotionNext 里绝大多数主题配置都能直接放在 `NOTION_CONFIG` 中在线管理。

## 原文链接

https://docs.tangly1024.com/article/notion-next-magzine
