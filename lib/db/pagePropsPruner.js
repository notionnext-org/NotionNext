import BLOG from '@/blog.config'

const DEFAULT_EDITORIAL_PILLARS = [
  'AI 协作与工程',
  '交易与风险认知',
  '思维认知与随笔',
  '一人公司与建站'
]
const DEFAULT_EDITORIAL_HIDDEN_CATEGORIES = ['技术归档', '技术工具']

const isTruthySwitch = value => value === true || value === 'true'

const hasConfigValue = value =>
  value !== undefined && value !== null && value !== ''

const parseListConfig = (raw, fallback) => {
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    } catch {
      return raw
        .split(',')
        .map(item => item.trim())
        .filter(Boolean)
    }
  }
  return fallback
}

const getRawConfig = (notionConfig, key, fallback) => {
  if (hasConfigValue(notionConfig?.[key])) return notionConfig[key]
  if (hasConfigValue(BLOG?.[key])) return BLOG[key]
  return fallback
}

const getRawConfigAllowEmpty = (notionConfig, key, fallback) => {
  if (notionConfig?.[key] !== undefined && notionConfig?.[key] !== null) {
    return notionConfig[key]
  }
  if (BLOG?.[key] !== undefined && BLOG?.[key] !== null) return BLOG[key]
  return fallback
}

const getEditorialConfigAllowEmpty = (notionConfig, key, fallback) => {
  if (notionConfig?.[key] !== undefined && notionConfig?.[key] !== null) {
    return notionConfig[key]
  }
  if (typeof key === 'string' && key.startsWith('EDITORIAL_')) {
    const legacyKey = key.replace(/^EDITORIAL_/, 'MAGZINE_')
    if (
      notionConfig?.[legacyKey] !== undefined &&
      notionConfig?.[legacyKey] !== null
    ) {
      return notionConfig[legacyKey]
    }
  }
  if (BLOG?.[key] !== undefined && BLOG?.[key] !== null) return BLOG[key]
  return fallback
}

const getEditorialConfig = (notionConfig, key, fallback) => {
  if (hasConfigValue(notionConfig?.[key])) return notionConfig[key]
  if (typeof key === 'string' && key.startsWith('EDITORIAL_')) {
    const legacyKey = key.replace(/^EDITORIAL_/, 'MAGZINE_')
    if (hasConfigValue(notionConfig?.[legacyKey])) {
      return notionConfig[legacyKey]
    }
  }
  if (hasConfigValue(BLOG?.[key])) return BLOG[key]
  return fallback
}

const resolvePrunerTheme = (props, explicitTheme) => {
  const raw = explicitTheme || props?.NOTION_CONFIG?.THEME || BLOG.THEME || ''
  return String(raw).split(',')[0].trim().toLowerCase()
}

const pickDefinedFields = (item, fields) => {
  if (!item || typeof item !== 'object') return item
  const picked = {}
  for (const field of fields) {
    const value = item[field]
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value) && value.length === 0) continue
    picked[field] = value
  }
  return picked
}

const compactNavPages = (items, fields) =>
  items.map(item => pickDefinedFields(item, fields))

const getPostTimestamp = post => {
  const raw = post?.date?.start_date || post?.publishDay || post?.lastEditedDay || ''
  const ts = Date.parse(raw)
  return Number.isNaN(ts) ? 0 : ts
}

const sortEditorialPillarPosts = list =>
  [...list].sort((a, b) => {
    const aFeatured = (a?.tags || []).some(t => /必看|精选|推荐/.test(t)) ? 1 : 0
    const bFeatured = (b?.tags || []).some(t => /必看|精选|推荐/.test(t)) ? 1 : 0
    const aDate = String(a?.date?.start_date || a?.publishDay || '')
    const bDate = String(b?.date?.start_date || b?.publishDay || '')
    const aRecent = aDate >= '2025-01-01' ? 1 : 0
    const bRecent = bDate >= '2025-01-01' ? 1 : 0
    const scoreA = aFeatured * 2 + aRecent
    const scoreB = bFeatured * 2 + bRecent
    if (scoreA !== scoreB) return scoreB - scoreA
    return getPostTimestamp(b) - getPostTimestamp(a)
  })

