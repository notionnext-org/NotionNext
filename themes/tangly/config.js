const CONFIG = {
  // 顶栏与首屏
  TANGLY_NAME: 'Tangly1024', // 顶栏品牌名，留空时读取站点标题或作者名
  TANGLY_KICKER: 'AI 实践者 · 一人公司实验室', // 首屏身份标签
  TANGLY_TITLE: 'Tangly', // 首屏大标题，留空时读取作者名或站点标题
  TANGLY_TAGLINE: '把 AI 变成手边的生产线，一个人做出能跑起来的产品。', // 首屏一句话主张
  TANGLY_DESCRIPTION:
    '做过开源框架 NotionNext，现在一边打磨 AI 工具和内容工作流，一边把踩过的坑和跑通的做法写进公开实验日志。', // 首屏补充说明
  TANGLY_PRIMARY_TEXT: 'GitHub · NotionNext', // 主按钮文案
  TANGLY_PRIMARY_URL: 'https://github.com/tangly1024/NotionNext', // 主按钮链接
  TANGLY_SECONDARY_TEXT: '去博客看长文', // 副按钮文案
  TANGLY_SECONDARY_URL: 'https://blog.tangly1024.com', // 副按钮链接
  TANGLY_STATUS_TEXT: '实验室公开记录中', // 顶栏状态标签
  TANGLY_MARQUEE_ITEMS:
    'AI 工具,Agent 工作流,NotionNext,一人公司,内容产品,SEO,交易风险', // 跑马灯关键词

  // 代表作（格式：名称|一句话|指标或标签|链接，第一项在桌面端跨 2x2）
  TANGLY_WORKS_TITLE: '代表作与站点矩阵',
  TANGLY_WORKS_DESCRIPTION:
    '过去几年做出来、现在还在持续维护和真实运转的项目入口。',
  TANGLY_WORKS:
    'NotionNext|用 Notion 写文章直接生成个人博客与独立站，开源建站框架与主题生态|11.9k Star|https://github.com/tangly1024/NotionNext,Tangly 随笔与研究|交易策略研究、思维认知、阅读观察与各类长期随笔|长期博客|https://blog.tangly1024.com,SEO 实战指南|面向独立站与内容创作者的 SEO 教程、SOP 与课程|教程与 SOP|https://seo.tangly1024.com,AI 工具与项目实验|游戏原型、AI 短剧与企业工作流的公开实验记录|持续实验|#writing',

  // 正在做（格式：名称|一句话进展，用时间线展示）
  TANGLY_NOW_TITLE: '最近在做什么',
  TANGLY_NOW_DESCRIPTION:
    '主站收敛到三条主线，每一轮只盯一个最小可验证的结果。',
  TANGLY_NOW:
    'AI 工作流与 Agent 实践|把日常开发、内容生产和运维任务拆成可验收的流水线，尽量少靠人工盯。,内容产品实验|跑通游戏原型、小说与 AI 短剧的生产和分发链路，用真实完读与转化说话。,NotionNext 主题生态|继续打磨轻量、好看、好改的主题和文档，让个人站长把时间花在内容上。',

  // 精选文章
  TANGLY_WRITING_TITLE: '精选文章',
  TANGLY_WRITING_DESCRIPTION:
    '挑了几篇写给同路人和 NotionNext 用户的实践记录；没打精选标签时展示最新几篇。',
  TANGLY_FEATURED_TAG: '精选', // 优先匹配的标签名
  TANGLY_WRITING_COUNT: 6, // 首页展示篇数

  // 关于与联系
  TANGLY_ABOUT_TITLE: '关于与联系',
  TANGLY_ABOUT_BODY:
    '我是 Tangly，一个写了十多年代码的独立开发者。相比宏大的商业叙事，我更习惯把具体问题拆小、做出来、发上线，再把过程老老实实记进笔记本。想聊 NotionNext、一人公司实践或合作，欢迎随时联系。',
  TANGLY_ABOUT_MORE_TEXT: '查看全部归档',
  TANGLY_ABOUT_MORE_URL: '/archive',

  // 「实验室笔记本」配色（浅色 / 深色）
  TANGLY_COLOR_PRIMARY: '#ff4f00', // 浅色点缀色（高辨识度实验橙）
  TANGLY_COLOR_ACCENT: '', // 可选覆盖点缀色，留空跟随 TANGLY_COLOR_PRIMARY
  TANGLY_COLOR_BG: '#f7f6f3', // 浅色暖纸背景
  TANGLY_COLOR_CARD: '#ffffff', // 浅色卡片底
  TANGLY_COLOR_TEXT: '#141414', // 浅色主文字
  TANGLY_COLOR_TEXT_SECONDARY: '#5f5f5f', // 浅色次级文字
  TANGLY_COLOR_BORDER: '#e4e2dc', // 浅色细边框
  TANGLY_COLOR_PRIMARY_DARK: '#ff6a2b', // 深色点缀色
  TANGLY_COLOR_BG_DARK: '#0c0c0c', // 深色背景
  TANGLY_COLOR_CARD_DARK: '#151515', // 深色卡片底
  TANGLY_COLOR_TEXT_DARK: '#ededed', // 深色主文字
  TANGLY_COLOR_TEXT_SECONDARY_DARK: '#a3a3a3', // 深色次级文字
  TANGLY_COLOR_BORDER_DARK: '#262626' // 深色边框
}

export default CONFIG
