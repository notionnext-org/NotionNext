'use client'

import { useEffect, useRef, useState } from 'react'
import {
  CitationCardGroup,
  LeadCaptureCard,
  ProductBridgeCardGroup
} from './CopilotGenerativeCards'
import { useCopilot } from './CopilotProvider'

function renderInlineMarkdown(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`|\[\d+\])/g)
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className='font-semibold text-neutral-950 dark:text-white'>
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className='rounded bg-neutral-200/70 dark:bg-neutral-800 px-1 py-0.5 font-mono text-[11px] text-emerald-800 dark:text-emerald-300'>
          {part.slice(1, -1)}
        </code>
      )
    }
    if (/^\[\d+\]$/.test(part)) {
      return (
        <sup
          key={idx}
          className='mx-0.5 inline-flex items-center rounded bg-emerald-100 dark:bg-emerald-900/60 px-1 text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-300'>
          {part}
        </sup>
      )
    }
    return part
  })
}

function SafeMessageMarkdown({ text, showCursor = false }) {
  const lines = String(text || '').split(/\r?\n/)
  let lastNonEmptyIdx = -1
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].trim()) {
      lastNonEmptyIdx = i
      break
    }
  }
  const cursorEl = showCursor ? <span className='tc-stream-cursor' aria-hidden='true' /> : null

  return (
    <div className='space-y-2 text-[13px] sm:text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 break-words'>
      {lines.map((line, i) => {
        const trimmed = line.trim()
        const tailCursor = i === lastNonEmptyIdx ? cursorEl : null
        if (!trimmed) return <div key={i} className='h-1' />
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={i} className='text-sm font-bold text-neutral-950 dark:text-white pt-1'>
              {renderInlineMarkdown(trimmed.slice(4))}
              {tailCursor}
            </h4>
          )
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={i} className='text-sm font-bold text-neutral-950 dark:text-white pt-1.5'>
              {renderInlineMarkdown(trimmed.slice(3))}
              {tailCursor}
            </h3>
          )
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || /^\d+\.\s/.test(trimmed)) {
          return (
            <div key={i} className='flex gap-2 pl-1'>
              <span className='text-emerald-500 font-bold shrink-0'>•</span>
              <span className='min-w-0 flex-1'>
                {renderInlineMarkdown(trimmed.replace(/^([-*]|\d+\.)\s+/, ''))}
                {tailCursor}
              </span>
            </div>
          )
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className='border-l-2 border-emerald-500/60 pl-2.5 italic text-xs text-neutral-600 dark:text-neutral-400'>
              {renderInlineMarkdown(trimmed.slice(2))}
              {tailCursor}
            </blockquote>
          )
        }
        return (
          <p key={i}>
            {renderInlineMarkdown(trimmed)}
            {tailCursor}
          </p>
        )
      })}
      {lastNonEmptyIdx === -1 && cursorEl}
    </div>
  )
}

const ADMIN_SHORTCUTS = [
  { label: '📊 今日流量与账单', prompt: '调用 admin_get_dashboard_brief 汇报今日与近7日流量、缓存命中率、精确花费和最新CRM线索。' },
  { label: '🎯 查看新客户线索', prompt: '请检索最新 CRM 客户线索列表，并总结高意向客户的跟进优先级。' },
  { label: '📝 检索草稿与选题灵感', prompt: '请调用 admin_query_visitor_painpoints 与 admin_search_private_drafts，帮我结合草稿箱生成 3 个高转化选题。' },
  { label: '🔄 同步双站知识库', prompt: '请立即执行 admin_trigger_sync 同步双站知识库并清理过期缓存。' }
]

export function CopilotWorkspace() {
  const {
    enabled,
    brandName,
    isOpen,
    setIsOpen,
    viewMode,
    setViewMode,
    messages = [],
    sendMessage,
    stopStreaming,
    clearMessages,
    isStreaming,
    reasoningStatus,
    chips = [],
    quota,
    isAdmin,
    authenticateAdmin,
    logoutAdmin,
    showAdminAuthBar,
    setShowAdminAuthBar,
    currentContext,
    workspaceInputRef
  } = useCopilot()

  const [draft, setDraft] = useState('')
  const [passphraseInput, setPassphraseInput] = useState('')
  const [authError, setAuthError] = useState('')
  const [touchDeltaY, setTouchDeltaY] = useState(0)

  const touchStartYRef = useRef(0)
  const scrollContainerRef = useRef(null)
  const shouldAutoScrollRef = useRef(true)
  const lastMsg = messages[messages.length - 1]

  useEffect(() => {
    if (lastMsg?.role === 'user') {
      shouldAutoScrollRef.current = true
    }
    const el = scrollContainerRef.current
    if (!el || !shouldAutoScrollRef.current) return
    el.scrollTop = el.scrollHeight
  }, [messages.length, lastMsg?.role, lastMsg?.text?.length, lastMsg?.cards?.length, reasoningStatus])

  if (!enabled || !isOpen) return null

  const handleMessagesScroll = () => {
    const el = scrollContainerRef.current
    if (!el) return
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    shouldAutoScrollRef.current = distFromBottom <= 96
  }

  const handleSend = e => {
    if (e) e.preventDefault()
    if (!draft.trim() || isStreaming) return
    shouldAutoScrollRef.current = true
    const q = draft
    setDraft('')
    sendMessage(q)
  }

  const handleAdminUnlock = async e => {
    e.preventDefault()
    setAuthError('')
    try {
      await authenticateAdmin(passphraseInput)
      setPassphraseInput('')
    } catch (err) {
      setAuthError(err.message || '口令错误')
    }
  }

  const handleTouchStart = e => {
    touchStartYRef.current = e.touches[0]?.clientY || 0
  }
  const handleTouchMove = e => {
    const cur = e.touches[0]?.clientY || 0
    const delta = Math.max(0, cur - touchStartYRef.current)
    setTouchDeltaY(delta)
  }
  const handleTouchEnd = () => {
    if (touchDeltaY > 95) {
      setIsOpen(false)
    }
    setTouchDeltaY(0)
  }

  const isModalDesktop = viewMode === 'modal'

  return (
    <>
      {/* 居中宽屏模态或移动端时加柔光遮罩；桌面右侧分屏陪读时不遮挡左侧原文 */}
      <div
        onClick={() => setIsOpen(false)}
        className={`fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px] transition-opacity ${
          isModalDesktop ? 'block' : 'block md:hidden'
        }`}
      />

      <aside
        data-testid='tc-workspace'
        aria-label='Tangly Copilot 交互工作台'
        style={
          touchDeltaY > 0
            ? { transform: `translateY(${Math.min(touchDeltaY, 260)}px)` }
            : undefined
        }
        className={`fixed z-50 flex flex-col overflow-hidden transition-all duration-200 backdrop-blur-2xl shadow-2xl ${
          isAdmin
            ? 'border border-amber-400/70 bg-stone-50/95 dark:bg-neutral-950/95 ring-1 ring-amber-500/30'
            : 'border border-neutral-200/90 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95'
        } ${
          isModalDesktop
            ? 'inset-x-0 bottom-0 h-[88vh] rounded-t-3xl md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:h-[84vh] md:w-[min(92vw,900px)] md:rounded-2xl'
            : 'inset-x-0 bottom-0 h-[88vh] rounded-t-3xl md:inset-auto md:right-4 md:top-20 md:bottom-4 md:h-auto md:w-[440px] md:max-w-[calc(100vw-2rem)] md:rounded-2xl'
        }`}>
        {/* 移动端下拉关闭手柄 */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className='md:hidden flex justify-center pt-2.5 pb-1 cursor-grab active:cursor-grabbing'>
          <span className='h-1.5 w-11 rounded-full bg-neutral-300 dark:bg-neutral-700' />
        </div>

        {/* 头部状态栏 */}
        <header
          className={`flex items-center justify-between gap-2 px-4 py-3 border-b ${
            isAdmin
              ? 'border-amber-300/60 dark:border-amber-700/40 bg-gradient-to-r from-amber-50/90 via-white to-amber-50/60 dark:from-amber-950/40 dark:via-neutral-950 dark:to-neutral-950'
              : 'border-neutral-200/80 dark:border-neutral-800/80'
          }`}>
          <div className='flex items-center gap-2 min-w-0'>
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full tc-pulse-dot ${
                isAdmin ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
            />
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5'>
                <span className='text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate'>
                  {isAdmin ? '👑 Tangly Private Chief of Staff' : brandName}
                </span>
              </div>
              <div className='text-[10px] text-neutral-500 dark:text-neutral-400 truncate'>
                {isAdmin
                  ? '私人秘书态（琥珀暗金 · 已开启私密草稿与 CRM 工具）'
                  : `今日剩余 ${quota.remaining}/${quota.limit} 轮 · ${quota.unlocked ? '已解锁高额度' : '双站实时溯源'}`}
              </div>
            </div>
          </div>

          <div className='flex items-center gap-1 shrink-0'>
            {messages.length > 0 && (
              <button
                type='button'
                onClick={clearMessages}
                title='新对话'
                className='rounded-lg px-2 py-1 text-[11px] text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition'>
                清空
              </button>
            )}
            <button
              type='button'
              onClick={() => setViewMode(isModalDesktop ? 'split' : 'modal')}
              className='hidden md:inline-flex rounded-lg border border-neutral-200 dark:border-neutral-700 px-2 py-1 text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition'>
              {isModalDesktop ? '分屏伴读' : '宽屏展开'}
            </button>
            <button
              type='button'
              onClick={() => (isAdmin ? logoutAdmin() : setShowAdminAuthBar(v => !v))}
              title={isAdmin ? '退出私人秘书态' : '站长私人秘书解锁 (Ctrl+Shift+A)'}
              className={`rounded-lg px-2 py-1 text-xs transition ${
                isAdmin
                  ? 'bg-amber-200/80 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200'
                  : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
              }`}>
              {isAdmin ? '退出秘书态' : '🔐'}
            </button>
            <button
              type='button'
              onClick={() => setIsOpen(false)}
              aria-label='关闭工作台'
              className='rounded-lg px-2 py-1 text-sm text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition'>
              ✕
            </button>
          </div>
        </header>

        {/* 管理员口令校验栏 */}
        {showAdminAuthBar && !isAdmin && (
          <form
            onSubmit={e => {
              void handleAdminUnlock(e)
            }}
            className='px-4 py-2.5 border-b border-amber-300/60 bg-amber-50/90 dark:bg-amber-950/30 flex items-center gap-2'>
            <input
              type='password'
              value={passphraseInput}
              onChange={e => setPassphraseInput(e.target.value)}
              placeholder='输入站长私人秘书口令（COPILOT_ADMIN_SECRET）'
              className='flex-1 min-w-0 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs outline-none'
            />
            <button
              type='submit'
              className='shrink-0 rounded-lg bg-amber-500 hover:bg-amber-600 text-neutral-950 font-semibold px-3 py-1.5 text-xs'>
              解锁
            </button>
            {authError && <span className='text-[11px] text-rose-600'>{authError}</span>}
          </form>
        )}

        {/* 对话内容区 */}
        <div
          ref={scrollContainerRef}
          onScroll={handleMessagesScroll}
          className='flex-1 overflow-y-auto px-4 py-4 space-y-4 tc-thin-scroll'>
          {messages.length === 0 && (
            <div className='space-y-4 py-2'>
              <div className='rounded-2xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/70 p-4'>
                <div className='text-sm font-bold text-neutral-900 dark:text-white'>
                  你好，我是 Tangly 的数字分身 👋
                </div>
                <p className='mt-1.5 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed'>
                  我实时联动了 <strong>blog.tangly1024.com</strong> 全部公开实战复盘，与{' '}
                  <strong>www.tangly1024.com</strong> 主站工具/咨询矩阵。你可以问我具体架构细节、NotionNext 建站问题，或探讨一人公司/商业网站定制。
                </p>
                {currentContext?.currentTitle && (
                  <div className='mt-2.5 rounded-xl bg-white dark:bg-neutral-800/80 px-3 py-2 text-[11px] text-neutral-600 dark:text-neutral-300 border border-neutral-200/60 dark:border-neutral-700/60'>
                    📖 当前伴读：《{currentContext.currentTitle}》
                  </div>
                )}
              </div>

              <div className='space-y-1.5'>
                <div className='text-[11px] font-medium text-neutral-500 dark:text-neutral-400'>
                  点击直接开始推演：
                </div>
                {chips.slice(0, 3).map(chip => (
                  <button
                    key={chip}
                    type='button'
                    onClick={() => sendMessage(chip)}
                    className='w-full text-left rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-2.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:border-emerald-500 transition'>
                    ✨ {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(msg => {
            const isUser = msg.role === 'user'
            return (
              <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                {isUser ? (
                  <div className='max-w-[88%] space-y-1.5'>
                    {msg.quoteText && (
                      <div className='rounded-xl border-l-2 border-emerald-400 bg-neutral-100 dark:bg-neutral-800/90 px-3 py-1.5 text-[11px] text-neutral-600 dark:text-neutral-300 italic'>
                        “{msg.quoteText.slice(0, 140)}
                        {msg.quoteText.length > 140 ? '…' : ''}”
                      </div>
                    )}
                    <div className='rounded-2xl rounded-br-sm bg-neutral-900 dark:bg-emerald-500 text-white dark:text-neutral-950 px-3.5 py-2.5 text-[13px] sm:text-sm font-medium shadow-sm'>
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  <div className='w-full max-w-full rounded-2xl border border-neutral-200/75 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 px-3.5 py-3 shadow-sm'>
                    {msg.text ? (
                      <SafeMessageMarkdown text={msg.text} showCursor={Boolean(msg.isStreaming)} />
                    ) : msg.isStreaming ? (
                      <div className='flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 py-1'>
                        <span className='h-2 w-2 rounded-full bg-emerald-500 tc-pulse-dot shrink-0' />
                        <span>{reasoningStatus || '正在检索并组织回答...'}</span>
                      </div>
                    ) : null}

                    {(msg.cards || []).map((card, idx) => {
                      if (card.type === 'citation') {
                        return <CitationCardGroup key={`cit-${idx}`} card={card} />
                      }
                      if (card.type === 'product_bridge') {
                        return <ProductBridgeCardGroup key={`prod-${idx}`} card={card} />
                      }
                      if (card.type === 'lead_capture') {
                        return <LeadCaptureCard key={`lead-${idx}`} card={card} />
                      }
                      return null
                    })}

                    {!msg.isStreaming && msg.model && (
                      <div className='mt-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[10px] font-mono text-neutral-400'>
                        <span>
                          {msg.model}
                          {msg.cache === 'HIT' ? ' · L0 Cache HIT ($0)' : ''}
                        </span>
                        {msg.usage?.totalTokens > 0 && (
                          <span>{msg.usage.totalTokens} tokens</span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}

          {isStreaming && reasoningStatus && Boolean(lastMsg?.text) && (
            <div className='flex items-center gap-2 rounded-xl border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200'>
              <span className='h-2 w-2 rounded-full bg-emerald-500 tc-pulse-dot shrink-0' />
              <span>{reasoningStatus}</span>
            </div>
          )}
        </div>

        {/* 私人秘书快捷指令栏 */}
        {isAdmin && (
          <div className='px-3.5 py-2 border-t border-amber-200/70 dark:border-amber-800/40 bg-amber-50/70 dark:bg-amber-950/20 flex gap-1.5 overflow-x-auto tc-thin-scroll'>
            {ADMIN_SHORTCUTS.map(sc => (
              <button
                key={sc.label}
                type='button'
                disabled={isStreaming}
                onClick={() => sendMessage(sc.prompt)}
                className='shrink-0 rounded-full border border-amber-400/50 bg-white dark:bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 transition'>
                {sc.label}
              </button>
            ))}
          </div>
        )}

        {/* 底部输入框 */}
        <form
          onSubmit={handleSend}
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
          className='p-3 border-t border-neutral-200/80 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/80'>
          <div className='flex items-end gap-2'>
            <textarea
              ref={workspaceInputRef}
              rows={2}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSend()
                }
              }}
              placeholder={
                isAdmin
                  ? '输入秘书指令或口述文章灵感让我写入 Notion 草稿箱...'
                  : '继续追问细节，或输入 /admin 口令解锁私人秘书...'
              }
              className='flex-1 min-w-0 resize-none rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-3 py-2 text-xs sm:text-sm text-neutral-900 dark:text-white outline-none focus:border-emerald-500'
            />
            {isStreaming ? (
              <button
                type='button'
                onClick={stopStreaming}
                className='shrink-0 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2.5 text-xs font-semibold transition'>
                停止
              </button>
            ) : (
              <button
                type='submit'
                disabled={!draft.trim()}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-40 ${
                  isAdmin
                    ? 'bg-amber-500 hover:bg-amber-400 text-neutral-950'
                    : 'bg-neutral-900 hover:bg-neutral-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-neutral-950'
                }`}>
                发送
              </button>
            )}
          </div>
        </form>
      </aside>
    </>
  )
}
