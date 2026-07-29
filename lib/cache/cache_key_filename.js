import { createHash } from 'crypto'

export const MAX_CACHE_KEY_FILE_STEM_LENGTH = 120

export function getCacheKeyFileStem(
  key,
  { fallback = 'cache', maxLength = MAX_CACHE_KEY_FILE_STEM_LENGTH } = {}
) {
  const rawKey = String(key ?? '')
  const normalizedKey =
    rawKey
      .replace(/[^a-z0-9_-]/gi, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '') || fallback

  const hash = createHash('sha256').update(rawKey).digest('hex').slice(0, 20)
  const prefixBudget = Math.max(8, maxLength - hash.length - 2)
  const prefix = normalizedKey.slice(0, prefixBudget) || fallback

  return `${prefix}__${hash}`
}
