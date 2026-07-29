import Comment from '@/components/Comment'
import LazyImage from '@/components/LazyImage'
import { formatDateFmt } from '@/lib/utils/formatDate'
import Link from 'next/link'
import { useState } from 'react'

const BlogPostCard = ({ post, index }) => {
  const [showComment, setShowComment] = useState(false)
  const publishDate = post?.publishDate || post?.publishDay
  const coverImage = post?.pageCover || post?.pageCoverThumbnail
  const href = post?.href || (post?.slug ? `/${post.slug}` : '/')

  return (
    <article className='l-file-card'>
      <div className='l-file-number'>
        FILE {String(index + 1).padStart(3, '0')}
      </div>
      <div className='l-file-main'>
        <div className='l-file-meta'>
          <time>
            {publishDate ? formatDateFmt(publishDate, 'yyyy.MM.dd') : 'UNDATED'}
          </time>
          <span>{post?.category?.[0] || post?.category || 'FIELD NOTE'}</span>
        </div>
        <Link href={href} className='l-file-title'>
          <h3>{post?.title}</h3>
        </Link>
        <p>{post?.summary || '记录仍在整理中。'}</p>
        <div className='l-file-footer'>
          <Link href={href}>
            OPEN RECORD <span>↗</span>
          </Link>
          <button type='button' onClick={() => setShowComment(open => !open)}>
            {showComment ? 'CLOSE NOTES' : 'ADD NOTE'}
          </button>
          <div className='l-file-tags'>
            {post?.tags?.slice(0, 3).map(tag => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>
        </div>
      </div>
      {coverImage && (
        <Link href={href} className='l-file-image'>
          <LazyImage
            src={coverImage}
            className='w-full h-full object-cover'
            alt={post?.title}
          />
          <span>EXHIBIT {String.fromCharCode(65 + (index % 26))}</span>
        </Link>
      )}
      {showComment && (
        <div className='l-file-comments'>
          <Comment frontMatter={post} />
        </div>
      )}
    </article>
  )
}

export default BlogPostCard
