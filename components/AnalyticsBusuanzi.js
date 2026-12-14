/**
 * 不蒜子统计 访客和阅读量
 * @returns
 */
export default function AnalyticsBusuanzi() {
  return (
    <div className='inline-flex flex-wrap items-center gap-x-3 gap-y-1'>
      <span className='hidden busuanzi_container_site_pv items-center gap-1 whitespace-nowrap'>
        <i className='fas fa-eye mr-1' aria-hidden='true' />
        <span>浏览量</span>
        <span className='busuanzi_value_site_pv font-medium tabular-nums'>0</span>
      </span>
      <span className='hidden busuanzi_container_site_uv items-center gap-1 whitespace-nowrap'>
        <i className='fas fa-users mr-1' aria-hidden='true' />
        <span>访客数</span>
        <span className='busuanzi_value_site_uv font-medium tabular-nums'>0</span>
      </span>
    </div>
  )
}
