import { createContext, useEffect, useRef, useState } from 'react'
import { siteConfig } from '@/lib/config'

export const AudioContext = createContext(null)

function secureUrl(url) {
  return url?.replace(
    /^http:\/\/(music\.163\.com|p\d+\.music\.126\.net)\//,
    'https://$1/'
  )
}

function usePlaylist() {
  const enabled = siteConfig('MUSIC_PLAYER')
  const meting = siteConfig('MUSIC_PLAYER_METING')
  const server = siteConfig('MUSIC_PLAYER_METING_SERVER') || 'netease'
  const id = siteConfig('MUSIC_PLAYER_METING_ID')
  const [tracks, setTracks] = useState([])

  useEffect(() => {
    if (!enabled) {
      setTracks([])
      return
    }

    const controller = new AbortController()
    const load = async () => {
      let list = siteConfig('MUSIC_PLAYER_AUDIO_LIST')
      if (meting && id) {
        try {
          const params = new URLSearchParams({ server, type: 'playlist', id })
          const response = await fetch(`/api/meting?${params.toString()}`, {
            signal: controller.signal
          })
          if (response.ok) {
            const data = await response.json()
            if (Array.isArray(data) && data.some(track => track?.url))
              list = data
          }
        } catch (error) {
          if (controller.signal.aborted) return
          console.warn('[EndspacePlayer] Using local playlist', error)
        }
      }
      if (!controller.signal.aborted) {
        setTracks(
          Array.isArray(list)
            ? list
                .filter(track => track?.url)
                .map(track => ({
                  ...track,
                  url: secureUrl(track.url),
                  cover: secureUrl(track.cover)
                }))
            : []
        )
      }
    }
    load()
    return () => controller.abort()
  }, [enabled, meting, server, id])

  return tracks
}

// Both navigation layouts control the same audio element, including across breakpoints.
export function EndspaceAudio({ children }) {
  const tracks = usePlaylist()
  const audioRef = useRef(null)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const [mode, setMode] = useState(
    siteConfig('MUSIC_PLAYER_ORDER') === 'random' ? 'random' : 'list'
  )
  const autoPlay = siteConfig('MUSIC_PLAYER_AUTO_PLAY')

  const play = () => {
    const audio = audioRef.current
    setFailed(false)
    if (audio.error) audio.load()
    audio.play().catch(error => {
      // Browsers can reject autoplay or interrupt a pending play on track change.
      if (
        error.name !== 'AbortError' &&
        error.name !== 'NotAllowedError' &&
        audio.error
      ) {
        setFailed(true)
      }
    })
  }

  function select(next, start = true) {
    const audio = audioRef.current
    setIndex(next)
    setFailed(false)
    audio.src = tracks[next].url
    if (start) play()
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!tracks.length) return
    setIndex(0)
    setFailed(false)
    audio.volume = 0.7
    audio.src = tracks[0].url
    const pauseForMedia = event => {
      if (event.target instanceof HTMLMediaElement && event.target !== audio)
        audio.pause()
    }
    document.addEventListener('play', pauseForMedia, true)
    if (autoPlay) play()
    return () => {
      document.removeEventListener('play', pauseForMedia, true)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [tracks, autoPlay])

  function skip(direction, ended = false) {
    const count = tracks.length
    if (ended && mode === 'one') return select(index)
    const step =
      mode === 'random' && count > 1 && direction > 0
        ? 1 + Math.floor(Math.random() * (count - 1))
        : direction
    select((index + step + count) % count, ended || playing)
  }

  const value = {
    tracks,
    index,
    playing,
    failed,
    mode,
    setMode,
    select,
    skip,
    audioRef,
    toggle: () => (audioRef.current.paused ? play() : audioRef.current.pause())
  }

  return (
    <AudioContext.Provider value={value}>
      <audio
        ref={audioRef}
        preload='metadata'
        data-endspace-player
        onPlay={event => {
          if (event.currentTarget.paused) return
          setPlaying(true)
          document.querySelectorAll('audio, video').forEach(media => {
            if (media !== audioRef.current && !media.paused) media.pause()
          })
        }}
        onPause={event => {
          if (event.currentTarget.paused) setPlaying(false)
        }}
        onEnded={() => skip(1, true)}
        onError={() => {
          setFailed(true)
          setPlaying(false)
        }}
      />
      {children}
    </AudioContext.Provider>
  )
}
