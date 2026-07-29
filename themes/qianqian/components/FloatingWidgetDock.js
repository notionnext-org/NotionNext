import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { useAiStore } from '@/lib/store/aiStore'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'

/**
 * 千浅主题右侧浮动 Dock
 */
export const FloatingWidgetDock = () => {
  const { isDarkMode, toggleDarkMode } = useGlobal()
  const contactEmail = siteConfig('CONTACT_EMAIL')
  const {
    toggleOpen,
    setContext,
    setTriggerType,
    clearActiveContext,
    selectedText,
    setActiveContext
  } = useAiStore()
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const lastScrollY = useRef(0)
  const router = useRouter()

  const handleScrollTop = () => {
    if (typeof window === 'undefined') return
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleOpenAi = () => {
    setTriggerType('global')
    if (selectedText) {
      setActiveContext(selectedText, {
        source: 'selection',
        scope: router.asPath
      })
      setContext('')
    } else {
      clearActiveContext()
    }
    toggleOpen()
  }

  const handleOpenChat = () => {
    if (typeof window === 'undefined' || !contactEmail) return
    window.location.href = `mailto:${contactEmail}`
  }

  const handleEmail = () => {
    if (typeof window === 'undefined' || !contactEmail) return
    window.location.href = `mailto:${contactEmail}`
  }

  const handleThemeToggle = () => {
    toggleDarkMode()
  }

  useEffect(() => {
    setMounted(true)
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      if (currentScrollY < 360) {
        setVisible(false)
      } else if (currentScrollY > lastScrollY.current) {
        setVisible(false)
      } else if (currentScrollY < lastScrollY.current) {
        setVisible(true)
      }
      lastScrollY.current = currentScrollY
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  if (!mounted) return null

  const mobileButtonClassName =
    'flex h-12 w-12 items-center justify-center border border-white/20 bg-black/90 text-white shadow-xl backdrop-blur-md transition-transform active:scale-95'

  return (
    <>
      <div
        data-ai-dock
        className={`fixed right-4 z-50 hidden flex-col gap-3 transition-opacity duration-200 lg:flex ${
          visible
            ? 'bottom-20 opacity-100 translate-y-0'
            : 'bottom-4 opacity-0 translate-y-20 pointer-events-none'
        }`}
      >
        <div className='relative'>
          {selectedText && (
            <div className='absolute right-12 top-1/2 flex -translate-y-1/2 items-center gap-2 whitespace-nowrap border border-white/30 bg-black/95 px-3 py-1 text-[11px] font-medium text-white shadow-lg backdrop-blur'>
              <svg
                className='h-3.5 w-3.5'
                viewBox='0 0 24 24'
                fill='currentColor'
              >
                <path d='M13 2L3 14h6l-1 8 10-12h-6l1-8z' />
              </svg>
              Ask AI
            </div>
          )}
          <button
            type='button'
            onClick={handleOpenAi}
            className='flex h-10 w-10 items-center justify-center rounded-xl border border-gray-700 bg-black/80 shadow-lg backdrop-blur-md transition-transform active:scale-95'
            aria-label='AI 对话'
          >
            <i className='fa-solid fa-robot text-gray-200 text-sm' />
          </button>
        </div>
        <button
          type='button'
          onClick={handleOpenChat}
          className='group flex h-10 w-10 items-center justify-center rounded-xl border border-gray-700 bg-black/80 shadow-lg backdrop-blur-md transition-transform active:scale-95'
          aria-label='联系作者'
        >
          <i className='fa-regular fa-envelope text-gray-200 text-sm transition-colors group-hover:fa-solid' />
        </button>
        <button
          type='button'
          onClick={handleThemeToggle}
          className='group flex h-10 w-10 items-center justify-center rounded-xl border border-gray-700 bg-black/80 shadow-lg backdrop-blur-md transition-transform active:scale-95'
          aria-label='切换主题'
        >
          <i
            className={`fa-solid ${
              isDarkMode ? 'fa-sun text-white' : 'fa-moon text-gray-300'
            } text-sm transition-transform group-hover:rotate-45`}
          />
        </button>
        <button
          type='button'
          onClick={handleScrollTop}
          className='flex h-10 w-10 items-center justify-center border border-gray-700 bg-[#efeee9] text-black shadow-lg font-bold transition-transform active:scale-95'
          aria-label='回到顶部'
        >
          <i className='fa-solid fa-arrow-up text-sm' />
        </button>
      </div>

      <div
        data-ai-dock
        className={`fixed right-3 z-50 flex flex-row items-center gap-2 transition-opacity duration-200 lg:hidden ${
          visible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-20 pointer-events-none'
        }`}
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
      >
        <button
          type='button'
          onClick={handleOpenAi}
          className={mobileButtonClassName}
          aria-label='打开 AI 助手'
        >
          <i className='fa-solid fa-robot text-lg text-gray-200' />
        </button>
        <button
          type='button'
          onClick={handleEmail}
          className={mobileButtonClassName}
          aria-label='发邮件给我'
        >
          <i className='fa-regular fa-envelope text-lg text-gray-200' />
        </button>
        <button
          type='button'
          onClick={handleThemeToggle}
          className={mobileButtonClassName}
          aria-label='切换主题'
        >
          <i
            className={`fa-solid ${
              isDarkMode ? 'fa-sun text-white' : 'fa-moon text-gray-300'
            } text-lg`}
          />
        </button>
        <button
          type='button'
          onClick={handleScrollTop}
          className={mobileButtonClassName}
          aria-label='回到顶部'
        >
          <i className='fa-solid fa-arrow-up text-lg text-white' />
        </button>
      </div>
    </>
  )
}

export default FloatingWidgetDock