const collectRecommendedIndexes = (
  items,
  { tag, count, sortByUpdate = false }
) => {
  const selected = new Set()
  if (!tag || count <= 0) return selected

  const ordered = items.map((item, idx) => ({ item, idx }))
  if (sortByUpdate) {
    ordered.sort(
      (a, b) =>
        new Date(b.item?.lastEditedDate || 0) -
        new Date(a.item?.lastEditedDate || 0)
    )
  }

  for (const entry of ordered) {
    if (selected.size >= count) break
    if (Array.isArray(entry.item?.tags) && entry.item.tags.includes(tag)) {
      selected.add(entry.idx)
    }
  }
  return selected
}

const pruneEditorialNavPages = (items, { route, notionConfig }) => {
  const recommendTag = getEditorialConfigAllowEmpty(
    notionConfig,
    'EDITORIAL_RECOMMEND_POST_TAG',
    '推荐'
  )
  const recommendCount =
    Number(
      getEditorialConfig(notionConfig, 'EDITORIAL_RECOMMEND_POST_COUNT', 4)
    ) || 4
  const recommendSortByUpdate = isTruthySwitch(
    getEditorialConfig(
      notionConfig,
      'EDITORIAL_RECOMMEND_POST_SORT_BY_UPDATE_TIME',
      false
    )
  )

  if (route === '404') {
    const recIndexes = collectRecommendedIndexes(items, {
      tag: recommendTag,
      count: recommendCount,
      sortByUpdate: recommendSortByUpdate
    })
    if (recIndexes.size === 0) return null
    return items
      .filter((_, idx) => recIndexes.has(idx))
      .map(item =>
        pickDefinedFields(item, [
          'short_id',
          'title',
          'summary',
          'category',
          'tags',
          'slug',
          'href',
          'pageIcon',
          'pageCoverThumbnail',
          'publishDate',
          'lastEditedDate'
        ])
      )
  }

  if (route !== 'index') return null

  const pillars = parseListConfig(
    getEditorialConfig(notionConfig, 'EDITORIAL_HOME_PILLARS', null),
    DEFAULT_EDITORIAL_PILLARS
  ).slice(0, 4)
  const hiddenCategories = new Set(
    parseListConfig(
      getEditorialConfig(notionConfig, 'EDITORIAL_HOME_HIDDEN_CATEGORIES', null),
      DEFAULT_EDITORIAL_HIDDEN_CATEGORIES
    )
  )

  const keepIndexes = new Set()
  const published = items
    .map((item, idx) => ({ item, idx }))
    .filter(
      ({ item }) =>
        item &&
        (!item.type || item.type === 'Post') &&
        !hiddenCategories.has(item.category)
    )

  for (const pillarName of pillars) {
    const matched = published
      .filter(({ item }) => item.category === pillarName)
      .map(({ item }) => item)
    const sorted = sortEditorialPillarPosts(matched).slice(0, 4)
    for (const selectedItem of sorted) {
      const idx = items.indexOf(selectedItem)
      if (idx >= 0) keepIndexes.add(idx)
    }
  }

  const recIndexes = collectRecommendedIndexes(items, {
    tag: recommendTag,
    count: recommendCount,
    sortByUpdate: recommendSortByUpdate
  })
  for (const idx of recIndexes) keepIndexes.add(idx)

  if (keepIndexes.size === 0) return null

  return items
    .filter((_, idx) => keepIndexes.has(idx))
    .map(item =>
      pickDefinedFields(item, [
        'short_id',
        'title',
        'summary',
        'category',
        'tags',
        'slug',
        'href',
        'pageIcon',
        'pageCoverThumbnail',
        'publishDate',
        'lastEditedDate'
      ])
    )
}

