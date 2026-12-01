const CONFIG = {
  // 顶栏与首屏
  TANGLY_NAME: '', // 顶栏品牌名，留空时读取站点标题或作者名
  TANGLY_KICKER: '独立开发者 · AI 实践者', // 首屏身份标签
  TANGLY_TITLE: '', // 首屏大标题，留空时读取作者名或站点标题
  TANGLY_TAGLINE: '一个人，用 AI 把想法做成真实跑起来的产品。', // 首屏一句话主张
  TANGLY_DESCRIPTION:
    '做过开源项目 NotionNext，现在一边打磨工具和内容产品，一边把一人公司踩过的坑和跑通的做法写下来。', // 首屏补充说明
  TANGLY_PRIMARY_TEXT: 'GitHub · NotionNext', // 主按钮文案
  TANGLY_PRIMARY_URL: 'https://github.com/tangly1024/NotionNext', // 主按钮链接
  TANGLY_SECONDARY_TEXT: '浏览归档文章', // 副按钮文案
  TANGLY_SECONDARY_URL: '/archive', // 副按钮链接
  TANGLY_STATUS_TEXT: '持续构建中', // 顶栏状态标签

  // 代表作（格式：名称|一句话|数据|链接，多项用英文逗号分隔）
  TANGLY_WORKS_TITLE: '代表作',
  TANGLY_WORKS_DESCRIPTION:
    '过去几年做出来、现在还在真实运行或持续维护的项目。',
  TANGLY_WORKS:
    'NotionNext|用 Notion 写文章直接生成个人博客与独立站|数千 Star（待核对）|https://github.com/tangly1024/NotionNext,AI 内容工作流|把选题、写作与多端发布串成一个人能跑的日常流程|内部在用 · 持续迭代|#now,更多实验作品|从效率工具到互动内容的各类小产品尝试|持续更新中|/archive',

  // 正在做（格式：名称|一句话进展，多项用英文逗号分隔，建议 3 项）
  TANGLY_NOW_TITLE: '最近在做什么',
  TANGLY_NOW_DESCRIPTION:
    '收敛到三条主线，每条只留一个当前最在意的动作。',
  TANGLY_NOW:
    'AI 一人公司工作流|把日常开发、写作和运维任务拆成可验收的流水线，尽量少靠人工盯。,内容产品实验|跑通小说和短剧的自动化生产与分发，用真实完读和转化看结果。,NotionNext 主题生态|继续打磨轻量、好看、好改的主题和文档，让个人站长少折腾配置。',

  // 精选文章
  TANGLY_WRITING_TITLE: '精选文章',
  TANGLY_WRITING_DESCRIPTION:
    '挑了几篇写给同路人和 NotionNext 用户的长文；没打精选标签时展示最新几篇。',
  TANGLY_FEATURED_TAG: '精选', // 优先匹配的标签名
  TANGLY_WRITING_COUNT: 6, // 首页展示篇数

  // 关于与联系
  TANGLY_ABOUT_TITLE: '关于与联系',
  TANGLY_ABOUT_BODY:
    '我是 Tangly，一个写了十多年代码的独立开发者。相比宏大的商业故事，我更喜欢把具体问题拆小、做出来、发上线，再把过程老老实实记下来。如果你想聊 NotionNext、一人公司实践或者合作，欢迎直接联系。',
  TANGLY_ABOUT_MORE_TEXT: '方法论与完整自述',
  TANGLY_ABOUT_MORE_URL: '/about',

  // 极简编辑风配色（浅色 / 深色）
  TANGLY_COLOR_PRIMARY: '#2563eb', // 浅色点缀色
  TANGLY_COLOR_ACCENT: '', // 可选覆盖点缀色，留空跟随 TANGLY_COLOR_PRIMARY
  TANGLY_COLOR_BG: '#fafafa', // 浅色背景
  TANGLY_COLOR_CARD: '#ffffff', // 浅色卡片底
  TANGLY_COLOR_TEXT: '#111111', // 浅色主文字
  TANGLY_COLOR_TEXT_SECONDARY: '#666666', // 浅色次级文字
  TANGLY_COLOR_BORDER: '#e5e5e5', // 浅色边框
  TANGLY_COLOR_PRIMARY_DARK: '#60a5fa', // 深色点缀色
  TANGLY_COLOR_BG_DARK: '#0a0a0a', // 深色背景
  TANGLY_COLOR_CARD_DARK: '#141414', // 深色卡片底
  TANGLY_COLOR_TEXT_DARK: '#ededed', // 深色主文字
  TANGLY_COLOR_TEXT_SECONDARY_DARK: '#a1a1aa', // 深色次级文字
  TANGLY_COLOR_BORDER_DARK: '#262626' // 深色边框
}

export default CONFIG
