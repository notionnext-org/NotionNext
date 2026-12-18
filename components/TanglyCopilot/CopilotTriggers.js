'use client'

import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCopilot } from './CopilotProvider'

/**
 * 1. 顶部导航栏刊物风唤醒胶囊（桌面端展示，移动端留白给完整品牌标题）
 */
export function CopilotNavbarTrigger() {
  const { enabled, isOpen, isAdmin, openWorkspace, brandName } = useCopilot()
  if (!enabled) return null

  return (
    <button
      type='button'
      data-testid='tc-navbar-trigger'
      onClick={() => openWorkspace()}
      aria-label={`打开 ${brandName}`}
      className={`group relative inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
        isAdmin
          ? 'border border-amber-400/60 bg-amber-500/15 text-amber-800 dark:text-amber-200'
          : isOpen
            ? 'border border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950 shadow-sm'
            : 'border border-neutral-900/15 dark:border-white/15 bg-white/90 dark:bg-neutral-900/95 text-neutral-700 dark:text-neutral-200 hover:border-emerald-500/60 hover:text-neutral-950 dark:hover:text-white'
      }`}>
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full tc-pulse-dot ${
          isAdmin ? 'bg-amber-400' : 'bg-emerald-500'
        }`}
      />
      <span>{isAdmin ? '私人秘书' : '问 AI'}</span>
      <kbd className='inline-flex items-center font-mono text-[10px] opacity-60'>⌘K</kbd>
    </button>
  )
}

/**
 * 1b. 移动端折叠菜单内嵌 AI 入口
 */
export function CopilotMobileMenuTrigger({ onAfterOpen }) {
  const { enabled, isAdmin, openWorkspace } = useCopilot()
  if (!enabled) return null

  return (
    <button
      type='button'
      data-testid='tc-mobile-menu-trigger'
      onClick={() => {
        onAfterOpen?.()
        openWorkspace()
      }}
      className={`flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
        isAdmin
          ? 'border-amber-400/60 bg-amber-500/10 text-amber-700 dark:text-amber-200'
          : 'border-neutral-900/15 dark:border-white/15 bg-white/90 dark:bg-neutral-900/95 text-neutral-800 dark:text-neutral-100 hover:border-emerald-500/60'
      }`}>
      <span
        className={`h-2 w-2 shrink-0 rounded-full tc-pulse-dot ${
          isAdmin ? 'bg-amber-400' : 'bg-emerald-500'
        }`}
      />
      <span>{isAdmin ? '进入私人秘书工作台 →' : '问 Tangly Copilot（双站 AI 顾问）→'}</span>
    </button>
  )
}

/**
 * 2. 首页首屏流光指令舱（融合文章秒搜与 AI 深度推演）
 */
export function CopilotHeroCommandBar() {
  const router = useRouter()
  const {
    enabled,
    brandName,
    statusText,
    carouselPrompts = [],
    chips = [],
    postsIndex = [],
    loadPostsIndexOnce,
    sendMessage,
    knowledgeStats,
    commandInputRef
  } = useCopilot()

  const [inputVal, setInputVal] = useState('')
  const [focused, setFocused] = useState(false)
  const [promptIdx, setPromptIdx] = useState(0)

  useEffect(() => {
    if (!carouselPrompts.length) return
    const timer = setInterval(() => {
      setPromptIdx(prev => (prev + 1) % carouselPrompts.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [carouselPrompts.length])

  const quickSearchMatches = useMemo(() => {
    const q = inputVal.trim().toLowerCase()
    if (!q || q.length > 28 || !postsIndex.length) return []
    return postsIndex
      .filter(p => {
        const hay = `${p.title} ${p.category || ''} ${(p.tags || []).join(' ')}`.toLowerCase()
        return hay.includes(q)
      })
      .slice(0, 4)
  }, [inputVal, postsIndex])

  if (!enabled) return null

  const placeholder = carouselPrompts[promptIdx] || '问问 Tangly 关于 AI 一人公司、NotionNext 或风控的实战方法...'

  const handleSubmit = e => {
    e.preventDefault()
    const q = inputVal.trim() || placeholder
    sendMessage(q, { viewMode: 'split' })
    setInputVal('')
    setFocused(false)
  }

  const openMatchedPost = (e, url) => {
    if (!url) return
    try {
      const u = new URL(url)
      if (u.hostname === 'blog.tangly1024.com' || u.hostname === window.location.hostname) {
        e.preventDefault()
        router.push(u.pathname)
        setFocused(false)
        return
      }
    } catch {
      // external link falls through
    }
  }

  return (
    <div data-testid='tc-hero-command-bar' className='relative w-full my-5'>
      <div className='rounded-2xl border border-neutral-200/90 bg-white text-neutral-900 shadow-[0_2px_12px_rgba(15,23,42,0.06)] dark:border-white/10 dark:bg-[#14171F] dark:text-white dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] px-4 py-2.5 transition-colors'>
        <div className='flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-4'>
          {/* 左侧：在线状态徽章 */}
          <div className='flex items-center justify-between lg:justify-start gap-2 shrink-0'>
            <div className='flex items-center gap-2'>
              <span className='h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 tc-pulse-dot shrink-0' />
              <span className='text-xs font-bold tracking-wide text-neutral-900 dark:text-white whitespace-nowrap'>
                {brandName}
              </span>
            </div>
            {knowledgeStats?.docsCount > 0 && (
              <span className='lg:hidden text-[10px] font-mono text-neutral-500 dark:text-slate-400'>
                {knowledgeStats.docsCount} 篇索引
              </span>
            )}
          </div>

          {/* 中部：单行提问输入框 + 深度追问按钮 */}
          <form onSubmit={handleSubmit} className='relative flex-1 min-w-0 flex items-center gap-2'>
            <div className='relative flex-1 min-w-0'>
              <input
                ref={commandInputRef}
                type='text'
                value={inputVal}
                onFocus={() => {
                  setFocused(true)
                  loadPostsIndexOnce()
                }}
                onBlur={() => setTimeout(() => setFocused(false), 180)}
                onChange={e => setInputVal(e.target.value)}
                placeholder={placeholder}
                className='w-full rounded-xl border border-neutral-200 bg-[#F7F6F3] pl-3.5 pr-11 py-1.5 text-sm text-neutral-900 placeholder:text-neutral-500 outline-none focus:border-emerald-500/70 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-emerald-400/70 transition-colors'
              />
              <kbd className='hidden sm:inline-flex absolute right-2.5 top-1/2 -translate-y-1/2 items-center rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] font-mono text-neutral-500 dark:border-white/15 dark:bg-white/10 dark:text-slate-300'>
                ⌘K
              </kbd>
            </div>
            <button
              type='submit'
              className='shrink-0 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap'>
              ✨ 深度追问
            </button>

            {/* 融合关键词瞬时文章直达（绝对定位不撑高腰带） */}
            {focused && quickSearchMatches.length > 0 && (
              <div className='absolute left-0 right-0 top-full mt-2 z-30 rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-100 shadow-xl dark:border-white/15 dark:bg-[#1B1F2A] dark:divide-white/10'>
                <div className='px-3 py-1.5 text-[11px] font-medium text-neutral-500 dark:text-slate-400'>
                  ⚡ 站内直达匹配（回车立即展开 AI 深度解答）
                </div>
                {quickSearchMatches.map(post => (
                  <a
                    key={post.url}
                    href={post.url}
                    onMouseDown={e => openMatchedPost(e, post.url)}
                    className='flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-neutral-50 dark:hover:bg-white/5 transition'>
                    <span className='font-medium text-neutral-800 dark:text-slate-100 truncate'>
                      {post.title}
                    </span>
                    <span className='shrink-0 text-[10px] text-emerald-600 dark:text-emerald-400'>
                      {post.category || post.sourceType} →
                    </span>
                  </a>
                ))}
              </div>
            )}
          </form>

          {/* 右侧：2~3 枚高频破冰问题微胶囊 */}
          <div className='flex items-center gap-1.5 overflow-x-auto lg:overflow-visible scroll-hidden shrink-0'>
            {chips.slice(0, 2).map(chip => (
              <button
                key={chip}
                type='button'
                onClick={() => sendMessage(chip, { viewMode: 'split' })}
                className='max-w-[180px] truncate rounded-full border border-neutral-200 bg-[#F7F6F3] hover:border-emerald-500/60 hover:bg-emerald-50/70 px-2.5 py-1 text-[11px] text-neutral-700 dark:border-white/15 dark:bg-white/5 dark:hover:border-emerald-400/60 dark:hover:bg-emerald-500/15 dark:text-slate-200 transition whitespace-nowrap'>
                {chip}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * 3. 右下角同材质微光悬浮入口（首页首屏 scrollY < 680 时隐藏避免同屏撞车）
 */
export function CopilotDynamicIsland() {
  const router = useRouter()
  const { enabled, isOpen, isAdmin, openWorkspace, sendMessage, chips, currentContext } = useCopilot()
  const [compact, setCompact] = useState(false)
  const [deepHint, setDeepHint] = useState(false)
  const [scrolledPastHero, setScrolledPastHero] = useState(false)
  const isHomePage = router?.pathname === '/' || router?.asPath === '/'

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return
    let lastY = window.scrollY
    setScrolledPastHero(window.scrollY >= 680)
    const onScroll = () => {
      const curY = window.scrollY
      setScrolledPastHero(curY >= 680)
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const ratio = curY / docH
      if (curY > lastY + 18 && curY > 180) {
        setCompact(true)
      } else if (curY < lastY - 12 || curY < 100) {
        setCompact(false)
      }
      setDeepHint(Boolean(currentContext?.currentTitle && ratio > 0.42))
      lastY = curY
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [enabled, currentContext?.currentTitle])

  if (!enabled || isOpen || (!currentContext?.currentTitle && isHomePage && !scrolledPastHero)) return null

  const hintQuestion = chips[0] || '请用 3 句话总结本文实战精华'

  return (
    <div
      data-testid='tc-dynamic-island'
      style={{
        bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
        right: 'calc(1rem + env(safe-area-inset-right, 0px))'
      }}
      className='fixed sm:right-6 z-40 flex flex-col items-end gap-2 pointer-events-none'>
      {deepHint && !compact && (
        <button
          type='button'
          onClick={() => sendMessage(hintQuestion, { viewMode: 'split' })}
          className='pointer-events-auto hidden sm:inline-flex max-w-[340px] truncate rounded-full border border-emerald-500/35 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl px-3.5 py-1.5 text-[11px] font-medium text-neutral-800 dark:text-emerald-200 shadow-lg hover:border-emerald-500 transition-all'>
          💡 灵动追问：{hintQuestion}
        </button>
      )}

      <button
        type='button'
        onClick={() => openWorkspace()}
        aria-label='唤醒 Tangly Copilot'
        className={`pointer-events-auto inline-flex items-center rounded-full backdrop-blur-xl transition-all duration-300 ${
          isAdmin
            ? 'border border-amber-400/65 bg-neutral-950/95 text-amber-200 shadow-[0_10px_30px_rgba(0,0,0,0.48)]'
            : 'border border-neutral-900/15 dark:border-white/20 bg-white/95 dark:bg-neutral-900/95 text-neutral-900 dark:text-neutral-100 shadow-[0_8px_28px_rgba(15,23,42,0.14)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.65)] hover:border-emerald-500/60 dark:hover:border-emerald-400/50'
        } ${
          compact
            ? 'h-11 w-11 justify-center p-0 sm:w-auto sm:px-4 sm:gap-2'
            : 'h-11 px-3.5 sm:px-4 gap-2'
        }`}>
        {compact ? (
          <>
            <span className='relative inline-flex sm:hidden items-center justify-center' aria-hidden='true'>
              <svg className='h-4 w-4' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8'>
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  d='M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z'
                />
              </svg>
              <span
                className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full tc-pulse-dot ${
                  isAdmin ? 'bg-amber-400' : 'bg-emerald-500'
                }`}
              />
            </span>
            <span className='hidden sm:inline-flex items-center gap-2 whitespace-nowrap text-xs font-semibold'>
              <span
                className={`h-2 w-2 rounded-full tc-pulse-dot ${
                  isAdmin ? 'bg-amber-400' : 'bg-emerald-500'
                }`}
              />
              <span>{isAdmin ? '私人秘书' : 'Copilot'}</span>
            </span>
          </>
        ) : (
          <>
            <span
              className={`h-2 w-2 shrink-0 rounded-full tc-pulse-dot ${
                isAdmin ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
            />
            <span className='sm:hidden whitespace-nowrap text-xs font-semibold'>
              {isAdmin ? '秘书' : '问 AI'}
            </span>
            <span className='hidden sm:inline-flex items-center gap-2 whitespace-nowrap text-xs sm:text-sm font-medium'>
              <span>{isAdmin ? 'Chief of Staff · 私人秘书' : '问 Tangly'}</span>
              <kbd className='rounded border border-neutral-200 dark:border-white/15 bg-neutral-100/80 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-neutral-500 dark:text-neutral-300'>
                ⌘K
              </kbd>
            </span>
          </>
        )}
      </button>
    </div>
  )
}

/**
 * 4. 正文划词即问悬浮晶格条（8~300 字）
 */
export function CopilotSelectionPopover() {
  const { enabled, sendMessage } = useCopilot()
  const [popover, setPopover] = useState(null)

  const inspectSelection = useCallback(() => {
    if (typeof window === 'undefined') return
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      setPopover(null)
      return
    }
    const text = sel.toString().replace(/\s+/g, ' ').trim()
    if (text.length < 8 || text.length > 300) {
      setPopover(null)
      return
    }

    const wrapper = document.getElementById('article-wrapper')
    if (!wrapper) {
      setPopover(null)
      return
    }
    const anchorNode = sel.anchorNode
    if (!anchorNode || !wrapper.contains(anchorNode)) {
      setPopover(null)
      return
    }

    const rect = sel.getRangeAt(0).getBoundingClientRect()
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      setPopover(null)
      return
    }

    const centerX = rect.left + rect.width / 2
    const clampedX = Math.max(168, Math.min(window.innerWidth - 168, centerX))
    const top = rect.top > 72 ? rect.top - 48 : rect.bottom + 10

    setPopover({ text, x: clampedX, y: Math.max(12, top) })
  }, [])

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return
    let timer = null
    const delayedCheck = () => {
      clearTimeout(timer)
      timer = setTimeout(inspectSelection, 140)
    }
    document.addEventListener('mouseup', delayedCheck)
    document.addEventListener('keyup', delayedCheck)
    document.addEventListener('touchend', delayedCheck)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mouseup', delayedCheck)
      document.removeEventListener('keyup', delayedCheck)
      document.removeEventListener('touchend', delayedCheck)
    }
  }, [enabled, inspectSelection])

  if (!enabled || !popover) return null

  const triggerAsk = prompt => {
    const snippet = popover.text
    setPopover(null)
    try {
      window.getSelection()?.removeAllRanges()
    } catch {}
    sendMessage(prompt, { selectionText: snippet, viewMode: 'split' })
  }

  return (
    <div
      data-testid='tc-selection-popover'
      style={{ left: `${popover.x}px`, top: `${popover.y}px`, transform: 'translateX(-50%)' }}
      className='fixed z-50 flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 rounded-2xl sm:rounded-full border border-neutral-700/70 bg-neutral-950/95 dark:bg-white/95 text-white dark:text-neutral-950 px-2 py-1 text-[11px] sm:text-xs shadow-2xl backdrop-blur-xl max-w-[calc(100vw-24px)]'>
      <button
        type='button'
        onMouseDown={e => e.preventDefault()}
        onClick={() => triggerAsk('请结合上下文帮我用白话拆解这段话的底层逻辑：')}
        className='rounded-full px-2.5 py-1 text-white dark:text-neutral-950 hover:bg-white/15 dark:hover:bg-neutral-900/10 font-medium whitespace-nowrap transition'>
        ✨ 让 Tangly AI 拆解这段
      </button>
      <span className='h-3.5 w-px bg-neutral-700 dark:bg-neutral-300' />
      <button
        type='button'
        onMouseDown={e => e.preventDefault()}
        onClick={() => triggerAsk('结合我的业务/项目场景，这段话具体应该怎么落地执行？')}
        className='rounded-full px-2.5 py-1 text-white dark:text-neutral-950 hover:bg-white/15 dark:hover:bg-neutral-900/10 font-medium whitespace-nowrap transition'>
        💼 结合我的业务怎么落地？
      </button>
    </div>
  )
}

/**
 * 5. 文末嵌入式“数字分身陪读舱”
 */
export function CopilotArticleEndCallout() {
  const { enabled, brandName, chips = [], sendMessage, openWorkspace } = useCopilot()
  if (!enabled) return null

  return (
    <section
      data-testid='tc-article-end-callout'
      aria-label='Tangly Copilot 文末伴读延伸追问'
      className='my-8 rounded-2xl border border-neutral-200/90 dark:border-neutral-800 bg-gradient-to-br from-stone-50 via-white to-emerald-50/40 dark:from-neutral-900 dark:via-neutral-950 dark:to-emerald-950/20 p-5 sm:p-6 shadow-sm'>
      <div className='flex flex-wrap items-center justify-between gap-3 mb-3.5'>
        <div className='flex items-center gap-2.5'>
          <span className='inline-flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-900 dark:bg-emerald-500 text-white dark:text-neutral-950 text-sm font-bold'>
            ✨
          </span>
          <div>
            <div className='text-sm font-bold text-neutral-900 dark:text-white'>
              {brandName} · 数字分身陪读舱
            </div>
            <div className='text-xs text-neutral-500 dark:text-neutral-400'>
              对本文有疑问？点一个问题立即开启右侧分屏对谈，支持对照原文继续追问
            </div>
          </div>
        </div>
        <button
          type='button'
          onClick={() => openWorkspace('split')}
          className='rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:border-emerald-500 transition'>
          💬 自由提问
        </button>
      </div>

      <div className='grid grid-cols-1 gap-2'>
        {chips.slice(0, 3).map(chip => (
          <button
            key={chip}
            type='button'
            onClick={() => sendMessage(chip, { viewMode: 'split' })}
            className='flex items-center justify-between gap-3 rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/80 px-4 py-2.5 text-left text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-100 hover:border-emerald-500/70 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 transition group'>
            <span className='line-clamp-1'>{chip}</span>
            <span className='shrink-0 text-emerald-600 dark:text-emerald-400 font-semibold group-hover:translate-x-0.5 transition-transform'>
              追问 →
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
