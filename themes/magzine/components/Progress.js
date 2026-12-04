import useScroll from '@/hooks/useScroll'
import { isBrowser } from '@/lib/utils'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * 顶部页面阅读进度条
 * @returns {JSX.Element}
 * @constructor
 */
const Progress = ({ targetRef, showPercent = true }) => {
  const currentRef = targetRef?.current || targetRef
  const [percent, changePercent] = useState(0)
  const percentRef = useRef(percent)

  useEffect(() => {
    percentRef.current = percent
  }, [percent])
  const updateProgress = useCallback(scrollY => {
    const target =
      currentRef || (isBrowser && document.getElementById('article-wrapper'))
    if (target) {
      const clientHeight = target.clientHeight
      const fullHeight = clientHeight - window.innerHeight
      if (!fullHeight || fullHeight <= 0) {
        return
      }
      let per = parseFloat(((scrollY / fullHeight) * 100).toFixed(0))
      if (per > 100) per = 100
      if (per < 0) per = 0
      if (per !== percentRef.current) {
        percentRef.current = per
        changePercent(per)
      }
    }
  }, [currentRef])

  useScroll(updateProgress)

  return (
    <div className='h-4 w-full shadow-2xl bg-hexo-light-gray dark:bg-gray-900'>
      <div
        className='h-4 dark:bg-black bg-hexo-black-gray duration-200'
        style={{ width: `${percent}%` }}>
        {showPercent && (
          <div className='text-right text-white text-xs'>{percent}%</div>
        )}
      </div>
    </div>
  )
}

export default Progress
