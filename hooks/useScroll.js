import { useEffect, useRef } from 'react'

const listeners = new Set()
let rafId = null
let isBound = false

function notifyAll() {
  rafId = null
  const scrollY = window.scrollY || window.pageYOffset || 0
  listeners.forEach(cb => {
    try {
      cb(scrollY)
    } catch (e) {
      console.error('[useScroll] listener error:', e)
    }
  })
}

function handleWindowScroll() {
  if (rafId !== null) return
  rafId = window.requestAnimationFrame(notifyAll)
}

function subscribeScroll(cb) {
  listeners.add(cb)
  if (!isBound && typeof window !== 'undefined') {
    window.addEventListener('scroll', handleWindowScroll, { passive: true })
    isBound = true
  }
  return () => {
    listeners.delete(cb)
    if (listeners.size === 0 && isBound && typeof window !== 'undefined') {
      window.removeEventListener('scroll', handleWindowScroll)
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      isBound = false
    }
  }
}

/**
 * 共享的 passive + rAF 节流滚动监听 Hook
 * 全站多个组件复用同一个 window scroll 监听器，每帧最多触发一次回调
 * @param {(scrollY: number) => void} callback
 * @param {{ immediate?: boolean }} options
 */
export default function useScroll(callback, { immediate = false } = {}) {
  const cbRef = useRef(callback)
  cbRef.current = callback

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handler = scrollY => cbRef.current?.(scrollY)
    if (immediate) {
      handler(window.scrollY || window.pageYOffset || 0)
    }
    return subscribeScroll(handler)
  }, [immediate])
}
