import LazyImage from '@/components/LazyImage'
import NotionIcon from '@/components/NotionIcon'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { useRouter } from 'next/router'
import { uuidToId } from 'notion-utils'
import { useEffect, useRef, useState } from 'react'
import { edConfig, getPostHref } from '../lib/configHelper'
import { useEditorialGlobal } from '../lib/context'
import CategoryItem from './CategoryItem'
import TagItemMini from './TagItemMini'

/**
 * 顶部固定阅读进度条
 */
export const ReadingProgress = () => {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let rafId = 0
    const update = () => {
      rafId = 0
      const doc = document.documentElement
      const scrollTop = window.scrollY || doc.scrollTop || 0
      const scrollHeight = doc.scrollHeight - window.innerHeight
      if (scrollHeight <= 0) {
        setProgress(0)
        return
      }
      setProgress(Math.min(1, Math.max(0, scrollTop / scrollHeight)))
    }

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div className='ed-progress-wrap' aria-hidden='true'>
      <div
        className='ed-progress-bar'
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  )
}

/**
 * 文章页居中对称刊物头信息与封面
 */
export const ArticleInfo = ({ post }) => {
  const showCategory = post?.type !== 'Page' && edConfig('EDITORIAL_POST_DETAIL_CATEGORY', true)
  const showTag = post?.type !== 'Page' && edConfig('EDITORIAL_POST_DETAIL_TAG', true)
  const showIcon = edConfig('EDITORIAL_POST_TITLE_ICON', false)
  const showCover =
    post?.type &&
    post.type !== 'Page' &&
    post?.pageCover &&
    !String(post.pageCover).includes('bg_image')

  return (
    <header
      className='pt-10 pb-10 sm:pt-14 sm:pb-12'
      style={{ borderBottom: '1px solid var(--ed-line)' }}>
      <div className='ed-container'>
        <div className='mx-auto max-w-3xl text-center'>
          <div className='mb-5 flex flex-wrap items-center justify-center gap-3'>
            {showCategory && <CategoryItem category={post?.category} />}
            {post?.date?.start_date && (
              <span className='ed-mono ed-muted text-xs'>
                发布于 {post.date.start_date}
              </span>
            )}
            {post?.lastEditedDay &&
              post.lastEditedDay !== post?.date?.start_date && (
                <span className='ed-mono ed-subtle text-xs'>
                  · 更新于 {post.lastEditedDay}
                </span>
              )}
          </div>

          <h1
            className='ed-serif font-bold tracking-tight'
            style={{
              fontSize: 'clamp(1.85rem, 3.6vw, 2.8rem)',
              lineHeight: 1.2,
              color: 'var(--ed-text)'
            }}>
            {showIcon && <NotionIcon icon={post?.pageIcon} />}
            {post?.title}
          </h1>

          {post?.summary && (
            <p className='ed-muted mx-auto mt-4 max-w-2xl text-base leading-7 sm:text-lg'>
              {post.summary}
            </p>
          )}

          {showTag && Array.isArray(post?.tagItems) && post.tagItems.length > 0 && (
            <div className='mt-6 flex flex-wrap items-center justify-center gap-2'>
              {post.tagItems.map(tag => (
                <TagItemMini key={tag.name} tag={tag} />
              ))}
            </div>
          )}
        </div>

        {showCover && (
          <div
            className='mt-9 w-full overflow-hidden rounded-xl'
            style={{ border: '1px solid var(--ed-line)' }}>
            <div className='aspect-[21/9] max-h-[54vh] w-full overflow-hidden'>
              <LazyImage
                priority
                alt={post?.title}
                src={post.pageCover}
                width={1440}
                height={640}
                className='h-full w-full object-cover'
              />
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

/**
 * 极简粘性目录导航（无厚重外框，细竖线高亮当前段落）
 */
export const Catalog = ({ toc = [], className = '' }) => {
  const navRef = useRef(null)
  const [activeSection, setActiveSection] = useState(null)
  const [percent, setPercent] = useState(0)

  useEffect(() => {
    if (!Array.isArray(toc) || toc.length === 0) return

    let rafId = 0
    const ids = toc.map(item => uuidToId(item.id))

    const syncScroll = () => {
      rafId = 0
      const doc = document.documentElement
      const top = window.scrollY || doc.scrollTop || 0
      const total = doc.scrollHeight - window.innerHeight
      setPercent(total > 0 ? Math.min(100, Math.round((top / total) * 100)) : 0)

      const sections = document.getElementsByClassName('notion-h')
      let currentId = ids[0] || null
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i]
        if (!section || !(section instanceof Element)) continue
        const bbox = section.getBoundingClientRect()
        if (bbox.top - 140 <= 0) {
          currentId = section.getAttribute('data-id')
        } else {
          break
        }
      }
      setActiveSection(currentId)
      const activeIdx = ids.indexOf(currentId)
      if (activeIdx >= 0 && navRef.current) {
        const targetTop = Math.max(0, activeIdx * 30 - 90)
        navRef.current.scrollTo({ top: targetTop, behavior: 'smooth' })
      }
    }

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll)
    }

    syncScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [toc])

  if (!Array.isArray(toc) || toc.length < 1) {
    return null
  }

  return (
    <div className={className}>
      <div
        className='mb-3 flex items-center justify-between pb-2.5'
        style={{ borderBottom: '1px solid var(--ed-line)' }}>
        <span className='ed-mono ed-muted text-[11px] font-semibold uppercase tracking-wider'>
          ON THIS PAGE
        </span>
        <span
          className='ed-mono text-[11px] font-semibold'
          style={{ color: 'var(--ed-accent)' }}>
          {percent}%
        </span>
      </div>

      <div
        ref={navRef}
        className='max-h-[62vh] overflow-y-auto pr-1 scroll-hidden'>
        <nav aria-label='文章目录' className='flex flex-col gap-0.5'>
          {toc.map(item => {
            const id = uuidToId(item.id)
            const active = activeSection === id
            return (
              <a
                key={id}
                href={`#${id}`}
                style={{
                  paddingLeft: `${0.7 + (item.indentLevel || 0) * 0.75}rem`,
                  borderLeft: active
                    ? '2px solid var(--ed-accent)'
                    : '2px solid var(--ed-line)',
                  color: active ? 'var(--ed-text)' : 'var(--ed-muted)'
                }}
                className={`block truncate py-1.5 pr-2 text-xs transition-colors hover:text-[var(--ed-text)] ${
                  active ? 'font-semibold' : ''
                }`}>
                {item.text}
              </a>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

/**
 * 移动端悬浮目录按钮与抽屉
 */
export const CatalogFloat = ({ post }) => {
  const { tocVisible, changeTocVisible } = useEditorialGlobal()

  if (!post?.toc?.length) return null

  return (
    <div className='lg:hidden'>
      {!tocVisible && (
        <button
          type='button'
          aria-label='打开文章目录'
          onClick={() => changeTocVisible(true)}
          className='fixed bottom-20 right-4 z-30 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold shadow-lg backdrop-blur-md'
          style={{
            backgroundColor: 'color-mix(in srgb, var(--ed-surface) 92%, transparent)',
            border: '1px solid var(--ed-line)',
            color: 'var(--ed-text)',
            bottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))',
            right: 'calc(1rem + env(safe-area-inset-right, 0px))'
          }}>
          <i className='fas fa-list-ul' style={{ color: 'var(--ed-accent)' }} />
          <span>目录</span>
        </button>
      )}

      {tocVisible && (
        <>
          <div
            onClick={() => changeTocVisible(false)}
            className='fixed inset-0 z-40 bg-black/60 backdrop-blur-xs'
          />
          <div
            className='fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md'
            style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
            <div
              className='rounded-2xl p-5 shadow-2xl'
              style={{
                backgroundColor: 'var(--ed-surface)',
                border: '1px solid var(--ed-line)'
              }}>
              <div className='mb-3 flex items-center justify-between'>
                <span
                  className='ed-serif text-sm font-bold'
                  style={{ color: 'var(--ed-text)' }}>
                  文章目录
                </span>
                <button
                  type='button'
                  aria-label='关闭目录'
                  onClick={() => changeTocVisible(false)}
                  className='ed-icon-btn inline-flex items-center justify-center !h-7 !w-7'>
                  <i className='fas fa-times text-xs' />
                </button>
              </div>
              <div onClick={() => changeTocVisible(false)}>
                <Catalog toc={post.toc} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * 右侧栏：最新文章紧凑卡片
 */
export const PostGroupLatest = ({ latestPosts }) => {
  const currentPath = useRouter().asPath
  const { locale, siteInfo } = useGlobal()

  if (!latestPosts || latestPosts.length === 0) return null

  return (
    <div className='ed-surface-card p-5'>
      <div
        className='mb-3.5 pb-2.5'
        style={{ borderBottom: '1px solid var(--ed-line)' }}>
        <div className='ed-kicker inline-flex items-center gap-1.5 text-[10px]'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>RECENT</span>
        </div>
        <div
          className='ed-serif mt-1 text-base font-bold'
          style={{ color: 'var(--ed-text)' }}>
          {locale.COMMON.LATEST_POSTS}
        </div>
      </div>

      <div className='flex flex-col gap-3.5'>
        {latestPosts.slice(0, 5).map(post => {
          const href = `${siteConfig('SUB_PATH', '')}/${post.slug}`
          const selected = currentPath === href
          const cover = post?.pageCoverThumbnail || siteInfo?.pageCover

          return (
            <SmartLink key={post.id} href={href} className='group flex items-start gap-3'>
              {cover && (
                <div
                  className='h-12 w-16 shrink-0 overflow-hidden rounded-lg'
                  style={{ border: '1px solid var(--ed-line)' }}>
                  <LazyImage
                    alt={post?.title}
                    src={cover}
                    width={96}
                    height={72}
                    className='ed-media-img h-full w-full object-cover'
                  />
                </div>
              )}
              <div className='min-w-0 flex-1'>
                <div
                  className='line-clamp-2 text-xs font-medium leading-5 transition-colors group-hover:text-[var(--ed-accent)]'
                  style={{
                    color: selected ? 'var(--ed-accent)' : 'var(--ed-text)'
                  }}>
                  {post.title}
                </div>
                {post.lastEditedDay && (
                  <div className='ed-mono ed-subtle mt-0.5 text-[11px]'>
                    {post.lastEditedDay}
                  </div>
                )}
              </div>
            </SmartLink>
          )
        })}
      </div>
    </div>
  )
}

/**
 * 右侧栏：分类卡片
 */
export const CategoryGroup = ({ currentCategory, categoryOptions }) => {
  const { locale } = useGlobal()
  if (!categoryOptions || categoryOptions.length === 0) return null

  return (
    <div className='ed-surface-card p-5'>
      <div
        className='mb-3.5 pb-2.5'
        style={{ borderBottom: '1px solid var(--ed-line)' }}>
        <div className='ed-kicker inline-flex items-center gap-1.5 text-[10px]'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>TOPICS</span>
        </div>
        <div
          className='ed-serif mt-1 text-base font-bold'
          style={{ color: 'var(--ed-text)' }}>
          {locale.COMMON.CATEGORY}
        </div>
      </div>

      <div className='flex flex-wrap gap-2'>
        {categoryOptions.map((cat, idx) => (
          <CategoryItem
            key={cat.name || idx}
            variant='pill'
            category={cat.name}
            categoryCount={cat.count}
            selected={currentCategory === cat.name}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * 右侧栏：交流社群卡（同材质自适应面板）
 */
export const TouchMeCard = () => {
  if (!edConfig('EDITORIAL_SOCIAL_CARD', true)) {
    return null
  }

  const kicker = edConfig('EDITORIAL_SOCIAL_CARD_KICKER', 'COMMUNITY · 交流频道')
  const title1 = edConfig('EDITORIAL_SOCIAL_CARD_TITLE_1', '加入站长社群')
  const title2 = edConfig('EDITORIAL_SOCIAL_CARD_TITLE_2')
  const title3 = edConfig('EDITORIAL_SOCIAL_CARD_TITLE_3', '前往加入社群 ↗')
  const url = edConfig(
    'EDITORIAL_SOCIAL_CARD_URL',
    'https://docs.tangly1024.com/article/chat-community'
  )

  return (
    <div className='ed-hero-panel p-5'>
      <div className='relative z-10 flex flex-col gap-3'>
        <div className='ed-kicker inline-flex items-center gap-1.5 text-[10px]'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>{kicker}</span>
        </div>
        <h4
          className='ed-serif text-lg font-bold'
          style={{ color: 'var(--ed-text)' }}>
          {title1}
        </h4>
        {title2 && <p className='ed-muted text-xs leading-5'>{title2}</p>}
        <div className='pt-1'>
          <SmartLink
            href={url || '#'}
            target='_blank'
            rel='noreferrer'
            className='ed-btn-primary inline-flex w-full items-center justify-center !min-h-9 !text-xs'>
            {title3}
          </SmartLink>
        </div>
      </div>
    </div>
  )
}

/**
 * 文末上一篇 / 下一篇双栏对称卡片 + 阅读至文末自动弹出的「下一篇」强引导弹窗
 */
export const PostNavAround = ({ prev, next }) => {
  const { locale } = useGlobal()
  const router = useRouter()
  const [showPopup, setShowPopup] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    setShowPopup(false)
    setDismissed(false)
  }, [router.asPath])

  useEffect(() => {
    if (!next) return undefined
    let rafId = 0
    const checkScroll = () => {
      rafId = 0
      const doc = document.documentElement
      const scrollTop = window.scrollY || doc.scrollTop || 0
      const scrollHeight = doc.scrollHeight - window.innerHeight
      const pct = scrollHeight > 0 ? scrollTop / scrollHeight : 0
      const endEl = document.getElementById('editorial-article-end')
      const nearEnd = endEl ? endEl.getBoundingClientRect().top <= window.innerHeight * 0.95 : false
      setShowPopup(pct >= 0.72 || nearEnd)
    }
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(checkScroll)
    }
    checkScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [next, router.asPath])

  if (!edConfig('EDITORIAL_ARTICLE_ADJACENT', true)) {
    return null
  }
  if (!prev && !next) {
    return null
  }

  return (
    <>
      <nav
        id='editorial-article-end'
        aria-label='文章翻页'
        className='mt-10 grid grid-cols-1 gap-4 pt-8 sm:grid-cols-2'
        style={{ borderTop: '1px solid var(--ed-line)' }}>
        {prev ? (
          <SmartLink href={getPostHref(prev)} className='ed-surface-card group block p-5'>
            <div className='ed-mono ed-muted text-[11px] uppercase tracking-wider'>
              ← {locale.COMMON.PREV_POST || '上一篇'}
            </div>
            <div
              className='ed-serif mt-2 line-clamp-2 text-base font-bold transition-colors group-hover:text-[var(--ed-accent)]'
              style={{ color: 'var(--ed-text)' }}>
              {prev.title}
            </div>
          </SmartLink>
        ) : (
          <div />
        )}

        {next ? (
          <SmartLink
            href={getPostHref(next)}
            className='ed-surface-card group block p-5 sm:text-right'
            style={{ borderColor: 'var(--ed-accent)' }}>
            <div
              className='ed-mono text-[11px] font-semibold uppercase tracking-wider'
              style={{ color: 'var(--ed-accent)' }}>
              继续阅读 · {locale.COMMON.NEXT_POST || '下一篇'} →
            </div>
            <div
              className='ed-serif mt-2 line-clamp-2 text-base font-bold transition-colors group-hover:text-[var(--ed-accent)]'
              style={{ color: 'var(--ed-text)' }}>
              {next.title}
            </div>
          </SmartLink>
        ) : (
          <div />
        )}
      </nav>

      {next && !dismissed && (
        <aside
          id='editorial-next-post-popup'
          aria-label='下一篇阅读引导'
          className={`fixed bottom-4 left-4 right-4 z-40 transition-all duration-300 md:bottom-6 md:left-6 md:right-auto md:w-80 ${
            showPopup
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-6 opacity-0'
          }`}>
          <div
            className='ed-surface-card relative p-4 shadow-xl'
            style={{ borderColor: 'var(--ed-accent)', borderWidth: '1.5px' }}>
            <div className='mb-1.5 flex items-center justify-between gap-2'>
              <span
                className='ed-mono inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider'
                style={{ color: 'var(--ed-accent)' }}>
                <span className='h-1.5 w-1.5 rounded-full bg-current' aria-hidden='true' />
                继续阅读 · {locale.COMMON.NEXT_POST || '下一篇'}
              </span>
              <button
                type='button'
                aria-label='关闭下一篇提示'
                onClick={() => setDismissed(true)}
                className='ed-muted rounded px-1.5 py-0.5 text-xs transition-colors hover:text-[var(--ed-text)]'>
                ✕
              </button>
            </div>
            <SmartLink href={getPostHref(next)} className='group block'>
              <div
                className='ed-serif line-clamp-2 text-sm font-bold leading-snug transition-colors group-hover:text-[var(--ed-accent)]'
                style={{ color: 'var(--ed-text)' }}>
                {next.title}
              </div>
              <div className='ed-mono ed-muted mt-2 text-[11px] transition-colors group-hover:text-[var(--ed-accent)]'>
                按文章排序前往下一篇 →
              </div>
            </SmartLink>
          </div>
        </aside>
      )}
    </>
  )
}

/**
 * 加密文章密码校验卡片
 */
export const ArticleLock = ({ validPassword }) => {
  const { locale } = useGlobal()
  const passwordInputRef = useRef(null)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    passwordInputRef.current?.focus()
  }, [])

  const submitPassword = async () => {
    const val = passwordInputRef.current?.value || ''
    if (!(await validPassword(val))) {
      setErrorMsg(locale.COMMON.PASSWORD_ERROR || '密码错误')
    }
  }

  return (
    <div className='ed-container flex min-h-[50vh] items-center justify-center py-16'>
      <div className='ed-surface-card w-full max-w-md p-8 text-center'>
        <div className='ed-kicker inline-flex items-center justify-center gap-2'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>PROTECTED</span>
        </div>
        <h2
          className='ed-serif mt-2 text-xl font-bold'
          style={{ color: 'var(--ed-text)' }}>
          {locale.COMMON.ARTICLE_LOCK_TIPS}
        </h2>
        <div className='mt-5 flex items-center gap-2'>
          <input
            id='password'
            type='password'
            ref={passwordInputRef}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                void submitPassword()
              }
            }}
            placeholder='请输入访问密码'
            className='min-w-0 flex-1 rounded-xl px-4 py-2.5 text-sm outline-none'
            style={{
              backgroundColor: 'var(--ed-bg)',
              border: '1px solid var(--ed-line)',
              color: 'var(--ed-text)'
            }}
          />
          <button
            type='button'
            onClick={() => {
              void submitPassword()
            }}
            className='ed-btn-primary inline-flex shrink-0 items-center justify-center'>
            {locale.COMMON.SUBMIT}
          </button>
        </div>
        {errorMsg && (
          <div className='mt-3 text-xs font-medium' style={{ color: 'var(--ed-accent)' }}>
            {errorMsg}
          </div>
        )}
      </div>
    </div>
  )
}
