export const PROFILE_METRICS = [
  { value: 310, suffix: '+', label: '仍在生长的关系', note: 'IGNAI / 洋来社' },
  { value: 2000, suffix: '+', label: '被连接的现场样本', note: '高校 · 开发者 · 活动网络' },
  { value: 20, suffix: '+', label: '共同发生的夜晚', note: '黑客松 · 共学 · 线下交流' },
  { value: 4, suffix: '', label: '持续追踪的案件', note: '社区 · 产品 · 平台 · 开源' }
]

export const PROFILE_CASES = [
  {
    id: 'ignai',
    index: '01',
    type: 'COMMUNITY SYSTEM',
    title: 'IGNAI / 洋来社',
    subtitle: '把一次次活动后的关系，沉淀为持续生长的长沙青年 AI 网络。',
    role: 'Founder / 社区发起者',
    period: '2025 — NOW',
    visual: 'network',
    facts: ['310+ 核心成员', '2000+ 累计触达', '20+ 场活动与联动'],
    problem:
      '长沙高校里的 AI 兴趣用户分散，活动结束后关系容易流失，真实的组队、学习与项目需求缺少长期承接。',
    action:
      '从社群冷启动、跨校节点和活动承接做起，连接学生、开发者、产品人和创作者；再把现场问题沉淀为 FAQ、合作文档、内容复盘与下一次共创。',
    result:
      '社区从活动参与者网络逐渐长成可持续协作的青年 AI 场域，并开始独立承办黑客松式共创和对外合作。',
    link: 'https://www.ignai.cn/',
    linkText: 'VISIT IGNAI'
  },
  {
    id: 'hackathon',
    index: '02',
    type: 'FIELD OPERATION',
    title: '2025 长沙 AI 极客松',
    subtitle: '让报名、组队、项目征集和线下交付在高密度现场里真正运转。',
    role: '活动运营负责人',
    period: '2025.11',
    image: '/images/qianzhu-evidence/changsha-hackathon.webp',
    imageAlt: '2025 中国长沙 AI 极客松项目共创实战大会项目图',
    facts: ['100+ 线下到场', '3 个群约 400 人', '20+ 项目 / 创意'],
    problem:
      '参与者背景、项目成熟度和组队需求差异很大，活动信息需要在多个社群和线下环节之间准确传递。',
    action:
      '承担活动运营与现场协同，处理招募、规则答疑、项目征集、组队连接、中控推进和会后关系承接。',
    result:
      '征集 20+ 个 AI 项目与创意，其中 10 个进入开发和展示；这次现场也成为 IGNAI 正式启动的重要节点。'
  },
  {
    id: 'notionnext',
    index: '03',
    type: 'OPEN-SOURCE INFRA',
    title: 'NotionNext',
    subtitle: '从深度使用者走进组织共创，把个人博客问题转译成社区内容基础设施。',
    role: '组织共创成员',
    period: '2025 — NOW',
    image: '/images/qianzhu-evidence/notionnext-org.webp',
    imageAlt: 'NotionNext GitHub 组织成员页面',
    facts: ['GitHub 11k+ Stars', '组织共创成员', '社区官网方向实践'],
    problem:
      '个人博客模板能发布内容，却不天然适合承载社区活动、成员、项目与长期运营记录。',
    action:
      '围绕主题导航、RSS、sitemap、数据兼容和内容结构参与公开协作，并提出从博客工具延展为社区官网与内容运营底座的方向。',
    result:
      '从使用者进入组织共创角色，也把 IGNAI 的真实需求带回开源项目，形成产品判断、开发者体验与公开协作的闭环。',
    link: 'https://github.com/NotionNext/NotionNext',
    linkText: 'VIEW REPOSITORY'
  },
  {
    id: 'products',
    index: '04',
    type: 'AI PRODUCT LAB',
    title: 'AI 产品原型组',
    subtitle: '把社区和黑客松里的真实任务，压缩成能运行、能演示、能继续复盘的产品。',
    role: '产品 / 开发参与者',
    period: '2025 — NOW',
    image: '/images/qianzhu-evidence/tangquan-award.webp',
    imageAlt: '汤泉黑客松城市新春特别奖长沙获奖证书',
    facts: ['拍立成片已上线', '极限工艺 AI MVP', 'TRAE 最具技术实现奖'],
    problem:
      'AI Demo 往往停在“能生成”，但真实使用还需要等待反馈、失败重试、配置后台、角色权限和完整业务链路。',
    action:
      '参与 Coze Workflow、小程序前端与后台配置，并把黑客松活动流程抽象为多角色平台，持续用 AI Coding 缩短验证周期。',
    result:
      '完成从概念 Demo 到上线协作和复杂 MVP 的多种实践，更清楚产品“可演示”与“可运营”之间的距离。'
  }
]

export const PROFILE_TIMELINE = [
  {
    time: '2024',
    title: '工具会放大行动，也会放大混乱',
    text: '我开始写代码、试 AI 工具，也第一次发现：会用工具不等于知道该解决什么。'
  },
  {
    time: '2025',
    title: '现场比想象更会纠正人',
    text: '进入开发者活动与黑客松之后，很多自以为正确的判断，都被真实的人和临时发生的问题改写了。'
  },
  {
    time: '2025.11',
    title: '关系需要被承接',
    text: 'IGNAI 从这里开始。不是再办一次活动，而是让一群人的连接在散场之后还有下一页。'
  },
  {
    time: '2026',
    title: '公开工作是一种反馈系统',
    text: '我把产品、社区、写作和开源放进同一条链路：做出来，交给真实世界，再让反馈回来。'
  }
]

export const WORK_LOOP = [
  ['01', '停一下', '先找到真正卡住的人和环节，不急着给问题起一个漂亮名字。'],
  ['02', '拉到桌面', '让用户、开发者、项目和资源围到同一个具体问题旁边。'],
  ['03', '做个能跑的东西', '用内容、工作流或 MVP，让判断尽快接受真实反馈。'],
  ['04', '把失败也留下来', '反馈写回产品、文档、开源贡献和下一次行动，案件继续。']
]
