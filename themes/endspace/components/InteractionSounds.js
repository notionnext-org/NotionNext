import { createContext, useEffect, useRef, useState } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'

export const SoundContext = createContext(null)
const preferenceKey = 'endspace:interaction-sounds'

// A soft switch click and the same two notes in opposite directions.
// Each note is [delay in seconds, frequency in Hz, decay in seconds].
const cues = {
  tap: [[0, 640, 0.055]],
  open: [
    [0, 520, 0.07],
    [0.04, 780, 0.09]
  ],
  close: [
    [0, 780, 0.055],
    [0.035, 520, 0.08]
  ]
}

function playCue(audio, cue) {
  const now = audio.currentTime
  for (const [delay, frequency, duration] of cues[cue]) {
    const start = now + delay
    const end = start + duration
    const tone = audio.createOscillator()
    const envelope = audio.createGain()
    tone.frequency.setValueAtTime(frequency, start)
    tone.frequency.exponentialRampToValueAtTime(frequency * 0.85, end)
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(0.072, start + 0.003)
    envelope.gain.exponentialRampToValueAtTime(0.00016, end)
    tone.connect(envelope).connect(audio.destination)
    tone.start(start)
    tone.stop(end)
  }
}

export default function InteractionSounds({ children, ...props }) {
  const available = siteConfig('ENDSPACE_INTERACTION_SOUNDS', true, CONFIG)
  const [enabled, setEnabled] = useState(false)
  const audio = useRef(null)
  const lastPlayed = useRef(-Infinity)

  useEffect(() => {
    try {
      setEnabled(window.localStorage.getItem(preferenceKey) !== 'off')
    } catch {
      setEnabled(true)
    }
    return () => {
      audio.current?.close().catch(() => {})
      audio.current = null
    }
  }, [])

  // Create a single Web Audio context on demand, independent of the music player.
  function sound(cue) {
    const Context = window.AudioContext || window.webkitAudioContext
    const now = performance.now()
    if (!Context || now - lastPlayed.current < 90) return
    try {
      if (!audio.current) audio.current = new Context()
      const context = audio.current
      if (context.state !== 'running') context.resume().catch(() => {})
      playCue(context, cue)
      lastPlayed.current = now
    } catch {
      // Audio may be unavailable in restricted browser contexts.
    }
  }

  function toggle() {
    setEnabled(!enabled)
    if (!enabled) sound('open')
    try {
      window.localStorage.setItem(preferenceKey, enabled ? 'off' : 'on')
    } catch {
      // Keep the in-memory preference when storage is blocked.
    }
  }

  function play(cue) {
    if (available && enabled) sound(cue)
  }

  function handleLink(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const link = event.target.closest('a[href]')
    if (!link || link.closest('#article-wrapper, #comments')) return
    if (link.origin === window.location.origin) play('tap')
  }

  return (
    <SoundContext.Provider value={available ? { enabled, toggle, play } : null}>
      <div
        {...props}
        onClickCapture={enabled && available ? handleLink : undefined}
      >
        {children}
      </div>
    </SoundContext.Provider>
  )
}
