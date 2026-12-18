import { createContext, useEffect, useRef, useState } from 'react'
import { siteConfig } from '@/lib/config'
import CONFIG from '../config'

export const SoundContext = createContext(null)
const preferenceKey = 'endspace:interaction-sounds'

// Offsets and durations in seconds in switches.wav. Both recordings are CC0.
// https://freesound.org/people/getwecked/sounds/764661/ (mechanical key)
// https://freesound.org/people/ZekiFoxx/sounds/259867/ (piano power switch)
const cues = {
  tap: [0, 0.12],
  open: [0.12, 0.18],
  close: [0.3, 0.12]
}

async function fetchRecording() {
  try {
    const response = await fetch('/audio/endspace/switches.wav')
    if (response.ok) return await response.arrayBuffer()
  } catch {
    // A missing recording should leave the controls usable offline.
  }
  return null
}

export default function InteractionSounds({ children, ...props }) {
  const available = siteConfig('ENDSPACE_INTERACTION_SOUNDS', true, CONFIG)
  const [enabled, setEnabled] = useState(false)
  const audio = useRef(null)
  /** @type {import('react').MutableRefObject<Promise<ArrayBuffer | null> | null>} */
  const recording = useRef(null)
  /** @type {import('react').MutableRefObject<Promise<AudioBuffer> | null>} */
  const decoded = useRef(null)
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

  // Preload one small recording, keeping audio initialization behind a gesture.
  useEffect(() => {
    if (available && enabled) recording.current ??= fetchRecording()
  }, [available, enabled])

  // Create a single Web Audio context on demand, independent of the music player.
  async function sound(cue) {
    const Context = window.AudioContext || window.webkitAudioContext
    const now = performance.now()
    if (!Context || now - lastPlayed.current < 90) return
    lastPlayed.current = now
    try {
      if (!audio.current) audio.current = new Context()
      const context = audio.current
      if (context.state !== 'running') await context.resume()
      if (!decoded.current) {
        recording.current ??= fetchRecording()
        const bytes = await recording.current
        if (!bytes) {
          recording.current = null
          return
        }
        decoded.current ??= context.decodeAudioData(bytes)
      }
      const buffer = await decoded.current
      // Discard stale clicks after a slow load, navigation or mute.
      if (
        audio.current !== context ||
        lastPlayed.current !== now ||
        performance.now() - now > 200
      )
        return
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      source.start(0, ...cues[cue])
    } catch {
      recording.current = null
      decoded.current = null
    }
  }

  function toggle() {
    setEnabled(!enabled)
    if (enabled) lastPlayed.current = -Infinity
    else sound('open')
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
