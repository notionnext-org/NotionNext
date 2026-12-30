import { siteConfig } from '@/lib/config'
import CONFIG from '../config'

/**
 * 读取 Editorial 主题配置，并平滑兼容旧 Magzine 环境变量 / Notion_Config 键名。
 * 优先级：显式配置的 EDITORIAL_* > 显式配置的 MAGZINE_* > CONFIG 默认值
 *
 * @param {string} key 以 EDITORIAL_ 开头的配置键
 * @param {*} fallback 默认兜底值
 * @param {object} [notionConfig] 可选的页面级 NOTION_CONFIG
 */
export function edConfig(key, fallback, notionConfig) {
  const unset = Symbol('unset')
  const direct = siteConfig(key, unset, notionConfig)
  if (direct !== unset && direct !== undefined && direct !== '') {
    return direct
  }

  if (typeof key === 'string' && key.startsWith('EDITORIAL_')) {
    const legacyKey = key.replace(/^EDITORIAL_/, 'MAGZINE_')
    const legacy = siteConfig(legacyKey, unset, notionConfig)
    if (legacy !== unset && legacy !== undefined && legacy !== '') {
      return legacy
    }
  }

  if (fallback !== undefined && fallback !== null) {
    return fallback
  }
  return CONFIG[key]
}

/**
 * 规范化文章链接，支持外链 href 与相对 slug。
 * @param {object} post
 * @returns {string}
 */
export function getPostHref(post) {
  if (!post) return '#'
  if (post.href) return post.href
  if (post.slug) return post.slug.startsWith('/') ? post.slug : `/${post.slug}`
  return '#'
}
