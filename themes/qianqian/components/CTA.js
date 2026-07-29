import { siteConfig } from '@/lib/config'
import Link from 'next/link'
import CONFIG from '../config'

/**
 * CTA，用于创建一个呼吁用户行动的部分（Call To Action，简称 CTA）。
 * 该组件通过以下方式激励用户进行特定操作
 * 用户的公告栏内容将在此显示
 **/
export const CTA = () => {
  const enable = siteConfig('PROXIO_CTA_ENABLE', true, CONFIG)
  if (!enable) {
    return null
  }
  return (
    <section id='contact' className='l-contact'>
      <div className='l-contact-copy'>
        <p>
          {siteConfig('PROXIO_CTA_TITLE', CONFIG.PROXIO_CTA_TITLE, CONFIG)}
        </p>
        <h2>
          {siteConfig('PROXIO_CTA_TITLE_2', CONFIG.PROXIO_CTA_TITLE_2, CONFIG)}
        </h2>
      </div>
      <div className='l-contact-action'>
        <p>
          {siteConfig(
            'PROXIO_CTA_DESCRIPTION',
            CONFIG.PROXIO_CTA_DESCRIPTION,
            CONFIG
          )}
        </p>
        {siteConfig(
          'PROXIO_CTA_BUTTON',
          CONFIG.PROXIO_CTA_BUTTON,
          CONFIG
        ) && (
          <Link
            href={siteConfig(
              'PROXIO_CTA_BUTTON_URL',
              CONFIG.PROXIO_CTA_BUTTON_URL,
              CONFIG
            )}
          >
            {siteConfig(
              'PROXIO_CTA_BUTTON_TEXT',
              CONFIG.PROXIO_CTA_BUTTON_TEXT,
              CONFIG
            )}
            <span aria-hidden='true'>↗</span>
          </Link>
        )}
      </div>
    </section>
  )
}
