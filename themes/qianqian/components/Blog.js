import { siteConfig } from '@/lib/config'
import CONFIG from '../config'
import BlogPostCard from './BlogPostCard'

export const Blog = ({ posts, siteInfo }) => {
  if (!siteConfig('PROXIO_BLOG_ENABLE', true, CONFIG)) return null

  return (
    <section id='latest' className='l-section l-writing'>
      <div className='l-section-head'>
        <h2>
          {siteConfig('PROXIO_BLOG_TEXT_1', CONFIG.PROXIO_BLOG_TEXT_1, CONFIG)}
        </h2>
        <p>这里会记录 AI 产品、Agent、开源项目、工作流、社区实践和互联网观察。我希望留下的不只是结论，还有结论形成之前的背景、需求、选择和过程。</p>
      </div>

      <div className='l-writing-list'>
        {posts?.map((post, index) => (
          <BlogPostCard
            key={post?.id || post?.slug || index}
            post={post}
            index={index}
            siteInfo={siteInfo}
          />
        ))}
      </div>
    </section>
  )
}
