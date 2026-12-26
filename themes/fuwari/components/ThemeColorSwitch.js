import { useEffect, useState } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'

const STORAGE_HUE_KEY = 'fuwari-theme-hue'

function hslToHex(h, s, l) {
  s /= 100
  l /= 100
  const a = (s * Math.min(l, 1 - l))
  const f = n => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

function normalizeHue(value, fallback) {
  const hue = Number.parseInt(value, 10)
  if (!Number.isFinite(hue)) return fallback
  return Math.min(360, Math.max(0, hue))
}

function getDefaultHue() {
  return normalizeHue(siteConfig('FUWARI_THEME_COLOR_HUE', 250, CONFIG), 250)
}

function softColor(hue) {
  return `hsla(${hue}, 85%, 62%, 0.14)`
}

export function getThemeColorStyle() {
  const hue = getDefaultHue()
  return {
    '--fuwari-default-primary': hslToHex(hue, 85, 62),
    '--fuwari-default-primary-soft': softColor(hue)
  }
}

const ThemeColorSwitch = ({ panelRef, visible = true, rootRef }) => {
  const enabled = siteConfig('FUWARI_WIDGET_THEME_COLOR_SWITCHER', true, CONFIG)
  const defaultHue = getDefaultHue()
  const [hue, setHue] = useState(defaultHue)
  const color = hslToHex(hue, 85, 62)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_HUE_KEY)
    setHue(normalizeHue(stored, defaultHue))
  }, [defaultHue])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.style.setProperty('--fuwari-primary', color)
    root.style.setProperty('--fuwari-primary-soft', softColor(hue))
    return () => {
      root.style.removeProperty('--fuwari-primary')
      root.style.removeProperty('--fuwari-primary-soft')
    }
  }, [color, hue, rootRef])

  const handleSelect = nextHue => {
    setHue(nextHue)
    localStorage.setItem(STORAGE_HUE_KEY, String(nextHue))
  }

  if (!visible || !enabled) return null

  const copyHex = () => {
    void navigator.clipboard.writeText(color)
  }

  return (
    <div
      ref={panelRef}
      className='fuwari-card absolute right-3 md:right-4 top-12 p-0 w-[min(20rem,calc(100vw-2rem))] md:w-80 z-50'>
      <section className='fuwari-theme-panel p-4'>
      <div className='flex items-center justify-between mb-3'>
        <h3 className='fuwari-section-title text-xl font-bold'>Theme Color</h3>
        <div className='flex items-center gap-2'>
          <button
            type='button'
            onClick={() => handleSelect(defaultHue)}
            className='fuwari-tool-btn w-8 h-8'
            title='Reset default hue'>
            <i className='fas fa-rotate-left text-xs' />
          </button>
          <button
            type='button'
            onClick={copyHex}
            className='px-2 h-8 rounded-md bg-[var(--fuwari-bg-soft)] border border-[var(--fuwari-border)] text-[var(--fuwari-primary)] font-bold'>
            {hue}
          </button>
        </div>
      </div>
      <div className='fuwari-hue-wrap'>
        <input
          type='range'
          min='0'
          max='360'
          step='5'
          value={hue}
          onChange={e => handleSelect(parseInt(e.target.value, 10))}
          className='fuwari-hue-slider'
        />
      </div>
      <p className='text-xs text-[var(--fuwari-muted)] mt-2 break-all'>Current HEX: {color}</p>
      </section>
    </div>
  )
}

export default ThemeColorSwitch

