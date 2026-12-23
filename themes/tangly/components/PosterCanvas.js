/**
 * 轻量静态暗色渐变背景（已移除 2D Canvas 逐帧重绘与 SVG feTurbulence 噪点层，避免拖慢滚动与劫持 LCP）
 */
export default function PosterCanvas() {
  return (
    <div className='tangly-poster-bg' aria-hidden='true'>
      <div className='tangly-poster-static-glow' />
    </div>
  )
}
