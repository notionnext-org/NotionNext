const CONFIG = {
  // 顶栏与基础信息
  TANGLY_NAME: 'Tangly1024', // 顶栏品牌名
  TANGLY_STATUS_TEXT: '公开实验中', // 顶栏状态标签
  TANGLY_PALETTE: 'editorial', // 预设配色：'editorial'(纸墨编辑) | 'graphite'(石墨钛黑) | 'forest'(深松古铜) | 'swiss'(极简白)
  TANGLY_SHOW_PALETTE_SWITCHER: true, // 是否在顶栏展示 4 色快速切换圆点
  TANGLY_HERO_PROOF_LINE: 'NotionNext 开源作者 · 独立博客 · AI 公开实验',
  TANGLY_MOTION_LEVEL: 'full', // 动效档位：'full' | 'subtle' | 'off'
  TANGLY_MARQUEE_ITEMS:
    'AI PRODUCT,PUBLIC LAB,CODE & SYSTEMS,STORY & CONTENT,TRADING RESEARCH,AGENT WORKFLOW',
  TANGLY_IDENTITY_ROLE: '独立开发者 · AI 实践者',
  TANGLY_NOW_UPDATED: '2026-12',
  // 此刻在做（格式：标题|状态|说明，英文逗号分隔）
  TANGLY_NOW_ITEMS:
    'AI 产品与工作流|进行中|用任务单与自动化工具推进独立产品迭代,长文写作与复盘|持续|在博客沉淀方法论、踩坑与观察,游戏与短剧原型|实验中|测试 AI 辅助内容创作的最小闭环,交易系统与研究|长期|记录策略观察、风险边界与纪律复盘',
  TANGLY_TOOLKIT_ITEMS:
    'Codex,Claude Code,Next.js,React,Tailwind CSS,Notion API,Cloudflare,Vercel',
  TANGLY_FLAGSHIP_TITLE: 'NotionNext',
  TANGLY_FLAGSHIP_DESC:
    '开源免费的 Notion 建站与博客工具，帮助创作者把笔记直接发布为独立网站。',
  TANGLY_FLAGSHIP_URL: 'https://github.com/notionnext-org/NotionNext',
  TANGLY_FLAGSHIP_SITE_URL: 'https://notionnext.tangly1024.com',
  TANGLY_FLAGSHIP_TAGS: '开源项目,Next.js,Notion API,多主题',
  TANGLY_DOCS_URL: 'https://docs.tangly1024.com',
  TANGLY_RSS_URL: 'https://blog.tangly1024.com/rss/feed.xml',
  TANGLY_GITHUB_URL: 'https://github.com/tangly1024',
  TANGLY_EMAIL: 'mail@tangly1024.com',

  // 第 2 屏：AI 为中心的工作方式（3 幕粘性滚动星座图）
  TANGLY_PARADIGM_KICKER: '01 / PARADIGM · AI 为中心的新工作方式',
  TANGLY_PARADIGM_NODES: '', // 可选覆盖（格式：名称|AI接管|人来拍板，英文逗号分隔）

  // 第 1 屏：暗色电影感海报首屏
  TANGLY_POSTER_KICKER: 'TANGLY · PUBLIC LAB · 2026',
  TANGLY_POSTER_TITLE: '在 AI 时代，\\n重新学习做事。',
  TANGLY_POSTER_INTRO:
    '一个普通开发者的公开实验室：用 AI 做产品、写内容、试错与复盘。',
  TANGLY_POSTER_PRIMARY_TEXT: '看正在做的实验',
  TANGLY_POSTER_PRIMARY_URL: '#lab',
  TANGLY_POSTER_SECONDARY_TEXT: '去博客读长文 ↗',
  TANGLY_POSTER_SECONDARY_URL: 'https://blog.tangly1024.com',

  // 第 2 屏：我在想的问题（格式：问题|说明，英文逗号分隔）
  TANGLY_POSTER_QUESTIONS_LABEL: '01 / QUESTIONS · 我在想的问题',
  TANGLY_POSTER_QUESTIONS:
    '一个人加上 AI，能撑起一家小公司吗？|从任务拆解到交付验收，我在用自己的项目试。,AI 写出来的东西，什么时候才值得被读？|内容实验：游戏原型、短剧开场、观点长文。,工具每周都在换，什么能力不会过期？|对比 Codex、Claude Code 和各种 Agent，找不变的那部分。',

  // 第 3 屏：实验进行中
  TANGLY_POSTER_LAB_TITLE: '实验进行中',
  TANGLY_POSTER_LAB_DESC:
    '每一篇都是一次真实的尝试，成了就写方法，没成就写教训。',

  // 第 4 屏：最近的思考（实时读取博客 RSS）
  TANGLY_POSTER_WRITING_KICKER: '05 / WRITING · 来自博客',
  TANGLY_POSTER_WRITING_TITLE: '最近的思考',
  TANGLY_POSTER_BLOG_RSS: 'https://blog.tangly1024.com/rss/feed.xml',
  TANGLY_POSTER_BLOG_URL: 'https://blog.tangly1024.com',

  // 第 5 屏：收尾与过往一行
  TANGLY_POSTER_OUTRO_TITLE: '一起把实验做下去。',
  TANGLY_POSTER_OUTRO_DESC:
    '如果你也在 AI 时代重新找方向，欢迎来聊。',
  TANGLY_POSTER_PAST_LINE: '过往：NotionNext 作者',
  TANGLY_POSTER_PAST_URL: 'https://github.com/tangly1024/NotionNext',

  // 子页面（文章详情 / 归档 / 分类 / 标签 / 搜索）统一暗色电影感实验室配色
  TANGLY_COLOR_PRIMARY: '#ff5a1f',
  TANGLY_COLOR_ACCENT: '',
  TANGLY_COLOR_BG: '#07070a',
  TANGLY_COLOR_CARD: '#0f1016',
  TANGLY_COLOR_TEXT: '#f2f0eb',
  TANGLY_COLOR_TEXT_SECONDARY: '#9a968d',
  TANGLY_COLOR_BORDER: 'rgba(255, 255, 255, 0.09)',
  TANGLY_COLOR_PRIMARY_DARK: '#ff6a2b',
  TANGLY_COLOR_BG_DARK: '#07070a',
  TANGLY_COLOR_CARD_DARK: '#0f1016',
  TANGLY_COLOR_TEXT_DARK: '#f2f0eb',
  TANGLY_COLOR_TEXT_SECONDARY_DARK: '#9a968d',
  TANGLY_COLOR_BORDER_DARK: 'rgba(255, 255, 255, 0.09)'
}

export default CONFIG
