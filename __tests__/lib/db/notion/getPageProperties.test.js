/**
 * @jest-environment node
 */

import BLOG from '@/blog.config'
import getPageProperties, {
  adjustPageProperties
} from '@/lib/db/notion/getPageProperties'
import { getDateValue, getTextContent } from 'notion-utils'

jest.mock('notion-utils', () => ({
  getDateValue: jest.fn(),
  getTextContent: jest.fn()
}))

jest.mock('@/lib/db/notion/getNotionAPI', () => ({
  __esModule: true,
  default: {
    getUsers: jest.fn()
  }
}))

describe('adjustPageProperties', () => {
  it('uses category mapping for pages only when the page category is mapped', () => {
    const NOTION_CONFIG = {
      POST_URL_PREFIX: '%category%/%year%/%month%/%day%',
      POST_URL_PREFIX_MAPPING_CATEGORY: {
        Guide: 'manual'
      },
      PSEUDO_STATIC: false
    }

    const mappedPage = {
      id: 'page-id',
      type: 'Page',
      slug: 'a-manual',
      category: 'Guide'
    }
    const plainPage = {
      id: 'plain-id',
      type: 'Page',
      slug: 'a-book',
      category: 'Book'
    }

    adjustPageProperties(mappedPage, NOTION_CONFIG)
    adjustPageProperties(plainPage, NOTION_CONFIG)

    expect(mappedPage.slug).toBe('manual/a-manual')
    expect(mappedPage.href).toBe('/manual/a-manual')
    expect(plainPage.slug).toBe('a-book')
    expect(plainPage.href).toBe('/a-book')
  })

  it('keeps date segments for mapped pages that have a Date', () => {
    const NOTION_CONFIG = {
      POST_URL_PREFIX: '%category%/%year%/%month%/%day%',
      POST_URL_PREFIX_MAPPING_CATEGORY: { Guide: 'manual' },
      PSEUDO_STATIC: false
    }
    const page = {
      id: 'page-id',
      type: 'Page',
      slug: 'a-manual',
      category: 'Guide',
      date: { start_date: '2026-08-01' },
      publishDay: '2026-08-01'
    }

    adjustPageProperties(page, NOTION_CONFIG)

    expect(page.slug).toBe('manual/2026/08/01/a-manual')
    expect(page.href).toBe('/manual/2026/08/01/a-manual')
  })

  it('falls back to /category/slug for mapped pages without a Date even when publishDay came from created_time', () => {
    const NOTION_CONFIG = {
      POST_URL_PREFIX: '%category%/%year%/%month%/%day%',
      POST_URL_PREFIX_MAPPING_CATEGORY: { Guide: 'manual' },
      PSEUDO_STATIC: false
    }
    const page = {
      id: 'page-id',
      type: 'Page',
      slug: 'a-manual',
      category: 'Guide',
      publishDay: '2026-08-01'
    }

    adjustPageProperties(page, NOTION_CONFIG)

    expect(page.slug).toBe('manual/a-manual')
    expect(page.href).toBe('/manual/a-manual')
  })
})

describe('getPageProperties empty cover fallback with RANDOM_IMAGE_URL', () => {
  const originalRandomImageUrl = BLOG.RANDOM_IMAGE_URL
  const originalRandomImageReplaceText = BLOG.RANDOM_IMAGE_REPLACE_TEXT
  const originalNotionHost = BLOG.NOTION_HOST

  const schema = {
    title: { name: 'title', type: 'title' },
    type: { name: 'type', type: 'select' },
    status: { name: 'status', type: 'select' }
  }

  const createPageBlock = ({ id, type, pageCover }) => ({
    id,
    created_time: 1700000000000,
    last_edited_time: 1700000000000,
    format: pageCover !== undefined ? { page_cover: pageCover } : {},
    properties: {
      title: [['Test Title']],
      type: [[type]],
      status: [['Published']]
    }
  })

  beforeEach(() => {
    getDateValue.mockReset()
    getTextContent.mockImplementation(val => val?.[0]?.[0] || '')
    BLOG.RANDOM_IMAGE_URL = ''
    BLOG.RANDOM_IMAGE_REPLACE_TEXT = 'images.unsplash.com'
  })

  afterEach(() => {
    BLOG.RANDOM_IMAGE_URL = originalRandomImageUrl
    BLOG.RANDOM_IMAGE_REPLACE_TEXT = originalRandomImageReplaceText
    BLOG.NOTION_HOST = originalNotionHost
  })

  it('keeps pageCover empty when RANDOM_IMAGE_URL is not configured', async () => {
    const props = await getPageProperties(
      'post-no-random',
      createPageBlock({ id: 'post-no-random', type: 'Post' }),
      schema
    )

    expect(props.pageCover).toBe('')
    expect(props.pageCoverThumbnail).toBe('')
    expect(props.pageIcon).toBe('')
  })

  it.each(['Post', 'Page'])(
    'assigns unique random cover for %s without page_cover even when RANDOM_IMAGE_REPLACE_TEXT is set',
    async type => {
      BLOG.RANDOM_IMAGE_URL = 'https://random.example/cover?size=large'
      BLOG.RANDOM_IMAGE_REPLACE_TEXT = 'images.unsplash.com'

      const propsA = await getPageProperties(
        'page-a',
        createPageBlock({ id: 'page-a', type }),
        schema
      )
      const propsB = await getPageProperties(
        'page-b',
        createPageBlock({ id: 'page-b', type, pageCover: '' }),
        schema
      )

      expect(propsA.pageCover).toBe(
        'https://random.example/cover?size=large&t=page-a'
      )
      expect(propsA.pageCoverThumbnail).toBe(
        'https://random.example/cover?size=large&t=page-a'
      )
      expect(propsB.pageCover).toBe(
        'https://random.example/cover?size=large&t=page-b'
      )
      expect(propsB.pageCoverThumbnail).toBe(
        'https://random.example/cover?size=large&t=page-b'
      )
      expect(propsA.pageIcon).toBe('')
    }
  )

  it('preserves explicit non-matching cover when RANDOM_IMAGE_REPLACE_TEXT does not match', async () => {
    BLOG.RANDOM_IMAGE_URL = 'https://random.example/cover'
    BLOG.RANDOM_IMAGE_REPLACE_TEXT = 'images.unsplash.com'

    const props = await getPageProperties(
      'post-explicit',
      createPageBlock({
        id: 'post-explicit',
        type: 'Post',
        pageCover: 'https://cdn.example.com/custom-cover.png'
      }),
      schema
    )

    expect(props.pageCover).toContain(`${BLOG.NOTION_HOST}/image/`)
    expect(props.pageCover).not.toContain('random.example')
  })

  it.each(['Menu', 'SubMenu', 'Notice', 'CONFIG'])(
    'does not assign random cover to non-content type %s',
    async type => {
      BLOG.RANDOM_IMAGE_URL = 'https://random.example/cover'

      const props = await getPageProperties(
        `item-${type}`,
        createPageBlock({ id: `item-${type}`, type }),
        schema
      )

      expect(props.pageCover).toBe('')
      expect(props.pageCoverThumbnail).toBe('')
    }
  )
})
