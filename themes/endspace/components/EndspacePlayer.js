import { useContext, useEffect, useId, useRef, useState } from 'react'
import {
  IconArrowsShuffle,
  IconVinyl,
  IconPlaylist,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerTrackNext,
  IconPlayerTrackPrev,
  IconRepeat,
  IconRepeatOnce,
  IconTriangleFilled,
  IconTriangleInvertedFilled,
  IconWaveSine
} from '@tabler/icons-react'
import { AudioContext } from './EndspaceAudio'

const modes = {
  list: { label: '列表循环', icon: IconRepeat, next: 'random' },
  random: { label: '随机播放', icon: IconArrowsShuffle, next: 'one' },
  one: { label: '单曲循环', icon: IconRepeatOnce, next: 'list' }
}

function formatTime(value) {
  const seconds = Math.floor(value)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

// Measure only visible labels. The sidebar, artwork and web fonts can all resize.
function useScrollingLabels(root, content) {
  useEffect(() => {
    if (!root.current || !window.IntersectionObserver || !window.ResizeObserver)
      return

    const stop = label => {
      label.removeAttribute('data-scroll')
      label.style.removeProperty('--scroll-time')
    }
    const resize = new ResizeObserver(entries => {
      for (const { target } of entries) {
        const label = target.closest('.endspace-label')
        const width = label.firstElementChild.offsetWidth
        if (width > label.clientWidth && label.clientWidth > 0) {
          label.setAttribute('data-scroll', '')
          label.style.setProperty(
            '--scroll-time',
            Math.max(6, (width + 28) / 24) + 's'
          )
        } else {
          stop(label)
        }
      }
    })
    const visible = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          resize.observe(target)
          resize.observe(target.firstElementChild)
        } else {
          resize.unobserve(target)
          resize.unobserve(target.firstElementChild)
          stop(target)
        }
      }
    })
    const labels = root.current.querySelectorAll('.endspace-label')
    labels.forEach(label => visible.observe(label))
    return () => {
      visible.disconnect()
      resize.disconnect()
      labels.forEach(stop)
    }
  }, [root, content])
}

function TrackLabel({ children, className }) {
  return (
    <span className={`endspace-label ${className}`} title={children}>
      <span>
        {children}
        <span aria-hidden='true'>{children}</span>
      </span>
    </span>
  )
}

function Cover({ src, spinning }) {
  const [broken, setBroken] = useState(false)
  return (
    <span
      className={`endspace-cover ${spinning ? 'motion-safe:animate-spin' : ''}`}
    >
      {src && !broken ? (
        <img
          src={src}
          alt=''
          referrerPolicy='no-referrer'
          onError={() => setBroken(true)}
          className='h-full w-full object-cover'
        />
      ) : (
        <IconVinyl size={22} stroke={1.8} />
      )}
    </span>
  )
}

// Keep frequent time updates local so the queue and navigation stay still.
function Timeline({ audioRef, compact = false }) {
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  useEffect(() => {
    const audio = audioRef.current
    const sync = () => {
      setTime(audio.currentTime || 0)
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    }
    const events = ['timeupdate', 'durationchange', 'emptied', 'loadstart']
    events.forEach(name => audio.addEventListener(name, sync))
    sync()
    return () => events.forEach(name => audio.removeEventListener(name, sync))
  }, [audioRef])

  const position =
    formatTime(time) + ' / ' + (duration ? formatTime(duration) : '--:--')
  return (
    <div
      className={
        compact
          ? 'endspace-compact-timeline'
          : 'flex items-center gap-2 px-1 font-mono text-[11px] tabular-nums text-[var(--endspace-text-secondary)]'
      }
    >
      {!compact && <span>{formatTime(time)}</span>}
      <input
        aria-label='播放进度'
        aria-valuetext={position}
        type='range'
        className='endspace-seek min-w-0 flex-1'
        min={0}
        max={duration}
        step={1}
        value={time}
        disabled={!duration}
        style={{ '--played': (duration ? (time / duration) * 100 : 0) + '%' }}
        onChange={event => {
          const next = event.target.valueAsNumber
          audioRef.current.currentTime = next
          setTime(next)
        }}
      />
      {compact ? (
        <span aria-hidden='true'>{position}</span>
      ) : (
        <span>{duration ? formatTime(duration) : '--:--'}</span>
      )}
    </div>
  )
}

