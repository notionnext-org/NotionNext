const CONFIG = {
  // 标准浅/深双套色板（浅色为暖纸白编辑刊物，深色为碳黑电影杂志）
  EDITORIAL_COLOR_PRIMARY: '#e54d16',
  EDITORIAL_COLOR_BG: '#f7f6f3',
  EDITORIAL_COLOR_CARD: '#ffffff',
  EDITORIAL_COLOR_TEXT: '#141414',
  EDITORIAL_COLOR_TEXT_SECONDARY: '#5f5f5f',
  EDITORIAL_COLOR_BORDER: '#e4e2dc',
  EDITORIAL_COLOR_PRIMARY_DARK: '#ff5a1f',
  EDITORIAL_COLOR_BG_DARK: '#07070a',
  EDITORIAL_COLOR_CARD_DARK: '#0e0f14',
  EDITORIAL_COLOR_TEXT_DARK: '#f2f0eb',
  EDITORIAL_COLOR_TEXT_SECONDARY_DARK: '#9a968d',
  EDITORIAL_COLOR_BORDER_DARK: '#1f2028',

  // 主站互通回链
  EDITORIAL_MAIN_SITE_URL: 'https://tangly1024.com',
  EDITORIAL_MAIN_SITE_LABEL: 'Tangly 主站',
  EDITORIAL_BRAND_BADGE: '',

  // 默认关闭标题前 Notion emoji 避免杂志页面低幼视觉噪音
  EDITORIAL_POST_TITLE_ICON: false,

  // 首屏右上方编辑导语卡（与整站同材质、低调克制）
  EDITORIAL_HOME_BANNER_ENABLE: true,
  EDITORIAL_HOME_BANNER_KICKER: 'TANGLY · PUBLIC NOTES',
  EDITORIAL_HOME_BUTTON: true,
  EDITORIAL_HOME_BUTTON_URL: '/about',
  EDITORIAL_HOME_BUTTON_TEXT: '了解更多',
  EDITORIAL_HOME_TITLE: '在 AI 时代，重新构建输出。',
  EDITORIAL_HOME_DESCRIPTION:
    '记录 AI 实践、工程折腾、产品思考与长期复盘，按专题归档沉淀。',
  EDITORIAL_HOME_TIPS: '',

  // 首页区块配置（延续 Magazine 杂志分区骨架）
  EDITORIAL_HERO_SUB_POST_COUNT: 2,
  EDITORIAL_LATEST_POST_COUNT: 4,
  EDITORIAL_HOME_HIDDEN_CATEGORY: '技术归档,技术工具',
  EDITORIAL_HOME_HIDDEN_CATEGORIES: ['技术归档', '技术工具'],
  EDITORIAL_HOME_PILLARS: [
    'AI 协作与工程',
    '交易与风险认知',
    '思维认知与随笔',
    '一人公司与建站'
  ],
  EDITORIAL_AGED_POST_MONTHS: 24,

  // 推荐文章区块
  EDITORIAL_RECOMMEND_POST_TAG: '推荐',
  EDITORIAL_RECOMMEND_POST_COUNT: 4,
  EDITORIAL_RECOMMEND_POST_TITLE: '编辑推荐',
  EDITORIAL_RECOMMEND_POST_SORT_BY_UPDATE_TIME: false,

  // 列表与详情显示控制
  EDITORIAL_POST_LIST_COVER: true,
  EDITORIAL_COVER_FIT_MODE: 'auto', // 可选: 'auto'（智能防裁切） | 'contain'（全不裁切） | 'cover'（传统满幅裁切）
  EDITORIAL_POST_LIST_PREVIEW: false,
  EDITORIAL_POST_LIST_CATEGORY: true,
  EDITORIAL_POST_LIST_TAG: true,
  EDITORIAL_POST_DETAIL_CATEGORY: true,
  EDITORIAL_POST_DETAIL_TAG: true,
  EDITORIAL_ARTICLE_ADJACENT: true,

  // 文章详情右侧交流社群卡
  EDITORIAL_SOCIAL_CARD: true,
  EDITORIAL_SOCIAL_CARD_KICKER: 'COMMUNITY · 交流频道',
  EDITORIAL_SOCIAL_CARD_TITLE_1: '加入站长社群',
  EDITORIAL_SOCIAL_CARD_TITLE_2: '与创作者和 AI 实践者一起交流建站、写作与独立开发。',
  EDITORIAL_SOCIAL_CARD_TITLE_3: '前往加入社群 ↗',
  EDITORIAL_SOCIAL_CARD_URL: 'https://docs.tangly1024.com/article/chat-community',

  // 页脚导航分组
  EDITORIAL_FOOTER_LINKS: [
    {
      name: '站点矩阵',
      menus: [
        { title: 'Tangly 主站', href: 'https://tangly1024.com' },
        { title: 'Tangly 博客', href: 'https://blog.tangly1024.com' },
        { title: 'NotionNext 文档', href: 'https://docs.tangly1024.com' }
      ]
    },
    {
      name: '开发者',
      menus: [
        { title: 'GitHub', href: 'https://github.com/notionnext-org/NotionNext' },
        {
          title: '开发帮助',
          href: 'https://docs.tangly1024.com/article/how-to-develop-with-notion-next'
        },
        {
          title: '功能反馈',
          href: 'https://github.com/notionnext-org/NotionNext/issues/new/choose'
        },
        { title: '关于作者', href: '/about' }
      ]
    },
    {
      name: '支持与服务',
      menus: [
        {
          title: '站长社群',
          href: 'https://docs.tangly1024.com/article/chat-community'
        },
        {
          title: '咨询与定制',
          href: 'https://docs.tangly1024.com/article/my-service'
        },
        {
          title: '安装教程',
          href: 'https://docs.tangly1024.com/article/how-to-update-notionnext'
        },
        { title: 'SEO 推广', href: 'https://seo.tangly1024.com/' }
      ]
    },
    {
      name: '浏览索引',
      menus: [
        { title: '文章归档', href: '/archive' },
        { title: '专题分类', href: '/category' },
        { title: '标签云', href: '/tag' },
        { title: '站内搜索', href: '/search' }
      ]
    }
  ],

  // 顶部默认菜单开关
  EDITORIAL_MENU_CATEGORY: true,
  EDITORIAL_MENU_TAG: true,
  EDITORIAL_MENU_ARCHIVE: true,
  EDITORIAL_MENU_SEARCH: true,

  // 回到顶部悬浮按钮
  EDITORIAL_WIDGET_TO_TOP: true
}

export default CONFIG