const pruneMagzineNavPages = (items, { route, notionConfig, categoryOptions }) => {
  const recommendTag = getRawConfigAllowEmpty(
    notionConfig,
    'MAGZINE_RECOMMEND_POST_TAG',
    '推荐'
  )
  const recommendCount =
    Number(getRawConfig(notionConfig, 'MAGZINE_RECOMMEND_POST_COUNT', 6)) || 6
  const recommendSortByUpdate = isTruthySwitch(
    getRawConfig(
      notionConfig,
      'MAGZINE_RECOMMEND_POST_SORT_BY_UPDATE_TIME',
      false
    )
  )

  const cardFields = [
    'short_id',
    'title',
    'category',
    'tags',
    'slug',
    'href',
    'pageIcon',
    'pageCoverThumbnail',
    'publishDate',
    'lastEditedDate'
  ]

  const recIndexes = collectRecommendedIndexes(items, {
    tag: recommendTag,
    count: recommendCount,
    sortByUpdate: recommendSortByUpdate
  })

  if (route === '404') {
    if (recIndexes.size === 0) return null
    return items
      .filter((_, idx) => recIndexes.has(idx))
      .map(item => pickDefinedFields(item, cardFields))
  }

  if (route !== 'index') return null

  const hiddenCategories = String(
    getRawConfigAllowEmpty(notionConfig, 'MAGZINE_HOME_HIDDEN_CATEGORY', '分享杂文') ?? ''
  )
  const validCategories = Array.isArray(categoryOptions)
    ? new Set(categoryOptions.map(opt => opt?.name).filter(Boolean))
    : null

  // PostBannerGroupByCategory 读取 allNavPages.slice(8)，前 8 个槽位必须保位不移位
  const keepIndexes = new Set()
  const perCategoryCount = new Map()
  for (let idx = 8; idx < items.length; idx++) {
    const item = items[idx]
    const categoryName = item?.category || ''
    if (!categoryName) continue
    if (validCategories && !validCategories.has(categoryName)) continue
    if (hiddenCategories && hiddenCategories.indexOf(categoryName) >= 0) continue
    const count = perCategoryCount.get(categoryName) || 0
    if (count < 4) {
      perCategoryCount.set(categoryName, count + 1)
      keepIndexes.add(idx)
    }
  }

  const result = []
  const headLength = Math.min(8, items.length)
  for (let idx = 0; idx < headLength; idx++) {
    if (recIndexes.has(idx)) {
      result.push(pickDefinedFields(items[idx], cardFields))
    } else {
      result.push(pickDefinedFields(items[idx], ['slug']))
    }
  }
  for (let idx = 8; idx < items.length; idx++) {
    if (keepIndexes.has(idx) || recIndexes.has(idx)) {
      result.push(pickDefinedFields(items[idx], cardFields))
    }
  }
  return result
}

const pruneHeoNavPages = (items, { route, notionConfig }) => {
  if (route !== 'index') return null
  const recommendTag = getRawConfigAllowEmpty(
    notionConfig,
    'HEO_HERO_RECOMMEND_POST_TAG',
    '推荐'
  )
  const recommendSortByUpdate = isTruthySwitch(
    getRawConfig(
      notionConfig,
      'HEO_HERO_RECOMMEND_POST_SORT_BY_UPDATE_TIME',
      false
    )
  )
  const recIndexes = collectRecommendedIndexes(items, {
    tag: recommendTag,
    count: 6,
    sortByUpdate: recommendSortByUpdate
  })
  return items.map((item, idx) =>
    recIndexes.has(idx)
      ? pickDefinedFields(item, [
          'slug',
          'title',
          'pageCoverThumbnail',
          'tags',
          'lastEditedDate'
        ])
      : pickDefinedFields(item, ['slug'])
  )
}

