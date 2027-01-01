import { siteConfig } from '@/lib/config'
import { getTwikooCommentPath } from '@/lib/utils/comments'
import { useRouter } from 'next/router'

/**
 * 在文章列表中展示评论数
 * @returns {JSX.Element}
 * @constructor
 */

const TwikooCommentCount = ({ post, className }) => {
  const router = useRouter()
  if (!JSON.parse(siteConfig('COMMENT_TWIKOO_COUNT_ENABLE'))) {
    return null
  }
  const path = getTwikooCommentPath(post, router)
  if (!path) return null

  return (
    <a
      href={`${path}?target=comment`}
      className={`mx-1 hidden comment-count-wrapper-${post.id} ${className || ''}`}
    >
      <i className='far fa-comment mr-1' />
      <span className={`comment-count-text-${post.id}`} />
    </a>
  )
}

export default TwikooCommentCount
