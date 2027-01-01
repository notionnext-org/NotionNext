import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { loadExternalResource } from '@/lib/utils'
import { getTwikooCommentPath } from '@/lib/utils/comments'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

const TwikooCommentCounter = ({ posts }) => {
  const { theme } = useGlobal()
  const { locale, defaultLocale } = useRouter()
  const twikooCDNURL = siteConfig('COMMENT_TWIKOO_CDN_URL')
  const twikooENVID = siteConfig('COMMENT_TWIKOO_ENV_ID')

  useEffect(() => {
    if (!posts?.length) return

    const entries = posts
      .map(post => ({
        id: post?.id,
        url: getTwikooCommentPath(post, { locale, defaultLocale })
      }))
      .filter(entry => entry.url)
    if (!entries.length) return

    // 切换列表或主题后，忽略旧请求的结果。
    let cancelled = false
    const fetchTwikooData = async () => {
      try {
        await loadExternalResource(twikooCDNURL, 'js')
        if (cancelled) return
        const result = await window.twikoo.getCommentsCount({
          envId: twikooENVID,
          urls: entries.map(entry => entry.url),
          includeReply: true
        })
        if (cancelled) return

        const counts = new Map(result.map(({ url, count }) => [url, count]))
        entries.forEach(({ id, url }) => {
          if (!counts.has(url)) return
          document.querySelectorAll(`.comment-count-text-${id}`).forEach(el => {
            el.textContent = counts.get(url)
          })
          document
            .querySelectorAll(`.comment-count-wrapper-${id}`)
            .forEach(el => {
              el.classList.remove('hidden')
            })
        })
      } catch (error) {
        console.error('twikoo 加载失败', error)
      }
    }

    fetchTwikooData()
    return () => {
      cancelled = true
    }
  }, [posts, theme, locale, defaultLocale, twikooCDNURL, twikooENVID])

  return null
}

export default TwikooCommentCounter