function Playlist({ id, onSelect, embedded, modeButton }) {
  const { tracks, index, playing } = useContext(AudioContext)
  const current = useRef(null)
  const list = useRef(null)
  useScrollingLabels(list, tracks)
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest' })
  }, [index])

  return (
    <div
      id={id}
      className={`endspace-queue ${embedded ? 'absolute bottom-full inset-x-0 mb-4' : 'mt-2'}`}
    >
      <div className='flex items-center justify-between border-b border-[var(--endspace-border-base)] px-3 py-2.5 text-[12px] font-semibold'>
        播放列表
        <span className='ml-auto font-mono text-[11px] font-normal tabular-nums text-[var(--endspace-text-secondary)]'>
          {index + 1} / {tracks.length}
        </span>
        {embedded && modeButton}
      </div>
      <div
        ref={list}
        className='endspace-queue-list max-h-[min(32vh,16rem)] overflow-y-auto overscroll-contain p-1'
      >
        {tracks.map((track, i) => (
          <button
            type='button'
            key={i}
            ref={index === i ? current : null}
            aria-current={index === i ? 'true' : undefined}
            title={[track.name, track.artist].filter(Boolean).join(' · ')}
            onClick={() => onSelect(i)}
            className='flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left'
          >
            <span className='flex w-5 shrink-0 justify-center font-mono text-[11px] opacity-80'>
              {index === i && playing ? (
                <IconWaveSine size={18} stroke={1.8} />
              ) : (
                String(i + 1).padStart(2, '0')
              )}
            </span>
            <span className='min-w-0 flex-1'>
              <TrackLabel className='text-[13px] font-semibold'>
                {track.name || '未命名曲目'}
              </TrackLabel>
              <TrackLabel className='text-[11px] opacity-75'>
                {track.artist}
              </TrackLabel>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function EndspacePlayer({ isExpanded, embedded = false }) {
  const {
    tracks,
    index,
    playing,
    failed,
    mode,
    setMode,
    select,
    skip,
    toggle,
    audioRef
  } = useContext(AudioContext)
  const [open, setOpen] = useState(false)
  const queueId = useId()
  const queueButton = useRef(null)
  const root = useRef(null)
  const info = useRef(null)
  const track = tracks[index]
  const { label, icon: ModeIcon, next } = modes[mode]
  useScrollingLabels(info, isExpanded && track)

  useEffect(() => {
    if (!isExpanded) setOpen(false)
  }, [isExpanded])

  useEffect(() => {
    if (!open) return
    const dismiss = event => {
      if (!root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  if (!track) return null
  const playLabel = failed ? '重试播放' : playing ? '暂停' : '播放'
  const name = track.name || '未命名曲目'
  const cover = (
    <Cover key={track.cover} src={track.cover} spinning={embedded && playing} />
  )

  const queueProps = {
    ref: queueButton,
    type: 'button',
    title: '播放列表',
    'aria-label': '播放列表',
    'aria-expanded': open,
    'aria-controls': open ? queueId : undefined,
    onClick: () => setOpen(value => !value)
  }
  const modeButton = (
    <button
      type='button'
      className='endspace-mode'
      onClick={() => setMode(next)}
      title={label + ' · 切换到' + modes[next].label}
      aria-label={label + '，切换到' + modes[next].label}
    >
      <ModeIcon size={18} stroke={1.8} />
    </button>
  )
  const metadata = (
    <span ref={info} className='block min-w-0 flex-1' aria-live='polite'>
      <TrackLabel className='text-sm font-semibold'>{name}</TrackLabel>
      <TrackLabel className='mt-0.5 text-[max(11px,0.75rem)] text-[var(--endspace-text-secondary)]'>
        {failed ? '加载失败，可重试或切歌' : track.artist || '未知歌手'}
      </TrackLabel>
    </span>
  )
  const previous = (
    <button
      type='button'
      onClick={() => skip(-1)}
      title='上一首'
      aria-label='上一首'
    >
      {embedded ? (
        <IconTriangleFilled size={12} />
      ) : (
        <IconPlayerTrackPrev size={19} stroke={1.8} />
      )}
    </button>
  )
  const following = (
    <button
      type='button'
      onClick={() => skip(1)}
      title='下一首'
      aria-label='下一首'
    >
      {embedded ? (
        <IconTriangleInvertedFilled size={12} />
      ) : (
        <IconPlayerTrackNext size={19} stroke={1.8} />
      )}
    </button>
  )
  const playIcon = playing ? (
    <IconPlayerPauseFilled size={18} />
  ) : (
    <IconPlayerPlayFilled className='ml-0.5' size={18} />
  )

  return (
    <section
      ref={root}
      aria-label='音乐播放器'
      className={`endspace-player-full relative ${embedded ? 'endspace-compact' : 'rounded-2xl border border-[var(--endspace-border-base)] bg-[var(--endspace-bg-primary)] p-3'}`}
      onKeyDown={event => {
        if (open && event.key === 'Escape') {
          setOpen(false)
          queueButton.current?.focus()
        }
      }}
    >
      {embedded ? (
        <>
          <button
            type='button'
            onClick={toggle}
            className='endspace-player-mini group'
            title={playLabel + ' · ' + name}
            aria-label={playLabel + ' · ' + name}
          >
            {cover}
            <span
              className={`absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white transition-opacity ${playing ? 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100' : ''}`}
            >
              {playIcon}
            </span>
          </button>
          {isExpanded && (
            <div className='endspace-compact-details'>
              <div className='min-w-0 flex-1'>
                <button {...queueProps} className='endspace-track-button'>
                  {metadata}
                  <IconPlaylist size={16} stroke={1.8} />
                </button>
                <Timeline audioRef={audioRef} compact />
              </div>
              <div className='endspace-skip'>
                {previous}
                {following}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className='flex items-center gap-2.5 px-1 pt-1'>
            {cover}
            {metadata}
          </div>
          <Timeline audioRef={audioRef} />
          <div className='endspace-transport'>
            {modeButton}
            {previous}
            <button
              type='button'
              onClick={toggle}
              title={playLabel}
              aria-label={playLabel}
              className='endspace-play'
            >
              {playIcon}
            </button>
            {following}
            <button {...queueProps}>
              <IconPlaylist size={19} stroke={1.8} />
            </button>
          </div>
        </>
      )}
      {open && isExpanded && (
        <Playlist
          modeButton={modeButton}
          id={queueId}
          embedded={embedded}
          onSelect={i => {
            select(i)
            setOpen(false)
            queueButton.current?.focus()
          }}
        />
      )}
    </section>
  )
}

export default EndspacePlayer
