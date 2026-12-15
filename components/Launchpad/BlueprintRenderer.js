'use client'

import React from 'react'

function isSafeHref(rawHref) {
  const href = String(rawHref || '').trim()
  return /^https?:\/\//i.test(href) || href.startsWith('/')
}

function renderInlineTokens(text, keyPrefix = 't') {
  const source = String(text || '')
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  const parts = source.split(pattern)
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className='font-semibold text-white'>
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className='rounded bg-white/10 px-1.5 py-0.5 font-mono text-[12px] text-amber-200'>
          {part.slice(1, -1)}
        </code>
      )
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      const [, label, href] = linkMatch
      if (isSafeHref(href)) {
        return (
          <a
            key={key}
            href={href}
            className='font-semibold text-emerald-400 underline underline-offset-2 hover:text-emerald-300'>
            {label}
          </a>
        )
      }
      return label
    }
    return <React.Fragment key={key}>{part}</React.Fragment>
  })
}

function splitPipeRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map(cell => cell.trim())
}

function isTableSeparator(line) {
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim())
}

function renderSectionBody(lines, secKey) {
  const nodes = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()
    if (!trimmed) {
      i += 1
      continue
    }

    if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitPipeRow(trimmed)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitPipeRow(lines[i]))
        i += 1
      }
      nodes.push(
        <div key={`${secKey}-tbl-${i}`} className='overflow-x-auto rounded-xl border border-white/10'>
          <table className='w-full border-collapse text-left text-xs'>
            <thead className='bg-white/5 font-mono text-zinc-300'>
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className='border-b border-white/10 px-3 py-2 font-semibold'>
                    {renderInlineTokens(h, `${secKey}-th-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className='border-b border-white/5 last:border-b-0'>
                  {row.map((cell, ci) => (
                    <td key={ci} className='px-3 py-2 text-zinc-300'>
                      {renderInlineTokens(cell, `${secKey}-td-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
      continue
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''))
        i += 1
      }
      nodes.push(
        <ul key={`${secKey}-ul-${i}`} className='space-y-1.5 text-sm leading-relaxed text-zinc-300'>
          {items.map((item, li) => (
            <li key={li} className='flex items-start gap-2'>
              <span className='mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400' />
              <span>{renderInlineTokens(item, `${secKey}-li-${li}`)}</span>
            </li>
          ))}
        </ul>
      )
      continue
    }

    nodes.push(
      <p key={`${secKey}-p-${i}`} className='text-sm leading-relaxed text-zinc-300'>
        {renderInlineTokens(trimmed, `${secKey}-p-${i}`)}
      </p>
    )
    i += 1
  }
  return nodes
}

export default function BlueprintRenderer({ markdown = '' }) {
  const raw = String(markdown || '').trim()
  if (!raw) return null

  const rawLines = raw.split(/\r?\n/)
  const sections = []
  let current = { heading: '', lines: [] }

  for (const line of rawLines) {
    const hMatch = line.match(/^#{2,4}\s+(.+)$/)
    if (hMatch) {
      if (current.heading || current.lines.some(l => l.trim())) {
        sections.push(current)
      }
      current = { heading: hMatch[1].trim(), lines: [] }
    } else {
      current.lines.push(line)
    }
  }
  if (current.heading || current.lines.some(l => l.trim())) {
    sections.push(current)
  }

  return (
    <div className='space-y-4'>
      {sections.map((sec, idx) => (
        <div
          key={idx}
          className='space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-4'>
          {sec.heading && (
            <h3 className='text-sm font-bold text-amber-300'>
              {renderInlineTokens(sec.heading, `sec-h-${idx}`)}
            </h3>
          )}
          {renderSectionBody(sec.lines, `sec-${idx}`)}
        </div>
      ))}
    </div>
  )
}
