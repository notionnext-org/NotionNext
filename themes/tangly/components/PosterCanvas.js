/**
 * 电影感光学氛围背景（纯 GPU 合成层驱动）
 * - 零 <canvas> 逐帧绘制、零 SVG feTurbulence 噪点、零 mix-blend-mode
 * - 仅 2 个光场层做缓慢 transform 呼吸 + 随滚动 animation-timeline: view() 视差推进
 */
export default function PosterCanvas() {
  return (
    <div className='tangly-poster-bg' aria-hidden='true'>
      <div className='tangly-orb tangly-orb-warm' />
      <div className='tangly-orb tangly-orb-cool' />
      <div className='tangly-poster-vignette' />
    </div>
  )
}
