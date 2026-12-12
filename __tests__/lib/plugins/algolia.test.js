/** @jest-environment node */
const mockGetObject = jest.fn()
const mockGetObjects = jest.fn()
const mockSaveObject = jest.fn()
const mockDeleteObjects = jest.fn()
const mockBrowseObjects = jest.fn()

jest.mock('@/blog.config', () => ({
  ALGOLIA_APP_ID: 'test-app',
  ALGOLIA_ADMIN_APP_KEY: 'test-admin-key',
  ALGOLIA_INDEX: 'test-index',
  NOTION_PAGE_ID: 'single-database-id'
}))
jest.mock('algoliasearch', () => () => ({
  initIndex: () => ({
    getObject: (...args) => mockGetObject(...args),
    getObjects: (...args) => mockGetObjects(...args),
    saveObject: (...args) => mockSaveObject(...args),
    deleteObjects: (...args) => mockDeleteObjects(...args),
    browseObjects: (...args) => mockBrowseObjects(...args)
  })
}))
jest.mock('@/lib/db/notion/getPageContentText', () => ({
  getPageContentText: jest.fn(() => 'body text')
}))

import mockBlogConfig from '@/blog.config'
import {
  checkDataFromAlgolia,
  generateAlgoliaSearch,
  isIndexableAlgoliaPost,
  uploadDataToAlgolia
} from '@/lib/plugins/algolia'

const makePublishedPost = (id, overrides = {}) => ({
  id,
  title: `Post ${id}`,
  slug: `post-${id}`,
  status: 'Published',
  type: 'Post',
  lastEditedDate: '2026-12-01T00:00:00.000Z',
  blockMap: { block: {} },
  ...overrides
})

const makeWaitable = result => ({
  wait: jest.fn().mockResolvedValue(result)
})

beforeEach(() => {
  jest.clearAllMocks()
  Object.assign(mockBlogConfig, {
    ALGOLIA_APP_ID: 'test-app',
    ALGOLIA_ADMIN_APP_KEY: 'test-admin-key',
    ALGOLIA_INDEX: 'test-index',
    NOTION_PAGE_ID: 'single-database-id'
  })
  mockGetObject.mockRejectedValue(new Error('not found'))
  mockGetObjects.mockResolvedValue({ results: [] })
  mockSaveObject.mockImplementation(record => makeWaitable({ objectID: record.objectID }))
  mockDeleteObjects.mockImplementation(ids => makeWaitable({ objectIDs: ids }))
  mockBrowseObjects.mockResolvedValue(undefined)
})

describe('isIndexableAlgoliaPost', () => {
  test('accepts published Post and Page entries without password', () => {
    expect(isIndexableAlgoliaPost(makePublishedPost('p1'))).toBe(true)
    expect(isIndexableAlgoliaPost(makePublishedPost('pg1', { type: 'Page' }))).toBe(true)
  })

  test('rejects EmptyData oops placeholder, passworded, non-Published, and non-content types', () => {
    expect(isIndexableAlgoliaPost(null)).toBe(false)
    expect(isIndexableAlgoliaPost(makePublishedPost('1'))).toBe(false)
    expect(isIndexableAlgoliaPost(makePublishedPost('x', { slug: 'oops' }))).toBe(false)
    expect(isIndexableAlgoliaPost(makePublishedPost('x', { password: 'secret' }))).toBe(false)
    expect(isIndexableAlgoliaPost(makePublishedPost('x', { status: 'Invisible' }))).toBe(false)
    expect(isIndexableAlgoliaPost(makePublishedPost('x', { status: 'Draft' }))).toBe(false)
    expect(isIndexableAlgoliaPost(makePublishedPost('x', { type: 'Menu' }))).toBe(false)
    expect(isIndexableAlgoliaPost(makePublishedPost('x', { type: 'Config' }))).toBe(false)
  })
})

describe('uploadDataToAlgolia & generateAlgoliaSearch', () => {
  test('skips Invisible, Draft, encrypted and Menu records', async () => {
    await generateAlgoliaSearch({
      allPages: [
        makePublishedPost('keep-1'),
        makePublishedPost('inv-1', { status: 'Invisible' }),
        makePublishedPost('draft-1', { status: 'Draft' }),
        makePublishedPost('lock-1', { password: 'hash' }),
        makePublishedPost('menu-1', { type: 'Menu' })
      ]
    })

    expect(mockSaveObject).toHaveBeenCalledTimes(1)
    expect(mockSaveObject.mock.calls[0][0].objectID).toBe('keep-1')
  })

  test('skips safely when Algolia config is missing', async () => {
    mockBlogConfig.ALGOLIA_ADMIN_APP_KEY = null
    const res = await uploadDataToAlgolia(makePublishedPost('keep-1'))
    expect(res).toBeNull()
    expect(mockSaveObject).not.toHaveBeenCalled()
  })
})

