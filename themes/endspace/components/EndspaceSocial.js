import { useRef } from 'react'
import { siteConfig } from '@/lib/config'
import { handleEmailClick } from '@/lib/plugins/mailEncrypt'
import {
  IconBook2,
  IconBrandBilibili,
  IconBrandGithub,
  IconBrandInstagram,
  IconBrandJuejin,
  IconBrandLinkedin,
  IconBrandTelegram,
  IconBrandWechat,
  IconBrandWeibo,
  IconBrandX,
  IconBrandYoutube,
  IconCode,
  IconMail,
  IconSchool,
  IconWorld
} from '@tabler/icons-react'

const contacts = [
  ['CONTACT_GITHUB', 'GitHub', IconBrandGithub],
  ['CONTACT_ORCID', 'ORCID', IconSchool],
  ['CONTACT_CSDN', 'CSDN', IconCode],
  ['CONTACT_JUEJIN', '稀土掘金', IconBrandJuejin],
  ['CONTACT_TWITTER', 'X', IconBrandX],
  ['CONTACT_WEIBO', '微博', IconBrandWeibo],
  ['CONTACT_BILIBILI', '哔哩哔哩', IconBrandBilibili],
  ['CONTACT_TELEGRAM', 'Telegram', IconBrandTelegram],
  ['CONTACT_INSTAGRAM', 'Instagram', IconBrandInstagram],
  ['CONTACT_YOUTUBE', 'YouTube', IconBrandYoutube],
  ['CONTACT_XIAOHONGSHU', '小红书', IconBook2],
  ['CONTACT_LINKEDIN', 'LinkedIn', IconBrandLinkedin],
  ['CONTACT_ZHISHIXINGQIU', '知识星球', IconWorld],
  ['CONTACT_WEHCHAT_PUBLIC', '微信公众号', IconBrandWechat]
]

export default function EndspaceSocial() {
  const email = siteConfig('CONTACT_EMAIL')
  const emailIcon = useRef(null)

  return (
    <div className='endspace-social flex flex-wrap items-center gap-1 md:justify-center md:gap-0'>
      {email && (
        <a
          ref={emailIcon}
          title='电子邮箱'
          aria-label='电子邮箱'
          role='link'
          tabIndex={0}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.currentTarget.href)
              event.currentTarget.click()
          }}
          onClick={event => handleEmailClick(event, emailIcon, email)}
        >
          <IconMail />
        </a>
      )}
      {contacts.map(([key, label, Icon]) => {
        const url = siteConfig(key)
        return url ? (
          <a
            key={key}
            href={url}
            title={label}
            aria-label={label}
            target='_blank'
            rel='noopener noreferrer'
          >
            <Icon />
          </a>
        ) : null
      })}
    </div>
  )
}
