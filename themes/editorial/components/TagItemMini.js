import SmartLink from '@/components/SmartLink'

const TagItemMini = ({ tag, selected = false }) => {
  if (!tag?.name) return null
  return (
    <SmartLink
      href={selected ? '/tag' : `/tag/${encodeURIComponent(tag.name)}`}
      className={`ed-tag-chip inline-flex items-center ${selected ? 'is-active' : ''}`}>
      <span>
        #{tag.name}
        {tag.count ? ` (${tag.count})` : ''}
      </span>
    </SmartLink>
  )
}

export default TagItemMini
