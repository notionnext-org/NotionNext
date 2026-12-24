/**
 * 电影字幕遮罩升起标题（零逐字拆分 DOM）
 * 每行包在 overflow:hidden 窗口中，从底线后丝滑滑升而出
 */
export default function SplitReveal({
  text = '',
  className = '',
  lineClassName = ''
}) {
  const normalized = String(text || '').replace(/\\n/g, '\n')
  const lines = normalized.split('\n').filter(Boolean)

  return (
    <span className={className}>
      {lines.map((line, idx) => (
        <span key={`line-${idx}`} className='tangly-reveal-mask'>
          <span
            className={`tangly-reveal-line ${lineClassName}`}
            style={{ '--line-idx': idx }}
          >
            {line}
          </span>
        </span>
      ))}
    </span>
  )
}
