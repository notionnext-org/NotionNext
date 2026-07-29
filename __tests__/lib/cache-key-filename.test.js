import fs from 'fs'
import path from 'path'
import {
  getCacheKeyFileStem,
  MAX_CACHE_KEY_FILE_STEM_LENGTH
} from '@/lib/cache/cache_key_filename'
import { getBuildSessionPath, getNotionCacheRoot } from '@/lib/cache/build_session'
import { withFileLock } from '@/lib/cache/file_lock'
import { cleanCache, getCache, setCache } from '@/lib/cache/local_file_cache'

const LONG_MULTI_SITE_KEY = [
  '201e45c4-da1e-81d7-9e06-000b0ad45278',
  '301e45c4-da1e-81d7-9e06-000b0ad45278',
  '401e45c4-da1e-81d7-9e06-000b0ad45278',
  '501e45c4-da1e-81d7-9e06-000b0ad45278',
  '601e45c4-da1e-81d7-9e06-000b0ad45278',
  '701e45c4-da1e-81d7-9e06-000b0ad45278'
].join(',')

describe('cache key filename helpers', () => {
  beforeEach(() => {
    cleanCache()
    fs.rmSync(getBuildSessionPath('locks'), { recursive: true, force: true })
  })

  afterAll(() => {
    cleanCache()
    fs.rmSync(getBuildSessionPath('locks'), { recursive: true, force: true })
  })

  it('produces stable bounded file stems for long cache keys', () => {
    const stem = getCacheKeyFileStem(`global_data_default_${LONG_MULTI_SITE_KEY}`)

    expect(stem).toBe(
      getCacheKeyFileStem(`global_data_default_${LONG_MULTI_SITE_KEY}`)
    )
    expect(stem.length).toBeLessThanOrEqual(MAX_CACHE_KEY_FILE_STEM_LENGTH)
    expect(stem).toContain('__')
  })

  it('persists file cache entries for long keys without overflowing file names', () => {
    const cacheKey = `global_data_default_${LONG_MULTI_SITE_KEY}`
    const payload = { ok: true }

    setCache(cacheKey, payload)

    expect(getCache(cacheKey)).toEqual(payload)

    const cacheDir = path.join(getNotionCacheRoot(), 'data')
    const cacheFiles = fs.readdirSync(cacheDir)

    expect(cacheFiles).toHaveLength(1)
    expect(cacheFiles[0]).toMatch(/\.json$/)
    expect(cacheFiles[0].length).toBeLessThanOrEqual(
      MAX_CACHE_KEY_FILE_STEM_LENGTH + '.json'.length
    )
  })

  it('allows file locks to use long cache keys safely', async () => {
    const lockKey = `site_${LONG_MULTI_SITE_KEY}`

    const result = await withFileLock(
      lockKey,
      () => 'locked',
      () => null,
      200
    )

    expect(result).toBe('locked')
    const lockDir = getBuildSessionPath('locks')
    const lockFiles = fs.existsSync(lockDir) ? fs.readdirSync(lockDir) : []
    expect(lockFiles).toHaveLength(0)
  })
})
