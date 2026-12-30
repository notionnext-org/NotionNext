/**
 * AI 相关配置
 * 包含 AI 摘要生成、AI 聊天机器人等
 */
module.exports = {
  // AI 文章摘要生成（自建API方式）
  AI_SUMMARY_API: process.env.AI_SUMMARY_API || '',
  AI_SUMMARY_KEY: process.env.AI_SUMMARY_KEY || '',
  AI_SUMMARY_CACHE_TIME: process.env.AI_SUMMARY_CACHE_TIME || 1800,
  AI_SUMMARY_WORD_LIMIT: process.env.AI_SUMMARY_WORD_LIMIT || 1000,

  // 天利 GPT AI 文章摘要 @see https://docs_s.tianli0.top/
  TianliGPT_CSS:
    process.env.NEXT_PUBLIC_TIANLI_GPT_CSS ||
    'https://cdn1.tianli0.top/gh/zhheo/Post-Abstract-AI@0.15.2/tianli_gpt.css',
  TianliGPT_JS:
    process.env.NEXT_PUBLIC_TIANLI_GPT_JS ||
    'https://cdn1.tianli0.top/gh/zhheo/Post-Abstract-AI@0.15.2/tianli_gpt.js',
  TianliGPT_KEY: process.env.NEXT_PUBLIC_TIANLI_GPT_KEY || '',

  // Coze AI 机器人 @see https://www.coze.cn/
  COZE_BOT_ID: process.env.NEXT_PUBLIC_COZE_BOT_ID || '',
  COZE_SRC_URL:
    process.env.NEXT_PUBLIC_COZE_SRC_URL ||
    'https://lf-cdn.coze.cn/obj/unpkg/flow-platform/chat-app-sdk/0.1.0-beta.6/libs/cn/index.js',
  COZE_TITLE: process.env.NEXT_PUBLIC_COZE_TITLE || 'NotionNext助手',

  // Chatbase 机器人 @see https://www.chatbase.co/
  CHATBASE_ID: process.env.NEXT_PUBLIC_CHATBASE_ID || null,

  // OpenAI compatible AI chat proxy. Keep API keys on the server only.
  AI_CHAT_API: process.env.NEXT_PUBLIC_AI_CHAT_API || '',
  AI_CHAT_TITLE: process.env.NEXT_PUBLIC_AI_CHAT_TITLE || 'AI 助手',
  AI_CHAT_WELCOME:
    process.env.NEXT_PUBLIC_AI_CHAT_WELCOME ||
    '你好，我是这个站点的 AI 助手。你可以问我站点内容相关问题。',

  // 自建 AI 助手服务端代理；为空时不显示
  DOCS_CHAT_API: process.env.NEXT_PUBLIC_DOCS_CHAT_API || '',
  DOCS_CHAT_TITLE: process.env.NEXT_PUBLIC_DOCS_CHAT_TITLE || 'AI 助手',
  DOCS_CHAT_WELCOME:
    process.env.NEXT_PUBLIC_DOCS_CHAT_WELCOME ||
    '你好，我是这个站点的 AI 助手。你可以问我站点内容相关问题。',

  // Dify 聊天机器人 @see https://dify.ai/
  DIFY_CHATBOT_ENABLED: process.env.NEXT_PUBLIC_DIFY_CHATBOT_ENABLED || false,
  DIFY_CHATBOT_BASE_URL: process.env.NEXT_PUBLIC_DIFY_CHATBOT_BASE_URL || '',
  DIFY_CHATBOT_TOKEN: process.env.NEXT_PUBLIC_DIFY_CHATBOT_TOKEN || '',

  // Webwhiz AI 机器人 @see https://github.com/webwhiz-ai/webwhiz
  WEB_WHIZ_ENABLED: process.env.NEXT_PUBLIC_WEB_WHIZ_ENABLED || false,
  WEB_WHIZ_BASE_URL:
    process.env.NEXT_PUBLIC_WEB_WHIZ_BASE_URL || 'https://api.webwhiz.ai',
  WEB_WHIZ_CHAT_BOT_ID: process.env.NEXT_PUBLIC_WEB_WHIZ_CHAT_BOT_ID || null,

  // Tangly Copilot 双站 AI 数字主理人与私人秘书系统
  COPILOT_ENABLE: process.env.NEXT_PUBLIC_COPILOT_ENABLE || false,
  COPILOT_BRAND_NAME:
    process.env.NEXT_PUBLIC_COPILOT_BRAND_NAME || 'Tangly Copilot',
  COPILOT_STATUS_TEXT:
    process.env.NEXT_PUBLIC_COPILOT_STATUS_TEXT ||
    '数字主理人在线 · 已同步双站实战复盘与工具库',
  COPILOT_FREE_DAILY_TURNS:
    process.env.NEXT_PUBLIC_COPILOT_FREE_DAILY_TURNS || 8,
  COPILOT_UNLOCKED_DAILY_TURNS:
    process.env.NEXT_PUBLIC_COPILOT_UNLOCKED_DAILY_TURNS || 25,
  COPILOT_DAILY_BUDGET_USD:
    process.env.NEXT_PUBLIC_COPILOT_DAILY_BUDGET_USD || '1.50',
  COPILOT_API_BASE:
    process.env.NEXT_PUBLIC_COPILOT_API_BASE || '/api/copilot',
  COPILOT_MAIN_SITE_URL:
    process.env.NEXT_PUBLIC_COPILOT_MAIN_SITE_URL || 'https://www.tangly1024.com',
  COPILOT_SERVICES_OFFER:
    process.env.NEXT_PUBLIC_COPILOT_SERVICES_OFFER ||
    JSON.stringify([
      {
        id: 'ai-workflow',
        title: 'AI 一人公司与自动化工作流 1v1 架构诊断',
        tag: '高客单定制咨询',
        description:
          '拆解只读规划 + 本地执行的多 Agent 研发/内容工作流，匹配真实业务瓶颈给落地方案。',
        ctaLabel: '预约 1v1 架构诊断'
      },
      {
        id: 'ip-notionnext',
        title: '个人 IP 内容系统 & NotionNext 商业官网定制',
        tag: '建站与增长交付',
        description:
          '从内容定位、双站导流闭环到深度定制主题与 AI 顾问系统一体化交付。',
        ctaLabel: '咨询官网与系统定制'
      },
      {
        id: 'main-site-tools',
        title: 'Tangly 主站在线工具矩阵体验',
        tag: '免费引流入口',
        description:
          '直接体验 Tangly Starter、Tangly Risk Lab 等开源与在线实战工具。',
        url: 'https://www.tangly1024.com',
        ctaLabel: '前往主站免费体验'
      }
    ])
}
