import SmartLink from '@/components/SmartLink'

/**
 * 分类标签：默认采用极简杂志眉标（小橙点 + 纯文字），在索引/侧栏可选用胶囊形态
 */
export default function CategoryItem({
  selected,
  category,
  categoryCount,
  variant = 'eyebrow'
}) {
  if (!category) return null

  if (variant === 'pill') {
    return (
      <SmartLink
        href={`/category/${encodeURIComponent(category)}`}
        className={`ed-tag-chip inline-flex items-center gap-1.5 ${
          selected ? 'is-active font-semibold' : ''
        }`}>
        <span className='h-1.5 w-1.5 rounded-full bg-[var(--ed-accent)]' />
        <span>
          {category}
          {categoryCount ? ` (${categoryCount})` : ''}
        </span>
      </SmartLink>
    )
  }

  return (
    <SmartLink
      href={`/category/${encodeURIComponent(category)}`}
      className='ed-mono inline-flex items-center gap-1.5 text-xs font-medium tracking-wide transition-colors hover:text-[var(--ed-accent)]'
      style={{ color: selected ? 'var(--ed-accent)' : 'var(--ed-muted)' }}>
      <span
        className='h-1.5 w-1.5 shrink-0 rounded-full'
        style={{ backgroundColor: 'var(--ed-accent)' }}
        aria-hidden='true'
      />
      <span>
        {category}
        {categoryCount ? ` (${categoryCount})` : ''}
      </span>
    </SmartLink>
  )
}
