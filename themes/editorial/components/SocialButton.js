import QrCode from '@/components/QrCode'
import { siteConfig } from '@/lib/config'
import { handleEmailClick } from '@/lib/plugins/mailEncrypt'
import { useRef, useState } from 'react'

/**
 * 社交联系方式按钮组（适配暗黑与浅色双模）
 */
const SocialButton = () => {
  const CONTACT_GITHUB = siteConfig('CONTACT_GITHUB')
  const CONTACT_ORCID = siteConfig('CONTACT_ORCID')
  const CONTACT_CSDN = siteConfig('CONTACT_CSDN')
  const CONTACT_JUEJIN = siteConfig('CONTACT_JUEJIN')
  const CONTACT_TWITTER = siteConfig('CONTACT_TWITTER')
  const CONTACT_TELEGRAM = siteConfig('CONTACT_TELEGRAM')
  const CONTACT_LINKEDIN = siteConfig('CONTACT_LINKEDIN')
  const CONTACT_WEIBO = siteConfig('CONTACT_WEIBO')
  const CONTACT_INSTAGRAM = siteConfig('CONTACT_INSTAGRAM')
  const CONTACT_EMAIL = siteConfig('CONTACT_EMAIL')
  const ENABLE_RSS = siteConfig('ENABLE_RSS')
  const CONTACT_BILIBILI = siteConfig('CONTACT_BILIBILI')
  const CONTACT_YOUTUBE = siteConfig('CONTACT_YOUTUBE')
  const CONTACT_XIAOHONGSHU = siteConfig('CONTACT_XIAOHONGSHU')
  const CONTACT_ZHISHIXINGQIU = siteConfig('CONTACT_ZHISHIXINGQIU')
  const CONTACT_WEHCHAT_PUBLIC = siteConfig('CONTACT_WEHCHAT_PUBLIC')

  const [qrCodeShow, setQrCodeShow] = useState(false)
  const emailIcon = useRef(null)
  const iconCls = 'ed-icon-btn inline-flex items-center justify-center text-sm'

  return (
    <div className='flex flex-wrap items-center gap-2'>
      {CONTACT_GITHUB && (
        <a target='_blank' rel='noreferrer' title='GitHub' href={CONTACT_GITHUB} className={iconCls}>
          <i className='fab fa-github' />
        </a>
      )}
      {CONTACT_ORCID && (
        <a target='_blank' rel='noreferrer' title='ORCID' href={CONTACT_ORCID} className={iconCls}>
          <i className='fab fa-orcid' />
        </a>
      )}
      {CONTACT_CSDN && (
        <a target='_blank' rel='noreferrer' title='CSDN' href={CONTACT_CSDN} className={iconCls}>
          <i className='fab fa-csdn' />
        </a>
      )}
      {CONTACT_JUEJIN && (
        <a target='_blank' rel='noreferrer' title='稀土掘金' href={CONTACT_JUEJIN} className={iconCls}>
          <i className='fab fa-juejin' />
        </a>
      )}
      {CONTACT_TWITTER && (
        <a target='_blank' rel='noreferrer' title='Twitter' href={CONTACT_TWITTER} className={iconCls}>
          <i className='fab fa-twitter' />
        </a>
      )}
      {CONTACT_TELEGRAM && (
        <a target='_blank' rel='noreferrer' title='Telegram' href={CONTACT_TELEGRAM} className={iconCls}>
          <i className='fab fa-telegram' />
        </a>
      )}
      {CONTACT_LINKEDIN && (
        <a target='_blank' rel='noreferrer' title='LinkedIn' href={CONTACT_LINKEDIN} className={iconCls}>
          <i className='fab fa-linkedin' />
        </a>
      )}
      {CONTACT_WEIBO && (
        <a target='_blank' rel='noreferrer' title='微博' href={CONTACT_WEIBO} className={iconCls}>
          <i className='fab fa-weibo' />
        </a>
      )}
      {CONTACT_INSTAGRAM && (
        <a target='_blank' rel='noreferrer' title='Instagram' href={CONTACT_INSTAGRAM} className={iconCls}>
          <i className='fab fa-instagram' />
        </a>
      )}
      {CONTACT_EMAIL && (
        <a
          onClick={e => handleEmailClick(e, emailIcon, CONTACT_EMAIL)}
          title='Email'
          className={`${iconCls} cursor-pointer`}
          ref={emailIcon}>
          <i className='fas fa-envelope' />
        </a>
      )}
      {ENABLE_RSS && (
        <a target='_blank' rel='noreferrer' title='RSS' href='/rss/feed.xml' className={iconCls}>
          <i className='fas fa-rss' />
        </a>
      )}
      {CONTACT_BILIBILI && (
        <a target='_blank' rel='noreferrer' title='Bilibili' href={CONTACT_BILIBILI} className={iconCls}>
          <i className='fab fa-bilibili' />
        </a>
      )}
      {CONTACT_YOUTUBE && (
        <a target='_blank' rel='noreferrer' title='YouTube' href={CONTACT_YOUTUBE} className={iconCls}>
          <i className='fab fa-youtube' />
        </a>
      )}
      {CONTACT_XIAOHONGSHU && (
        <a target='_blank' rel='noreferrer' title='小红书' href={CONTACT_XIAOHONGSHU} className={iconCls}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className='h-4 w-4' src='/svg/xiaohongshu.svg' alt='小红书' />
        </a>
      )}
      {CONTACT_ZHISHIXINGQIU && (
        <a target='_blank' rel='noreferrer' title='知识星球' href={CONTACT_ZHISHIXINGQIU} className={iconCls}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className='h-4 w-4' src='/svg/zhishixingqiu-white.svg' alt='知识星球' />
        </a>
      )}
      {CONTACT_WEHCHAT_PUBLIC && (
        <div
          className='relative'
          onMouseEnter={() => setQrCodeShow(true)}
          onMouseLeave={() => setQrCodeShow(false)}>
          <button type='button' aria-label='微信公众号' className={iconCls}>
            <i className='fab fa-weixin' />
          </button>
          {qrCodeShow && (
            <div
              className='absolute bottom-11 right-0 z-40 rounded-xl p-2 shadow-2xl'
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--ed-line)'
              }}>
              <div className='h-28 w-28'>
                <QrCode value={CONTACT_WEHCHAT_PUBLIC} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default SocialButton
