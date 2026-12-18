import BannerItem from './BannerItem'
import PostItemCardTop from './PostItemCardTop'
import PostItemCardWide from './PostItemCardWide'

/**
 * 首页主宣传（7/12 左栏主打 + 5/12 右栏档案矩阵与最新 2 篇长文）
 */
const Hero = ({ topPosts = [], subPosts = [], pillarCounts = {}, totalPosts = 0 }) => {
  const postTop = topPosts[0]

  return (
    <div className='w-full mx-auto max-w-screen-3xl px-2 lg:px-5'>
      <div className='grid grid-cols-1 xl:grid-cols-12 gap-8 items-start'>
        {/* 左侧主文章（7/12） */}
        <div className='xl:col-span-7'>
          {postTop && <PostItemCardTop post={postTop} />}
        </div>

        {/* 右侧（5/12） */}
        <div className='xl:col-span-5 flex flex-col gap-5'>
          <BannerItem pillarCounts={pillarCounts} totalPosts={totalPosts} />

          <div className='flex flex-col gap-y-2 px-1'>
            {subPosts.map((post, index) => (
              <PostItemCardWide key={post.id || index} post={post} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
export default Hero
