/**
 * Tangly 双翼商业化矩阵 · 严选数字商品与 SKU 映射目录（前后端共享）
 */

export const PRODUCT_SKUS = {
  'tangly-os-pro': {
    sku: 'tangly-os-pro',
    badge: 'Product 01 · 旗舰数字资产',
    name: 'Tangly OS · 一人公司高转化官网商业套件 (Pro Boilerplate)',
    shortName: 'Tangly OS 商业官网套件',
    priceUsd: 59,
    priceCents: 5900,
    compareAtUsd: 129,
    credits: 10,
    variantEnvKey: 'LEMONSQUEEZY_VARIANT_TANGLY_OS_PRO',
    deliverySummary:
      '深度精修 NotionNext 商业主题 + 双模态 Tangly Copilot AI 主理人插件源码 + 满分 SEO/GEO/llms.txt 防漏预设 + Creem 收银集成模板 + 全自动部署手册',
    redirectPath: '/orders/lookup?sku=tangly-os-pro'
  },
  'tangly-os-pro-allin': {
    sku: 'tangly-os-pro-allin',
    badge: 'Product 01 · 商业全家桶 All-In',
    name: 'Tangly OS · 商业全栈全家桶 (All-In + SEO + SOP 脚本)',
    shortName: 'Tangly OS 商业全家桶 All-In',
    priceUsd: 149,
    priceCents: 14900,
    compareAtUsd: 249,
    billingType: 'one_time',
    credits: 30,
    variantEnvKey: 'LEMONSQUEEZY_VARIANT_TANGLY_OS_PRO_ALLIN',
    deliverySummary:
      '含 $59 极客版全套源码 + seo. 体检站 & starter. 商业工场全栈代码 + 自动化运维 SOP 脚本 + 30 次双站体检 Credits',
    redirectPath: '/orders/lookup?sku=tangly-os-pro-allin'
  },
  'seo-audit-single': {
    sku: 'seo-audit-single',
    badge: 'Product 02 · 高频刚需报告',
    name: '独立站 SEO & GEO 深度体检与 30 天增长弹药包（单次报告）',
    shortName: 'SEO & GEO 深度体检单次包',
    priceUsd: 9.9,
    priceCents: 990,
    compareAtUsd: 29,
    credits: 1,
    variantEnvKey: 'LEMONSQUEEZY_VARIANT_SEO_AUDIT_SINGLE',
    deliverySummary:
      '定制 <head> SEO Meta & JSON-LD Schema + 专属 /public/llms.txt 全文 + 权重收口配置 + 30 个高购买意图长尾词矩阵表',
    redirectPath: '/orders/lookup?sku=seo-audit-single'
  },
  'seo-audit-pass': {
    sku: 'seo-audit-pass',
    badge: 'Product 02 · 季度 10 次通行证',
    name: '独立站 SEO & GEO 深度体检季度通行证（10 次双站通用额度）',
    shortName: 'SEO & GEO 季度通行证 (10次)',
    priceUsd: 29,
    priceCents: 2900,
    compareAtUsd: 99,
    credits: 10,
    variantEnvKey: 'LEMONSQUEEZY_VARIANT_SEO_AUDIT_PASS',
    deliverySummary:
      '10 次实时深度体检 + AI 修复代码包生成 Credits（seo. 与 starter. 双站通用）',
    redirectPath: '/orders/lookup?sku=seo-audit-pass'
  },
  'seo-geo-monitor-monthly': {
    sku: 'seo-geo-monitor-monthly',
    badge: 'Product 02 · 连续监测月订 ARR',
    name: '独立站 SEO & GEO 连续监测与 AI 修复月度订阅 (Monthly Monitor)',
    shortName: 'SEO & GEO 连续监测订阅 ($19/月)',
    priceUsd: 19,
    priceCents: 1900,
    compareAtUsd: 39,
    billingType: 'recurring',
    billingInterval: 'month',
    credits: 30,
    variantEnvKey: 'LEMONSQUEEZY_VARIANT_SEO_GEO_MONITOR_MONTHLY',
    deliverySummary:
      '每月自动续发 30 次双站深度体检与 AI 修复代码生成 Credits（含 llms.txt 波动复检提示，Creem 后台随时自助退订）',
    redirectPath: '/orders/lookup?sku=seo-geo-monitor-monthly'
  },
  'architecture-diagnosis': {
    sku: 'architecture-diagnosis',
    badge: 'Product 03 · 限额高客单诊断',
    name: 'AI 自动化工作流 & 一人公司操作系统 1v1 架构诊断席位',
    shortName: '1v1 架构诊断席位预约',
    priceUsd: 199,
    priceCents: 19900,
    compareAtUsd: 499,
    credits: 3,
    monthlySeatLimit: 3,
    variantEnvKey: 'LEMONSQUEEZY_VARIANT_ARCHITECTURE_DIAGNOSIS',
    deliverySummary:
      '针对有明确预算的创始人与团队：研发/内容 AI 流水线改造、商业官网矩阵全套代建与私有知识库落地评估（可全额抵扣后续 $1,500+ 定制工程款）',
    redirectPath: '/orders/lookup?sku=architecture-diagnosis'
  }
}

export function getSkuConfig(sku) {
  const clean = String(sku || '').trim().toLowerCase()
  return PRODUCT_SKUS[clean] || null
}
