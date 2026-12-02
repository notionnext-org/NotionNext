import { Fragment } from 'react'

/**
 * 将文本按字拆分为可逐字揭示的 span 片段，保留换行与无障碍完整文本
 */
export default function SplitReveal({ text = '', className = '' }) {
  const normalized = String(text || '').replace(/\\n/g, '\n')
  const lines = normalized.split('\n')

  return (
    <span
      className={className}
      aria-label={normalized.replace(/\n+/g, ' ')}
    >
      {lines.map((line, lineIdx) => (
        <Fragment key={`line-${lineIdx}`}>
          {lineIdx > 0 && <br />}
          {Array.from(line).map((ch, charIdx) => (
            <span
              key={`c-${lineIdx}-${charIdx}`}
              className='tangly-char-mask'
              aria-hidden='true'
            >
              <span className='tangly-char'>
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            </span>
          ))}
        </Fragment>
      ))}
    </span>
  )
}
