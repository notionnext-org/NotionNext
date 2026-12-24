import { useEffect, useState } from 'react'

/**
 * 文章右侧粘性目录（从 NotionNext 的 post.toc 渲染）
 */
export default function ArticleToc({ toc = [] }) {
  const [activeId, setActiveId] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined' || !Array.isArray(toc) || toc.length === 0) {
      return
    }

    const headings = toc
      .map(item => ({
        id: item.id,
        el:
          document.getElementById(item.id) ||
          document.querySelector(`[data-id="${item.id}"]`)
      }))
      .filter(item => Boolean(item.el))

    if (headings.length === 0) return

    const syncActive = () => {
      let current = headings[0].id
      for (const h of headings) {
        const top = h.el.getBoundingClientRect().top
        if (top <= 140) current = h.id
        else break
      }
      setActiveId(current)
    }

    syncActive()

    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(syncActive, {
        rootMargin: '-96px 0px -65% 0px',
        threshold: 0
      })
      for (const h of headings) {
        io.observe(h.el)
      }
      return () => io.disconnect()
    }

    window.addEventListener('scroll', syncActive, { passive: true })
    return () => window.removeEventListener('scroll', syncActive)
  }, [toc])

  if (!Array.isArray(toc) || toc.length === 0) return null

  const jumpTo = id => {
    const cleanId = String(id || '').replace(/-/g, '')
    const el =
      document.getElementById(id) ||
      document.getElementById(cleanId) ||
      document.querySelector(`[data-id="${id}"]`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <aside aria-label='文章目录' className='tangly-toc'>
      <div className='tangly-toc-label'>
        <span className='tangly-p-kicker-dot' aria-hidden='true' />
        <span>ON THIS PAGE · 目录</span>
      </div>
      <nav className='mt-4 flex flex-col gap-1.5'>
        {toc.map(item => {
          const isActive = activeId === item.id
          const indent = Math.min(Number(item.indentLevel) || 0, 2)
          return (
            <button
              key={item.id}
              type='button'
              onClick={() => jumpTo(item.id)}
              style={{ paddingLeft: `${indent * 0.85 + 0.75}rem` }}
              className={`tangly-toc-item text-left ${isActive ? 'is-active' : ''}`}
            >
              {item.text}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
