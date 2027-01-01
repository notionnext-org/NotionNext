import { useState } from 'react'
import { useBrowserIdle } from '@/hooks/useBrowserIdle'
import { siteConfig } from '@/lib/config'

// 等到需要时才挂载整个播放器，避免样式、封面和 meting-js 提前发起请求。
export default function MusicPlayerGate({
  children,
  notionConfig,
  pluginsIdle,
  inline = false
}) {
  const value = siteConfig(
    'MUSIC_PLAYER_LOAD_STRATEGY',
    'immediate',
    notionConfig
  )
  const strategy = typeof value === 'string' ? value.trim().toLowerCase() : ''
  const [requested, setRequested] = useState(false)
  // 全局播放器复用插件的空闲状态，主题内置播放器独立调度。
  const idle = useBrowserIdle(strategy === 'idle' && pluginsIdle === undefined)

  if (strategy === 'idle') return (pluginsIdle ?? idle) ? children : null
  if (strategy !== 'interaction' || requested) return children

  if (!inline && !siteConfig('MUSIC_PLAYER_VISIBLE', true, notionConfig)) {
    return null
  }
  const lang = siteConfig('LANG', 'zh-CN', notionConfig)
  const label = String(lang).startsWith('zh')
    ? '加载音乐播放器'
    : 'Load music player'

  return (
    <button
      type='button'
      aria-label={label}
      title={label}
      className={`flex items-center justify-center rounded-full focus-visible:ring-2 ${
        inline
          ? 'h-10 w-10 text-[var(--endspace-text-muted)]'
          : 'fixed bottom-4 left-4 z-50 h-11 w-11 gap-2 bg-white text-sm text-gray-800 shadow-md hover:bg-gray-100 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700 sm:w-auto sm:px-4'
      }`}
      onClick={() => setRequested(true)}
    >
      <svg
        aria-hidden='true'
        viewBox='0 0 24 24'
        width='18'
        height='18'
        fill='currentColor'
      >
        <path d='M9 5v11.5a4 4 0 1 0 2 3.5V10l9-2v6.5a4 4 0 1 0 2 3.5V2z' />
      </svg>
      {!inline && <span className='hidden sm:inline'>{label}</span>}
    </button>
  )
}
