import BannerItem from './BannerItem'
import PostItemCardTop from './PostItemCardTop'
import PostItemCardWide from './PostItemCardWide'

/**
 * 杂志风严格等高双栏首屏：中缝 1px 竖线 + 底边对齐
 */
const Hero = ({ topPosts = [], subPosts = [], pillarCounts = {}, totalPosts = 0 }) => {
  const postTop = topPosts[0]

  return (
    <section
      className='py-10 sm:py-12'
      style={{ borderBottom: '1px solid var(--ed-line)' }}>
      <div className='ed-container grid grid-cols-1 items-stretch gap-y-10 lg:grid-cols-12'>
        {/* 左侧 7 列：无重框头条主刊（桌面端带右侧中缝线） */}
        <div
          className='flex flex-col lg:col-span-7 lg:border-r lg:pr-10'
          style={{ borderColor: 'var(--ed-line)' }}>
          {postTop && <PostItemCardTop post={postTop} />}
        </div>

        {/* 右侧 5 列：等高拉伸，确保顶部导语与下方次条底边与左栏齐平 */}
        <div className='flex flex-col justify-between gap-6 lg:col-span-5 lg:pl-10'>
          <BannerItem pillarCounts={pillarCounts} totalPosts={totalPosts} />

          {subPosts.length > 0 && (
            <div className='flex flex-1 flex-col'>
              {subPosts.map((post, index) => (
                <div
                  key={post.id || index}
                  className='flex flex-1 items-center py-6'
                  style={{ borderTop: '1px solid var(--ed-line)' }}>
                  <div className='w-full'>
                    <PostItemCardWide post={post} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default Hero