describe('checkDataFromAlgolia', () => {
  test('skips safely when Algolia config is incomplete', async () => {
    mockBlogConfig.ALGOLIA_ADMIN_APP_KEY = ''
    const res = await checkDataFromAlgolia({ allPages: [makePublishedPost('a')] })
    expect(res).toEqual({ skipped: true, reason: 'missing-config', deletedIds: [] })
    expect(mockBrowseObjects).not.toHaveBeenCalled()
    expect(mockDeleteObjects).not.toHaveBeenCalled()
  })

  test('aborts pruning on empty allPages or EmptyData oops fallback', async () => {
    const emptyRes = await checkDataFromAlgolia({ allPages: [] })
    expect(emptyRes).toEqual({
      skipped: true,
      reason: 'empty-or-invalid-source',
      deletedIds: []
    })

    const oopsRes = await checkDataFromAlgolia({
      allPages: [{ id: 1, slug: 'oops', status: 'Published', type: 'Post' }]
    })
    expect(oopsRes).toEqual({
      skipped: true,
      reason: 'empty-or-invalid-source',
      deletedIds: []
    })
    expect(mockBrowseObjects).not.toHaveBeenCalled()
    expect(mockDeleteObjects).not.toHaveBeenCalled()
  })

  test('deletes removed, Draft, and Invisible records by diffing browseObjects', async () => {
    mockBrowseObjects.mockImplementation(({ batch }) => {
      batch([
        { objectID: 'pub-1' },
        { objectID: 'pub-2' },
        { objectID: 'deleted-old-1' },
        { objectID: 'inv-1' },
        { objectID: 'menu-1' }
      ])
      return Promise.resolve()
    })

    const res = await checkDataFromAlgolia({
      allPages: [
        makePublishedPost('pub-1'),
        makePublishedPost('pub-2'),
        makePublishedPost('inv-1', { status: 'Invisible' }),
        makePublishedPost('menu-1', { type: 'Menu' })
      ]
    })

    expect(mockDeleteObjects).toHaveBeenCalledTimes(1)
    expect(mockDeleteObjects).toHaveBeenCalledWith(['deleted-old-1', 'inv-1', 'menu-1'])
    expect(res.deletedIds).toEqual(['deleted-old-1', 'inv-1', 'menu-1'])
  })

  test('protects multi-language NOTION_PAGE_ID builds from cross-locale full pruning', async () => {
    mockBlogConfig.NOTION_PAGE_ID = 'zh-id,en:en-id'
    mockGetObjects.mockResolvedValue({ results: [{ objectID: 'inv-1' }, null] })

    const res = await checkDataFromAlgolia({
      allPages: [
        makePublishedPost('pub-1'),
        makePublishedPost('inv-1', { status: 'Invisible' })
      ]
    })

    expect(res.skippedFullPrune).toBe(true)
    expect(res.deletedIds).toEqual(['inv-1'])
    expect(mockBrowseObjects).not.toHaveBeenCalled()
    expect(mockDeleteObjects).toHaveBeenCalledWith(['inv-1'])
  })

  test('aborts when stale ratio exceeds maxDeleteRatio unless force=true', async () => {
    const remoteHits = Array.from({ length: 12 }, (_, idx) => ({ objectID: `id-${idx}` }))
    mockBrowseObjects.mockImplementation(({ batch }) => {
      batch(remoteHits)
      return Promise.resolve()
    })

    const pages = [makePublishedPost('id-0'), makePublishedPost('id-1')]

    const aborted = await checkDataFromAlgolia({ allPages: pages })
    expect(aborted).toEqual({
      aborted: true,
      reason: 'delete-ratio-exceeded',
      staleCount: 10,
      remoteCount: 12,
      deletedIds: []
    })
    expect(mockDeleteObjects).not.toHaveBeenCalled()

    const forced = await checkDataFromAlgolia({ allPages: pages }, { force: true })
    expect(forced.aborted).toBe(false)
    expect(forced.deletedIds).toHaveLength(10)
  })
})
