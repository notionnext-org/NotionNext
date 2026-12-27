import { useEffect, useState } from 'react'

// 浏览器繁忙时也能最终加载，未提供空闲回调的浏览器使用定时器。
export function useBrowserIdle(enabled = true) {
  const [idle, setIdle] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const ready = () => setIdle(true)
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(ready, { timeout: 3000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(ready, 2000)
    return () => window.clearTimeout(id)
  }, [enabled])

  return idle
}
