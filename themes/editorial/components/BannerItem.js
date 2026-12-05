import SmartLink from '@/components/SmartLink'
import { edConfig } from '../lib/configHelper'

/**
 * 首屏右上角编辑导语卡（与整站完全同材质，告别浅底黑砖拼接感）
 */
export default function BannerItem() {
  const banner = edConfig('EDITORIAL_HOME_BANNER_ENABLE', true)
  const kicker = edConfig('EDITORIAL_HOME_BANNER_KICKER', 'TANGLY · PUBLIC NOTES')
  const button = edConfig('EDITORIAL_HOME_BUTTON', true)
  const text = edConfig('EDITORIAL_HOME_BUTTON_TEXT', '了解更多')
  const url = edConfig('EDITORIAL_HOME_BUTTON_URL', '/about')
  const title = edConfig('EDITORIAL_HOME_TITLE')
  const description = edConfig('EDITORIAL_HOME_DESCRIPTION')

  if (!banner) {
    return null
  }

  return (
    <div className='ed-hero-panel p-6 sm:p-7'>
      <div className='relative z-10 flex flex-col gap-3.5'>
        <div className='ed-kicker inline-flex items-center gap-2'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>{kicker}</span>
        </div>

        <h2
          className='ed-serif text-xl font-bold leading-snug sm:text-2xl'
          style={{ color: 'var(--ed-text)' }}>
          {title}
        </h2>

        {description && (
          <p className='ed-muted text-sm leading-6'>{description}</p>
        )}

        {button && (
          <div className='pt-1'>
            <SmartLink
              href={url || '/about'}
              className='ed-btn-primary inline-flex items-center justify-center gap-2'>
              <span>{text}</span>
              <span aria-hidden='true'>→</span>
            </SmartLink>
          </div>
        )}
      </div>
    </div>
  )
}
