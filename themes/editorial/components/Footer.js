import AnalyticsBusuanzi from '@/components/AnalyticsBusuanzi'
import { BeiAnGongAn } from '@/components/BeiAnGongAn'
import BeiAnSite from '@/components/BeiAnSite'
import CopyRightDate from '@/components/CopyRightDate'
import { Moon, Sun } from '@/components/HeroIcons'
import LazyImage from '@/components/LazyImage'
import PoweredBy from '@/components/PoweredBy'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { useEffect, useState } from 'react'
import { edConfig } from '../lib/configHelper'
import SocialButton from './SocialButton'

/**
 * 统一材质刊物页脚（原生跟随 NotionNext 浅/深模式切换）
 */
const Footer = ({ title }) => {
  const { siteInfo, isDarkMode, toggleDarkMode } = useGlobal()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const footerLinksRaw = edConfig('EDITORIAL_FOOTER_LINKS', [])
  const footerLinks = Array.isArray(footerLinksRaw) ? footerLinksRaw : []
  const mainSiteUrl = edConfig('EDITORIAL_MAIN_SITE_URL')
  const mainSiteLabel = edConfig('EDITORIAL_MAIN_SITE_LABEL', 'Tangly 主站')
  const isDark = mounted ? isDarkMode : false

  return (
    <footer
      id='footer-bottom'
      className='ed-footer relative z-10 w-full'
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className='ed-container py-14 sm:py-16'>
        <div className='flex flex-col justify-between gap-12 lg:flex-row'>
          <div className='max-w-sm space-y-4'>
            <div className='flex items-center gap-3'>
              {siteInfo?.icon && (
                <LazyImage
                  src={siteInfo.icon}
                  className='h-10 w-10 rounded-full object-cover'
                  style={{ border: '1px solid var(--ed-line)' }}
                  width={40}
                  height={40}
                  alt={siteConfig('AUTHOR') || title}
                />
              )}
              <div>
                <div
                  className='ed-serif text-lg font-bold'
                  style={{ color: 'var(--ed-text)' }}>
                  {title}
                </div>
                <div className='ed-mono ed-muted text-xs'>
                  by{' '}
                  <a
                    href={siteConfig('LINK')}
                    className='underline underline-offset-4'>
                    {siteConfig('AUTHOR')}
                  </a>
                </div>
              </div>
            </div>

            {siteInfo?.description && (
              <p className='ed-muted text-sm leading-6'>{siteInfo.description}</p>
            )}

            {mainSiteUrl && (
              <div>
                <SmartLink
                  href={mainSiteUrl}
                  target='_blank'
                  rel='noreferrer'
                  className='ed-pill-link inline-flex items-center gap-2'>
                  <span className='ed-pill-dot' aria-hidden='true' />
                  <span>{mainSiteLabel} ↗</span>
                </SmartLink>
              </div>
            )}
          </div>

          <div className='grid grid-cols-2 gap-8 sm:grid-cols-4 lg:gap-12'>
            {footerLinks.map((group, index) => (
              <div key={index} className='space-y-3'>
                <div
                  className='ed-mono text-xs font-semibold tracking-wider uppercase'
                  style={{ color: 'var(--ed-text)' }}>
                  {group.name}
                </div>
                <ul className='flex flex-col gap-2.5 text-sm'>
                  {(Array.isArray(group?.menus) ? group.menus : []).map((menu, mIdx) => (
                    <li key={mIdx}>
                      <SmartLink href={menu.href || '#'}>{menu.title}</SmartLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div
          className='ed-muted mt-12 flex flex-col items-start justify-between gap-4 pt-6 text-xs md:flex-row md:items-center'
          style={{ borderTop: '1px solid var(--ed-line)' }}>
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
            <CopyRightDate />
            <PoweredBy />
            <AnalyticsBusuanzi />
          </div>

          <div className='flex flex-wrap items-center gap-3'>
            <SocialButton />
            <button
              type='button'
              onClick={toggleDarkMode}
              aria-label={isDark ? '切换浅色模式' : '切换深色模式'}
              className='ed-icon-btn inline-flex items-center justify-center'>
              <span className='h-4 w-4'>{isDark ? <Sun /> : <Moon />}</span>
            </button>
          </div>
        </div>

        <div className='ed-subtle mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs'>
          <BeiAnSite />
          <BeiAnGongAn />
        </div>
      </div>
    </footer>
  )
}

export default Footer
