import { BeiAnGongAn } from '@/components/BeiAnGongAn'
import BeiAnSite from '@/components/BeiAnSite'
import { siteConfig } from '@/lib/config'
import Link from 'next/link'
import CONFIG from '../config'
import SocialButton from './SocialButton'

export const Footer = () => {
  const links = siteConfig('PROXIO_FOOTER_LINKS', [], CONFIG)
  return (
    <footer id='footer-bottom' className='l-footer'>
      <div className='l-footer-mark'>L</div>
      <div className='l-footer-copy'>
        <span>IDEAS IN MOTION</span>
        <h2>想法继续发生，事情继续向前。</h2>
        <p>
          {siteConfig(
            'PROXIO_FOOTER_SLOGAN',
            CONFIG.PROXIO_FOOTER_SLOGAN,
            CONFIG
          )}
        </p>
        <a href={`mailto:${siteConfig('CONTACT_EMAIL')}`}>
          {siteConfig('CONTACT_EMAIL')}
        </a>
      </div>
      <div className='l-footer-links'>
        {links?.map(group => (
          <div key={group.name}>
            <b>{group.name}</b>
            {group.menus?.map(menu => (
              <Link key={menu.href} href={menu.href}>
                {menu.title}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className='l-footer-bottom'>
        <span>
          © {new Date().getFullYear()} QIANZHU / ALL OBSERVATIONS RESERVED
        </span>
        <SocialButton />
        <div>
          <BeiAnSite />
          <BeiAnGongAn />
        </div>
      </div>
    </footer>
  )
}
