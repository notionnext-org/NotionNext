import { useEffect, useRef } from 'react'

export default function CursorEffects() {
  const host = useRef(null)
  useEffect(() => {
    const enabled = window.matchMedia(
      '(any-pointer: fine) and (prefers-reduced-motion: no-preference)'
    )
    let effect
    let disposed = false

    const sync = async () => {
      if (!enabled.matches) {
        effect?.destroy()
        effect = null
        return
      }
      try {
        const { BAClickFX } = await import('ba-click-fx')
        if (disposed || !enabled.matches || effect) return

        // A #000000 emitter has zero energy and disappears in overlay mode.
        // Keep the original coverage and tint the composited pixels instead.
        effect = new BAClickFX({
          target: host.current,
          outputCompositing: 'browser-overlay',
          hostCompositing: 'source-over',
          trailAlways: true,
          scale: 0.75,
          opacity: 0.8,
          inputFilter: event => event.pointerType !== 'touch'
        })
        effect.setFxParams({
          'bloom.intensity': 0.12,
          'trail.width': 4,
          'trail.lifetimeMs': 240,
          'disk.radius': 32,
          'disk.lifetimeMs': 120
        })
      } catch (error) {
        console.warn('[Endspace] Cursor effects unavailable', error)
      }
    }

    const onChange = () => {
      void sync()
    }
    onChange()
    enabled.addEventListener('change', onChange)
    return () => {
      disposed = true
      enabled.removeEventListener('change', onChange)
      effect?.destroy()
    }
  }, [])

  return <div ref={host} className='endspace-cursor-fx' aria-hidden='true' />
}
