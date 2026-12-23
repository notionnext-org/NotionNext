import { Fragment } from 'react'

/**
 * 轻量多行标题渲染（已移除逐字拆分 DOM 与 will-change，保障首屏立即可读与更低 DOM 开销）
 */
export default function SplitReveal({ text = '', className = '' }) {
  const normalized = String(text || '').replace(/\\n/g, '\n')
  const lines = normalized.split('\n')

  return (
    <span className={className}>
      {lines.map((line, lineIdx) => (
        <Fragment key={`line-${lineIdx}`}>
          {lineIdx > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </span>
  )
}
