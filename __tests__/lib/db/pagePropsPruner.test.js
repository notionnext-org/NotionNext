/**
 * @jest-environment node
 */

jest.mock('notion-client', () => ({
  NotionAPI: jest.fn()
}))
jest.mock('@/lib/db/notion/getNotionAPI', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('notion-utils', () => ({
  idToUuid: id => String(id || ''),
  getDateValue: () => ({}),
  getTextContent: val =>
    Array.isArray(val) ? val.map(part => (Array.isArray(part) ? part[0] : part)).join('') : ''
}))
jest.mock('@/lib/db/notion/getPostBlocks', () => ({
  fetchInBatches: jest.fn(),
  fetchNotionPageBlocks: jest.fn(),
  formatNotionBlock: b => b
}))
jest.mock('@/lib/db/notion/getNotionPost', () => ({
  fetchPageFromNotion: jest.fn()
}))
jest.mock('@/lib/db/notion/getAllPageIds', () => ({
  __esModule: true,
  default: () => ['row-1']
}))
jest.mock('@/lib/db/notion/mapImage', () => ({
  compressImage: url => url,
  mapImgUrl: url => url
}))
jest.mock('@/lib/plugins/algolia', () => ({
  uploadDataToAlgolia: jest.fn()
}))
jest.mock('@/lib/pwa.server', () => ({
  writePwaManifest: jest.fn()
}))
jest.mock('@/lib/db/notion/memberDataSource', () => ({
  fetchMembersFromOfficialAPI: jest.fn(async () => [])
}))
jest.mock('@/lib/plugins/mailEncrypt', () => ({
  encryptEmail: value => value
}))

import { cleanCustomMenus, getLinkPages, getNavPages } from '@/lib/db/SiteDataApi'
import { parseConfigFromPage } from '@/lib/db/notion/getNotionConfig'
import { prunePagePropsForRoute } from '@/lib/db/pagePropsPruner'

const makeNavPost = (index, overrides = {}) => ({
  short_id: `short-${index}`,
  title: `Post ${index}`,
  slug: `post-${index}`,
  href: `/post-${index}`,
  category: 'AI 协作与工程',
  tags: index % 5 === 0 ? ['推荐'] : ['工程'],
  summary: `Summary for post ${index}`.repeat(10),
  pageCoverThumbnail: `https://img.example.com/${index}.jpg`,
  pageIcon: '📝',
  publishDate: 1700000000000 + index * 100000,
  lastEditedDate: 1700000000000 + index * 200000,
  ext: {},
  ...overrides
})

describe('payload slimming contracts', () => {
  const originalSiteMode = process.env.NEXT_PUBLIC_SITE_MODE
  const originalThemeSwitch = process.env.NEXT_PUBLIC_THEME_SWITCH

  afterEach(() => {
    if (originalSiteMode === undefined) delete process.env.NEXT_PUBLIC_SITE_MODE
    else process.env.NEXT_PUBLIC_SITE_MODE = originalSiteMode
    if (originalThemeSwitch === undefined) delete process.env.NEXT_PUBLIC_THEME_SWITCH
    else process.env.NEXT_PUBLIC_THEME_SWITCH = originalThemeSwitch
  })

  it('shrinks getLinkPages to id + href only and omits empty fields in getNavPages', () => {
    const allPages = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        type: 'Post',
        status: 'Published',
        title: 'Hello',
        slug: 'hello',
        href: '/hello',
        pageCoverThumbnail: '',
        category: null,
        tags: [],
        summary: null,
        pageIcon: '',
        ext: {}
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        type: 'Page',
        status: 'Published',
        title: 'About',
        slug: 'about',
        href: '/about'
      },
      {
        id: '33333333-3333-3333-3333-333333333333',
        type: 'Post',
        status: 'Draft',
        title: 'Draft',
        slug: 'draft',
        href: '/draft'
      }
    ]

    const linkPages = getLinkPages({ allPages })
    expect(linkPages).toEqual([
      { id: '11111111-1111-1111-1111-111111111111', href: '/hello' },
      { id: '22222222-2222-2222-2222-222222222222', href: '/about' }
    ])

    const navPages = getNavPages({ allPages })
    expect(navPages).toEqual([
      {
        id: '11111111-1111-1111-1111-111111111111',
        title: 'Hello',
        slug: 'hello',
        href: '/hello'
      }
    ])
  })

  it('removes duplicated INLINE_CONFIG key after merging into NOTION_CONFIG', () => {
    const pageRecordMap = {
      block: {
        'db-1': {
          value: {
            type: 'collection_view',
            collection_id: 'col-1',
            view_ids: ['v-1']
          }
        },
        'row-1': {
          value: {
            properties: {
              k_enable: [['Yes']],
              k_name: [['INLINE_CONFIG']],
              k_value: [['{"TITLE":"Merged Title","THEME":"editorial"}']]
            }
          }
        }
      },
      collection: {
        'col-1': {
          value: {
            schema: {
              k_enable: { name: 'Enable', type: 'text' },
              k_name: { name: 'Name', type: 'title' },
              k_value: { name: 'Value', type: 'text' }
            }
          }
        }
      },
      collection_query: {},
      collection_view: {}
    }

    const parsed = parseConfigFromPage(pageRecordMap, ['db-1'])
    expect(parsed.TITLE).toBe('Merged Title')
    expect(parsed.THEME).toBe('editorial')
    expect(parsed).not.toHaveProperty('INLINE_CONFIG')
  })

  it('recursively strips bulky fields from customMenu and subMenus', () => {
    const cleaned = cleanCustomMenus([
      {
        id: 'menu-1',
        title: 'Guide',
        href: '/guide',
        show: true,
        pageCover: 'https://img.example.com/big.jpg',
        summary: 'unused',
        password: 'secret',
        subMenus: [
          {
            id: 'sub-1',
            title: 'Sub',
            href: '/sub',
            icon: 'fas fa-book',
            pageCoverThumbnail: 'https://img.example.com/sub.jpg',
            ext: { note: 'drop me' }
          }
        ]
      }
    ])

    expect(cleaned).toEqual([
      {
        title: 'Guide',
        href: '/guide',
        show: true,
        subMenus: [
          {
            title: 'Sub',
            href: '/sub',
            icon: 'fas fa-book'
          }
        ]
      }
    ])

    const withNestedChildren = cleanCustomMenus([
      {
        title: 'Root',
        href: '/root',
        children: [{ password: 'secret', pageCover: 'huge' }]
      }
    ])
    expect(withNestedChildren[0]).not.toHaveProperty('children')
  })

  it('prunes editorial index across 280 posts cleanly and removes nav from inner pages', () => {
    const categories = [
      'AI 协作与工程',
      '交易与风险认知',
      '思维认知与随笔',
      '一人公司与建站',
      '技术归档'
    ]
    const allNavPages = Array.from({ length: 280 }, (_, idx) =>
      makeNavPost(idx, { category: categories[idx % categories.length] })
    )
    const rawSize = Buffer.byteLength(JSON.stringify(allNavPages), 'utf8')

    const indexProps = {
      NOTION_CONFIG: { THEME: 'editorial', THEME_SWITCH: false },
      allNavPages,
      allLinkPages: [{ short_id: 'a', href: '/a' }],
      allMembers: [],
      allEvents: []
    }
    prunePagePropsForRoute(indexProps, { route: 'index' })

    expect(indexProps.allNavPages.length).toBeLessThanOrEqual(20)
    expect(indexProps.allNavPages.every(item => !('ext' in item))).toBe(true)
    expect(indexProps).not.toHaveProperty('allLinkPages')
    expect(indexProps).not.toHaveProperty('allMembers')
    expect(indexProps).not.toHaveProperty('allEvents')

    const prunedSize = Buffer.byteLength(JSON.stringify(indexProps), 'utf8')
    expect(prunedSize).toBeLessThan(rawSize / 5)
    expect(prunedSize).toBeLessThan(40 * 1024)

    // 幂等校验
    const snapshot = JSON.parse(JSON.stringify(indexProps))
    prunePagePropsForRoute(indexProps, { route: 'index' })
    expect(indexProps).toEqual(snapshot)

    // 文章页（关闭右键随机跳转）将 allNavPages 置空数组保持类型契约，保留 allLinkPages
    const slugProps = {
      NOTION_CONFIG: {
        THEME: 'editorial',
        THEME_SWITCH: false,
        CUSTOM_RIGHT_CLICK_CONTEXT_MENU: false
      },
      post: { blockMap: { block: {} } },
      allNavPages,
      allLinkPages: [{ short_id: 'a', href: '/a' }]
    }
    prunePagePropsForRoute(slugProps, { route: 'slug' })
    expect(slugProps.allNavPages).toEqual([])
    expect(slugProps.allLinkPages).toEqual([{ short_id: 'a', href: '/a' }])

    // POST_LIST_PREVIEW=true 且无公告块时，若 posts 含 blockMap 仍必须保留 allLinkPages
    const previewListProps = {
      NOTION_CONFIG: {
        THEME: 'editorial',
        THEME_SWITCH: false,
        CUSTOM_RIGHT_CLICK_CONTEXT_MENU: false
      },
      posts: [{ slug: 'p1', blockMap: { block: {} } }],
      allNavPages: [],
      allLinkPages: [{ short_id: 'a', href: '/a' }]
    }
    prunePagePropsForRoute(previewListProps, { route: 'index' })
    expect(previewListProps.allLinkPages).toEqual([{ short_id: 'a', href: '/a' }])
  })

  it('preserves magzine head 8 slots so slice(8) category grouping stays exact', () => {
    const allNavPages = Array.from({ length: 30 }, (_, idx) =>
      makeNavPost(idx, {
        category: idx % 2 === 0 ? '科技' : '生活',
        tags: idx === 2 || idx === 15 ? ['推荐'] : []
      })
    )
    const props = {
      NOTION_CONFIG: { THEME: 'magzine', THEME_SWITCH: false },
      categoryOptions: [{ name: '科技' }, { name: '生活' }],
      allNavPages
    }
    prunePagePropsForRoute(props, { route: 'index' })

    expect(props.allNavPages.slice(0, 8).map(i => i.slug)).toEqual(
      allNavPages.slice(0, 8).map(i => i.slug)
    )
    expect(props.allNavPages[2].tags).toEqual(['推荐'])
    expect(props.allNavPages[0]).toEqual({ slug: 'post-0' })
    expect(props.allNavPages.slice(8).filter(i => i.category === '科技').length).toBe(4)
    expect(props.allNavPages.slice(8).filter(i => i.category === '生活').length).toBe(4)

    // 显式空串 MAGZINE_HOME_HIDDEN_CATEGORY='' 不得回退成隐藏「分享杂文」
    const showAllProps = {
      NOTION_CONFIG: {
        THEME: 'magzine',
        THEME_SWITCH: false,
        MAGZINE_HOME_HIDDEN_CATEGORY: ''
      },
      categoryOptions: [{ name: '分享杂文' }],
      allNavPages: Array.from({ length: 12 }, (_, idx) =>
        makeNavPost(idx, { category: '分享杂文', tags: [] })
      )
    }
    prunePagePropsForRoute(showAllProps, { route: 'index' })
    expect(showAllProps.allNavPages.slice(8)).toHaveLength(4)

    // magzine 404 无推荐文章时必须保持 [] 数组而非 undefined
    const magzine404 = {
      NOTION_CONFIG: {
        THEME: 'magzine',
        THEME_SWITCH: false,
        CUSTOM_RIGHT_CLICK_CONTEXT_MENU: false
      },
      allNavPages: [makeNavPost(0, { tags: ['其他'] })]
    }
    prunePagePropsForRoute(magzine404, { route: '404' })
    expect(magzine404.allNavPages).toEqual([])
  })

  it('covers gitbook, nav, game, heo, starter, proxio, commerce, photo, endspace, tangly, THEME_SWITCH and context menu', () => {
    const baseNav = Array.from({ length: 12 }, (_, idx) =>
      makeNavPost(idx, {
        tags: idx === 1 ? ['推荐'] : ['tag'],
        ext: idx === 0 ? { video: 'https://v.example.com/a.mp4', unused: 'x' } : {}
      })
    )

    const gitbook = { NOTION_CONFIG: { THEME: 'gitbook' }, allNavPages: baseNav }
    prunePagePropsForRoute(gitbook, { route: 'slug' })
    expect(Object.keys(gitbook.allNavPages[0]).sort()).toEqual([
      'category',
      'href',
      'lastEditedDate',
      'pageIcon',
      'short_id',
      'title'
    ])

    const nav = { NOTION_CONFIG: { THEME: 'nav' }, allNavPages: baseNav }
    prunePagePropsForRoute(nav, { route: 'index' })
    expect(Object.keys(nav.allNavPages[0]).sort()).toEqual([
      'category',
      'href',
      'pageIcon',
      'slug',
      'summary',
      'title'
    ])

    const game = { NOTION_CONFIG: { THEME: 'game' }, allNavPages: baseNav }
    prunePagePropsForRoute(game, { route: 'slug' })
    expect(game.allNavPages[0].ext).toEqual({ video: 'https://v.example.com/a.mp4' })
    expect(game.allNavPages[1]).not.toHaveProperty('ext')

    const heo = { NOTION_CONFIG: { THEME: 'heo' }, allNavPages: baseNav }
    prunePagePropsForRoute(heo, { route: 'index' })
    expect(heo.allNavPages).toHaveLength(12)
    expect(heo.allNavPages[0]).toEqual({ slug: 'post-0' })
    expect(heo.allNavPages[1].title).toBe('Post 1')

    const starter = { NOTION_CONFIG: { THEME: 'starter', STARTER_BLOG_COUNT: 3 }, allNavPages: baseNav }
    prunePagePropsForRoute(starter, { route: 'index' })
    expect(starter.allNavPages).toHaveLength(3)

    const proxio = { NOTION_CONFIG: { THEME: 'proxio', PROXIO_BLOG_COUNT: 2 }, allNavPages: baseNav }
    prunePagePropsForRoute(proxio, { route: 'index' })
    expect(proxio.allNavPages).toHaveLength(2)

    const commerce = { NOTION_CONFIG: { THEME: 'commerce' }, allNavPages: baseNav }
    prunePagePropsForRoute(commerce, { route: 'index' })
    expect(commerce.allNavPages).toHaveLength(9)

    const photo404 = { NOTION_CONFIG: { THEME: 'photo' }, allNavPages: baseNav }
    prunePagePropsForRoute(photo404, { route: '404' })
    expect(Object.keys(photo404.allNavPages[0])).toEqual(['publishDate'])

    const endspaceSearch = { NOTION_CONFIG: { THEME: 'endspace' }, allNavPages: baseNav }
    prunePagePropsForRoute(endspaceSearch, { route: 'search' })
    expect(endspaceSearch.allNavPages).toHaveLength(12)
    const endspaceIndex = {
      NOTION_CONFIG: { THEME: 'endspace', CUSTOM_RIGHT_CLICK_CONTEXT_MENU: false },
      allNavPages: baseNav
    }
    prunePagePropsForRoute(endspaceIndex, { route: 'index' })
    expect(endspaceIndex.allNavPages).toEqual([])

    const tangly = {
      NOTION_CONFIG: { THEME: 'tangly', CUSTOM_RIGHT_CLICK_CONTEXT_MENU: false },
      allNavPages: baseNav
    }
    prunePagePropsForRoute(tangly, { route: 'index' })
    expect(tangly.allNavPages).toEqual([])

    delete process.env.NEXT_PUBLIC_SITE_MODE
    const switcherOn = {
      NOTION_CONFIG: { THEME: 'tangly', THEME_SWITCH: true },
      allNavPages: baseNav
    }
    prunePagePropsForRoute(switcherOn, { route: 'index' })
    expect(switcherOn.allNavPages).toHaveLength(12)

    process.env.NEXT_PUBLIC_THEME_SWITCH = 'false'
    const envOverridesNotionSwitch = {
      NOTION_CONFIG: {
        THEME: 'tangly',
        THEME_SWITCH: true,
        CUSTOM_RIGHT_CLICK_CONTEXT_MENU: false
      },
      allNavPages: baseNav
    }
    prunePagePropsForRoute(envOverridesNotionSwitch, { route: 'index' })
    expect(envOverridesNotionSwitch.allNavPages).toEqual([])
    delete process.env.NEXT_PUBLIC_THEME_SWITCH

    const contextMenu = {
      NOTION_CONFIG: { THEME: 'tangly', CUSTOM_RIGHT_CLICK_CONTEXT_MENU: true },
      allNavPages: baseNav
    }
    prunePagePropsForRoute(contextMenu, { route: 'index' })
    expect(contextMenu.allNavPages[0]).toEqual({ slug: 'post-0' })

    const contextMenuNoRandom = {
      NOTION_CONFIG: {
        THEME: 'tangly',
        CUSTOM_RIGHT_CLICK_CONTEXT_MENU: true,
        CUSTOM_RIGHT_CLICK_CONTEXT_MENU_RANDOM_POST: false
      },
      allNavPages: baseNav
    }
    prunePagePropsForRoute(contextMenuNoRandom, { route: 'index' })
    expect(contextMenuNoRandom.allNavPages).toEqual([])
  })
})
