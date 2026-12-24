'use client'

import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

const CopilotContext = createContext(null)

const DEFAULT_PROMPTS = [
  '问问 Tangly：如何搭建只读规划 + 本地执行的 AI 编程工作流？',
  '如何用 NotionNext 打造高转化一人公司官网与内容飞轮？',
  '主站 Tangly Starter 和 Tangly Risk Lab 分别能解决什么问题？'
]

export function isCopilotFeatureEnabled(NOTION_CONFIG) {
  const raw = siteConfig('COPILOT_ENABLE', false, NOTION_CONFIG)
  return raw === true || raw === 'true' || raw === 'Yes' || raw === 1
}

function getOrCreateDeviceId() {
  if (typeof window === 'undefined') return 'ssr-device'
  try {
    const key = 'tc_device_id_v1'
    let id = window.localStorage.getItem(key)
    if (!id) {
      id =
        (typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `tc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`)
      window.localStorage.setItem(key, id)
    }
    return id
  } catch {
    return 'ephemeral-device'
  }
}

export function CopilotProvider({ children, post = null }) {
  const { NOTION_CONFIG, isDarkMode } = useGlobal()
  const enabled = isCopilotFeatureEnabled(NOTION_CONFIG)
  const brandName = siteConfig('COPILOT_BRAND_NAME', 'Tangly Copilot', NOTION_CONFIG) || 'Tangly Copilot'
  const statusText =
    siteConfig('COPILOT_STATUS_TEXT', '数字主理人在线 · 已同步双站实战复盘与工具库', NOTION_CONFIG) ||
    '数字主理人在线 · 已同步双站实战复盘与工具库'
  const apiBase = String(siteConfig('COPILOT_API_BASE', '/api/copilot', NOTION_CONFIG) || '/api/copilot').replace(/\/$/, '')

  const [isOpen, setIsOpen] = useState(false)
  const [viewMode, setViewMode] = useState('split') // 'split' | 'modal'
  const [messages, setMessages] = useState([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [reasoningStatus, setReasoningStatus] = useState('')
  const [chips, setChips] = useState(DEFAULT_PROMPTS)
  const [carouselPrompts, setCarouselPrompts] = useState(DEFAULT_PROMPTS)
  const [quota, setQuota] = useState({
    unlocked: false,
    limit: 8,
    remaining: 8,
    freeDailyTurns: 8,
    unlockedDailyTurns: 25
  })
  const [knowledgeStats, setKnowledgeStats] = useState({ docsCount: 0, chunksCount: 0 })
  const [postsIndex, setPostsIndex] = useState([])
  const [adminSecret, setAdminSecret] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [showAdminAuthBar, setShowAdminAuthBar] = useState(false)

  const abortRef = useRef(null)
  const streamAnimRef = useRef(null)
  const commandInputRef = useRef(null)
  const workspaceInputRef = useRef(null)

  useEffect(() => {
    return () => {
      if (streamAnimRef.current?.rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(streamAnimRef.current.rafId)
      }
      streamAnimRef.current = null
    }
  }, [])

  const currentContext = useMemo(
    () => ({
      currentPostId: post?.id || '',
      currentSlug: post?.slug || '',
      currentTitle: post?.title || '',
      currentCategory: post?.category || '',
      currentSummary: post?.summary || ''
    }),
    [post?.id, post?.slug, post?.title, post?.category, post?.summary]
  )

  // Admin authentication remains strictly in React memory for the active page session (never persisted in WebStorage)

  // Load dynamic context chips & quota for current page
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return
    const qs = new URLSearchParams()
    if (currentContext.currentPostId) qs.set('postId', currentContext.currentPostId)
    if (currentContext.currentSlug) qs.set('slug', currentContext.currentSlug)
    if (currentContext.currentTitle) qs.set('title', currentContext.currentTitle)
    if (currentContext.currentCategory) qs.set('category', currentContext.currentCategory)

    fetch(`${apiBase}/context-chips?${qs.toString()}`, {
      headers: { 'x-copilot-device': getOrCreateDeviceId() }
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data?.ok) return
        if (Array.isArray(data.chips) && data.chips.length) setChips(data.chips)
        if (Array.isArray(data.carouselPrompts) && data.carouselPrompts.length) {
          setCarouselPrompts(data.carouselPrompts)
        }
        if (data.quota) setQuota(data.quota)
        if (data.knowledgeStats) setKnowledgeStats(data.knowledgeStats)
      })
      .catch(() => {})
  }, [
    enabled,
    apiBase,
    currentContext.currentPostId,
    currentContext.currentSlug,
    currentContext.currentTitle,
    currentContext.currentCategory
  ])

  const loadPostsIndexOnce = useCallback(async () => {
    if (postsIndex.length > 0 || typeof window === 'undefined') return
    try {
      let res = await fetch('/copilot-posts.json')
      if (!res.ok) {
        res = await fetch('/copilot-index.json')
      }
      if (!res.ok) return
      const json = await res.json()
      if (Array.isArray(json.posts)) {
        setPostsIndex(json.posts)
      }
    } catch {
      // optional instant local search
    }
  }, [postsIndex.length])

  // Listen to global open-copilot triggers (e.g. from TanglyMatrixBar / CTA buttons)
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return
    const handleOpenEvent = evt => {
      setIsOpen(true)
      const q = evt?.detail?.query
      if (q && typeof q === 'string') {
        setTimeout(() => {
          if (workspaceInputRef.current) workspaceInputRef.current.focus()
        }, 80)
      } else {
        setTimeout(() => workspaceInputRef.current?.focus(), 60)
      }
    }
    window.addEventListener('tangly:open-copilot', handleOpenEvent)
    return () => window.removeEventListener('tangly:open-copilot', handleOpenEvent)
  }, [enabled])

  // Global hotkeys: Cmd/Ctrl + K opens Copilot, Ctrl + Shift + A toggles Admin input, Esc closes
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return
    const onKeyDown = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (commandInputRef.current && !isOpen) {
          commandInputRef.current.focus()
          commandInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
          loadPostsIndexOnce()
        } else {
          setIsOpen(prev => !prev)
          setTimeout(() => workspaceInputRef.current?.focus(), 60)
        }
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        setIsOpen(true)
        setShowAdminAuthBar(prev => !prev)
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled, isOpen, loadPostsIndexOnce])

  const authenticateAdmin = useCallback(
    async secretCandidate => {
      const clean = String(secretCandidate || '').trim()
      if (!clean) throw new Error('请输入管理员解锁口令')
      const res = await fetch(`${apiBase}/admin`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-copilot-admin-secret': clean
        },
        body: JSON.stringify({ action: 'verify' })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) {
        throw new Error(json.error || '口令校验未通过')
      }
      setAdminSecret(clean)
      setIsAdmin(true)
      setShowAdminAuthBar(false)
      setMessages(prev => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          role: 'assistant',
          text: '👑 已激活 **Tangly Private Chief of Staff（私人秘书态）**。\n\n你现在可以直接提问或点击下方快捷指令拉取今日流量账单、CRM 新线索、检索未发布草稿并创建新草稿。',
          cards: []
        }
      ])
      return json
    },
    [apiBase]
  )

  const logoutAdmin = useCallback(() => {
    setAdminSecret('')
    setIsAdmin(false)
    setShowAdminAuthBar(false)
  }, [])

  const stopStreaming = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    const anim = streamAnimRef.current
    if (anim) {
      anim.stopRequested = true
      if (anim.rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(anim.rafId)
      }
      const targetId = anim.assistantId
      const pendingCards = anim.queuedCards || []
      streamAnimRef.current = null
      setMessages(prev =>
        prev.map(m =>
          m.id === targetId
            ? {
                ...m,
                isStreaming: false,
                ...(pendingCards.length ? { cards: [...(m.cards || []), ...pendingCards] } : {})
              }
            : m
        )
      )
    }
    setIsStreaming(false)
    setReasoningStatus('')
  }, [])

  const openWorkspace = useCallback((mode = null) => {
    if (mode === 'split' || mode === 'modal') setViewMode(mode)
    setIsOpen(true)
    setTimeout(() => workspaceInputRef.current?.focus(), 80)
  }, [])

  const sendMessage = useCallback(
    async (rawQuery, opts = {}) => {
      const clean = String(rawQuery || '').trim()
      if (!clean) return

      // Inline admin unlock shortcut: `/admin <secret>` or `/logout`
      if (/^\/logout$/i.test(clean)) {
        logoutAdmin()
        return
      }
      if (/^\/admin(?:\s+(.+))?$/i.test(clean)) {
        const match = clean.match(/^\/admin(?:\s+(.+))?$/i)
        const token = match?.[1]?.trim()
        setIsOpen(true)
        if (!token) {
          setShowAdminAuthBar(true)
          return
        }
        try {
          await authenticateAdmin(token)
        } catch (err) {
          setMessages(prev => [
            ...prev,
            {
              id: `err_${Date.now()}`,
              role: 'assistant',
              text: `🔒 私人秘书解锁失败：${err.message}`,
              cards: []
            }
          ])
        }
        return
      }

      if (abortRef.current) abortRef.current.abort()
      if (streamAnimRef.current) {
        streamAnimRef.current.stopRequested = true
        if (streamAnimRef.current.rafId && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(streamAnimRef.current.rafId)
        }
        streamAnimRef.current = null
      }
      const controller = new AbortController()
      abortRef.current = controller

      const userMsg = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: clean,
        quoteText: opts.selectionText || ''
      }
      const assistantId = `a_${Date.now() + 1}`
      const assistantPlaceholder = {
        id: assistantId,
        role: 'assistant',
        text: '',
        cards: [],
        isStreaming: true
      }

      const animSession = {
        rafId: 0,
        assistantId,
        pendingText: '',
        queuedCards: [],
        sseEnded: false,
        donePayload: null,
        headerCache: '',
        stopRequested: false
      }
      streamAnimRef.current = animSession

      const finalizeStreamSession = () => {
        if (streamAnimRef.current !== animSession || animSession.stopRequested) return
        animSession.rafId = 0
        const done = animSession.donePayload || {}
        const cardsToMount = animSession.queuedCards.splice(0)
        if (done.remainingTurns !== undefined) {
          setQuota(prev => ({ ...prev, remaining: Number(done.remainingTurns) }))
        }
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? {
                  ...m,
                  isStreaming: false,
                  cards: cardsToMount.length ? [...(m.cards || []), ...cardsToMount] : m.cards,
                  ...(done.model ? { model: done.model } : {}),
                  ...(done.cache || animSession.headerCache
                    ? { cache: done.cache || animSession.headerCache }
                    : {}),
                  ...(done.usage ? { usage: done.usage } : {})
                }
              : m
          )
        )
        setIsStreaming(false)
        setReasoningStatus('')
        streamAnimRef.current = null
      }

      const scheduleAnimTick = () => {
        if (animSession.stopRequested || animSession.rafId || streamAnimRef.current !== animSession) {
          return
        }
        const runTick = () => {
          animSession.rafId = 0
          if (animSession.stopRequested || streamAnimRef.current !== animSession) return
          if (animSession.pendingText.length > 0) {
            const cps = Array.from(animSession.pendingText)
            const rem = cps.length
            let take = 1
            if (rem > 300) take = Math.min(18, Math.ceil(rem / 26))
            else if (rem > 120) take = 8
            else if (rem > 40) take = 4
            else if (rem > 12) take = 2
            const emitSlice = cps.slice(0, take).join('')
            animSession.pendingText = cps.slice(take).join('')
            setMessages(prev =>
              prev.map(m => (m.id === assistantId ? { ...m, text: (m.text || '') + emitSlice } : m))
            )
          }

          if (animSession.pendingText.length > 0) {
            scheduleAnimTick()
          } else if (animSession.sseEnded) {
            finalizeStreamSession()
          }
        }

        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          animSession.rafId = window.requestAnimationFrame(runTick)
        } else {
          animSession.rafId = setTimeout(runTick, 16)
        }
      }

      const historySnapshot = [...messages, userMsg]
      setMessages(prev => [...prev, userMsg, assistantPlaceholder])
      setIsOpen(true)
      if (opts.viewMode) setViewMode(opts.viewMode)
      setIsStreaming(true)
      setReasoningStatus('🔍 正在理解问题并检索双站知识库...')

      try {
        const headers = {
          'content-type': 'application/json',
          'x-copilot-device': getOrCreateDeviceId()
        }
        if (isAdmin && adminSecret) {
          headers['x-copilot-admin-secret'] = adminSecret
        }

        const res = await fetch(`${apiBase}/chat`, {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            messages: historySnapshot.map(m => ({ role: m.role, text: m.text })),
            query: clean,
            context: {
              ...currentContext,
              selectionText: opts.selectionText || '',
              sourceUrl: typeof window !== 'undefined' ? window.location.href : ''
            },
            mode: isAdmin ? 'admin' : 'public'
          })
        })

        animSession.headerCache = res.headers.get('X-Copilot-Cache') || ''
        const headerRemaining = res.headers.get('X-Copilot-Remaining-Turns')
        if (headerRemaining !== null && !isNaN(Number(headerRemaining))) {
          setQuota(prev => ({ ...prev, remaining: Number(headerRemaining) }))
        }

        if (!res.ok || !res.body) {
          const errJson = await res.json().catch(() => ({}))
          throw new Error(errJson.error || `请求失败 (${res.status})`)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buf = ''

        const handleSseBlock = block => {
          if (!block.trim()) return
          let evtName = 'message'
          let dataRaw = ''
          for (const line of block.split(/\r?\n/)) {
            if (line.startsWith('event:')) evtName = line.slice(6).trim()
            else if (line.startsWith('data:')) dataRaw += line.slice(5).trim()
          }
          if (!dataRaw) return
          let data
          try {
            data = JSON.parse(dataRaw)
          } catch {
            return
          }

          if (evtName === 'status') {
            setReasoningStatus(data.text || '')
          } else if (evtName === 'delta') {
            setReasoningStatus('')
            animSession.pendingText += String(data.text || '')
            scheduleAnimTick()
          } else if (evtName === 'card') {
            animSession.queuedCards.push(data)
            if (animSession.sseEnded && !animSession.pendingText) {
              finalizeStreamSession()
            }
          } else if (evtName === 'done') {
            setReasoningStatus('')
            animSession.donePayload = data
            animSession.sseEnded = true
            if (!animSession.pendingText) {
              finalizeStreamSession()
            } else {
              scheduleAnimTick()
            }
          } else if (evtName === 'error') {
            setReasoningStatus('')
            animSession.sseEnded = true
            setMessages(prev =>
              prev.map(m =>
                m.id === assistantId
                  ? { ...m, isStreaming: false, text: m.text || `⚠️ ${data.message || '请求暂时遇到波动，请稍后重试。'}` }
                  : m
              )
            )
            setIsStreaming(false)
            streamAnimRef.current = null
          }
        }

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          const blocks = buf.split(/\r?\n\r?\n/)
          buf = blocks.pop() || ''
          for (const b of blocks) handleSseBlock(b)
        }
        if (buf.trim()) handleSseBlock(buf)

        if (!animSession.sseEnded) {
          animSession.sseEnded = true
          if (!animSession.pendingText) {
            finalizeStreamSession()
          } else {
            scheduleAnimTick()
          }
        }
      } catch (err) {
        animSession.stopRequested = true
        if (animSession.rafId && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(animSession.rafId)
        }
        if (streamAnimRef.current === animSession) {
          streamAnimRef.current = null
        }
        if (err.name !== 'AbortError') {
          setMessages(prev =>
            prev.map(m =>
              m.id === assistantId
                ? { ...m, isStreaming: false, text: m.text || `⚠️ ${err.message}` }
                : m
            )
          )
        }
        setIsStreaming(false)
        setReasoningStatus('')
      } finally {
        abortRef.current = null
      }
    },
    [apiBase, adminSecret, authenticateAdmin, currentContext, isAdmin, logoutAdmin, messages]
  )

  const submitLead = useCallback(
    async payload => {
      const res = await fetch(`${apiBase}/lead`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-copilot-device': getOrCreateDeviceId()
        },
        body: JSON.stringify({
          ...payload,
          deviceId: getOrCreateDeviceId()
        })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) {
        throw new Error(json.error || '线索提交失败')
      }
      setQuota(prev => ({
        ...prev,
        unlocked: true,
        limit: json.unlockedDailyTurns || prev.unlockedDailyTurns || 25,
        remaining: json.unlockedDailyTurns || prev.unlockedDailyTurns || 25
      }))
      return json
    },
    [apiBase]
  )

  const clearMessages = useCallback(() => {
    setMessages([])
  }, [])

  const value = useMemo(
    () => ({
      enabled,
      brandName,
      statusText,
      isDarkMode,
      isOpen,
      setIsOpen,
      viewMode,
      setViewMode,
      openWorkspace,
      messages,
      sendMessage,
      stopStreaming,
      clearMessages,
      isStreaming,
      reasoningStatus,
      chips,
      carouselPrompts,
      quota,
      knowledgeStats,
      postsIndex,
      loadPostsIndexOnce,
      submitLead,
      isAdmin,
      authenticateAdmin,
      logoutAdmin,
      showAdminAuthBar,
      setShowAdminAuthBar,
      currentContext,
      commandInputRef,
      workspaceInputRef
    }),
    [
      enabled,
      brandName,
      statusText,
      isDarkMode,
      isOpen,
      viewMode,
      openWorkspace,
      messages,
      sendMessage,
      stopStreaming,
      clearMessages,
      isStreaming,
      reasoningStatus,
      chips,
      carouselPrompts,
      quota,
      knowledgeStats,
      postsIndex,
      loadPostsIndexOnce,
      submitLead,
      isAdmin,
      authenticateAdmin,
      logoutAdmin,
      showAdminAuthBar,
      currentContext
    ]
  )

  if (!enabled) {
    return (
      <CopilotContext.Provider value={{ enabled: false, messages: [] }}>
        {children}
      </CopilotContext.Provider>
    )
  }

  return (
    <CopilotContext.Provider value={value}>
      {children}
      <style id='tc-copilot-styles'>{`
        @keyframes tcAuroraFlow {
          0% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            background-position: 0% 50%;
          }
        }
        @keyframes tcPulse {
          0%,
          100% {
            transform: scale(1);
            opacity: 0.9;
          }
          50% {
            transform: scale(1.35);
            opacity: 0.45;
          }
        }
        .tc-aurora-frame {
          background: linear-gradient(
            120deg,
            rgba(16, 185, 129, 0.24),
            rgba(148, 163, 184, 0.22),
            rgba(217, 119, 6, 0.2),
            rgba(16, 185, 129, 0.24)
          );
          background-size: 260% 260%;
          animation: tcAuroraFlow 8s ease infinite;
        }
        .tc-pulse-dot {
          animation: tcPulse 2s ease-in-out infinite;
        }
        @keyframes tcCursorBlink {
          0%,
          49% {
            opacity: 1;
          }
          50%,
          100% {
            opacity: 0.15;
          }
        }
        .tc-stream-cursor {
          display: inline-block;
          width: 2px;
          height: 0.95em;
          margin-left: 3px;
          vertical-align: text-bottom;
          border-radius: 9999px;
          background: #10b981;
          animation: tcCursorBlink 0.9s ease-in-out infinite;
        }
        .tc-thin-scroll::-webkit-scrollbar {
          height: 5px;
          width: 5px;
        }
        .tc-thin-scroll::-webkit-scrollbar-thumb {
          background: rgba(120, 120, 128, 0.35);
          border-radius: 9999px;
        }
      `}</style>
    </CopilotContext.Provider>
  )
}

export function useCopilot() {
  const ctx = useContext(CopilotContext)
  return ctx || { enabled: false, messages: [] }
}
