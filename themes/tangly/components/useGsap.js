import { useEffect } from 'react'

let scrollTriggerRegistered = false

/**
 * 客户端动态加载 GSAP + ScrollTrigger，并在卸载时安全清理上下文
 */
export function useGsap(scopeRef, setup, deps = []) {
  useEffect(() => {
    if (typeof window === 'undefined' || !scopeRef?.current) return

    let cancelled = false
    let ctx = null

    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false
    const isMobile =
      window.matchMedia?.('(max-width: 767px)')?.matches ||
      window.matchMedia?.('(pointer: coarse)')?.matches ||
      false

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      .then(([gsapMod, stMod]) => {
        if (cancelled || !scopeRef.current) return

        const gsap = gsapMod.default || gsapMod.gsap || gsapMod
        const ScrollTrigger = stMod.ScrollTrigger || stMod.default

        if (!scrollTriggerRegistered && ScrollTrigger) {
          gsap.registerPlugin(ScrollTrigger)
          scrollTriggerRegistered = true
        }

        if (!reduced) {
          scopeRef.current.classList.add('is-anim-ready')
        }

        ctx = gsap.context(() => {
          setup({ gsap, ScrollTrigger, reduced, isMobile })
        }, scopeRef)
      })
      .catch(() => {
        // 降级为静态可见，避免影响首屏内容
      })

    return () => {
      cancelled = true
      if (ctx) ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