const pruneAllNavPagesForRoute = (items, { route, theme, notionConfig, categoryOptions }) => {
  if (!Array.isArray(items)) return items

  switch (theme) {
    case 'gitbook':
      return compactNavPages(items, [
        'short_id',
        'title',
        'category',
        'href',
        'pageIcon',
        'lastEditedDate'
      ])
    case 'nav':
      return compactNavPages(items, [
        'title',
        'summary',
        'category',
        'slug',
        'href',
        'pageIcon'
      ])
    case 'game':
      return items.map(item => {
        const picked = pickDefinedFields(item, [
          'short_id',
          'title',
          'tags',
          'href',
          'pageCoverThumbnail'
        ])
        if (item?.ext?.video) {
          picked.ext = { video: item.ext.video }
        }
        return picked
      })
    case 'editorial':
      return pruneEditorialNavPages(items, { route, notionConfig })
    case 'magzine':
      return pruneMagzineNavPages(items, {
        route,
        notionConfig,
        categoryOptions
      })
    case 'heo':
      return pruneHeoNavPages(items, { route, notionConfig })
    case 'starter': {
      if (route !== 'index') return null
      const count =
        parseInt(getRawConfig(notionConfig, 'STARTER_BLOG_COUNT', 3), 10) || 3
      return compactNavPages(items.slice(0, Math.max(0, count)), [
        'href',
        'pageCoverThumbnail',
        'title',
        'summary'
      ])
    }
    case 'proxio': {
      if (route !== 'index') return null
      const count =
        parseInt(getRawConfig(notionConfig, 'PROXIO_BLOG_COUNT', 4), 10) || 4
      return compactNavPages(items.slice(0, Math.max(0, count)), [
        'href',
        'pageCoverThumbnail',
        'title',
        'summary'
      ])
    }
    case 'commerce': {
      if (route !== 'index') return null
      const count =
        parseInt(
          getRawConfig(notionConfig, 'COMMERCE_HOME_POSTS_COUNT', 9),
          10
        ) || 9
      return compactNavPages(items.slice(0, Math.max(0, count)), [
        'slug',
        'pageCoverThumbnail',
        'title'
      ])
    }
    case 'photo':
    case 'movie':
      return route === '404'
        ? compactNavPages(items, ['publishDate'])
        : null
    case 'endspace':
      return route === 'search' || route === 'archive'
        ? compactNavPages(items, [
            'short_id',
            'title',
            'summary',
            'category',
            'tags',
            'slug'
          ])
        : null
    default:
      return null
  }
}

/**
 * 按当前路由与生效主题裁剪 pageProps，避免 __NEXT_DATA__ 携带无用全站大数组。
 * - THEME_SWITCH=true 时保守保留完整（已去空字段）allNavPages 兼容运行时切主题
 * - 无 post.blockMap 且无 notice.blockMap 时省略 allLinkPages
 * - 空的 allMembers / allEvents 直接移除键
 */
export function prunePagePropsForRoute(props, { route = '', theme } = {}) {
  if (!props || typeof props !== 'object') return props

  const notionConfig = props.NOTION_CONFIG
  const envThemeSwitch = process.env.NEXT_PUBLIC_THEME_SWITCH
  const rawThemeSwitch = hasConfigValue(envThemeSwitch)
    ? envThemeSwitch
    : getRawConfig(notionConfig, 'THEME_SWITCH', false)
  const themeSwitchEnabled =
    isTruthySwitch(rawThemeSwitch) && !process.env.NEXT_PUBLIC_SITE_MODE
  const activeTheme = resolvePrunerTheme(props, theme)

  if (!themeSwitchEnabled && Array.isArray(props.allNavPages)) {
    const prunedNav = pruneAllNavPagesForRoute(props.allNavPages, {
      route,
      theme: activeTheme,
      notionConfig,
      categoryOptions: props.categoryOptions
    })

    if (prunedNav && prunedNav.length > 0) {
      props.allNavPages = prunedNav
    } else if (
      isTruthySwitch(
        getRawConfig(notionConfig, 'CUSTOM_RIGHT_CLICK_CONTEXT_MENU', false)
      ) &&
      isTruthySwitch(
        getRawConfig(
          notionConfig,
          'CUSTOM_RIGHT_CLICK_CONTEXT_MENU_RANDOM_POST',
          true
        )
      )
    ) {
      props.allNavPages = compactNavPages(props.allNavPages, ['slug']).filter(
        item => item.slug
      )
    } else {
      // 保持数组类型契约，防止 magzine/commerce/photo/movie/heo 等主题直接迭代或 slice 时报错
      props.allNavPages = []
    }
  }

  const hasArticleBlocks = Boolean(props.post?.blockMap)
  const hasNoticeBlocks = Boolean(props.notice?.blockMap)
  const hasPostListBlocks =
    Array.isArray(props.posts) && props.posts.some(post => Boolean(post?.blockMap))
  if (!hasArticleBlocks && !hasNoticeBlocks && !hasPostListBlocks) {
    delete props.allLinkPages
  }

  if (Array.isArray(props.allMembers) && props.allMembers.length === 0) {
    delete props.allMembers
  }
  if (Array.isArray(props.allEvents) && props.allEvents.length === 0) {
    delete props.allEvents
  }

  return props
}
