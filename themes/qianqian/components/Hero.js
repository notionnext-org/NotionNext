import { siteConfig } from '@/lib/config'
import { useRouter } from 'next/router'
import CONFIG from '../config'
import EvidenceDesk from './EvidenceDesk'
import QianqianHeroScene from './QianqianHeroScene'

/**
 * L Noir hero — an investigation dossier rather than a conventional landing page.
 */
export const Hero = props => {
  const router = useRouter()
  const config = props?.NOTION_CONFIG || CONFIG
  const title = siteConfig(
    'PROXIO_HERO_TITLE_1',
    CONFIG.PROXIO_HERO_TITLE_1,
    config
  )
  const statement = siteConfig(
    'PROXIO_HERO_TITLE_2',
    CONFIG.PROXIO_HERO_TITLE_2,
    config
  )
  const mobileStatement = siteConfig(
    'PROXIO_HERO_MOBILE_SUMMARY',
    CONFIG.PROXIO_HERO_MOBILE_SUMMARY,
    config
  )
  const slogan = siteConfig(
    'PROXIO_HERO_SLOGAN',
    CONFIG.PROXIO_HERO_SLOGAN,
    config
  )
  const go = target => {
    if (!target) return
    if (target.startsWith('#')) {
      document
        .getElementById(target.slice(1))
        ?.scrollIntoView({ behavior: 'smooth' })
    } else if (target.startsWith('http') || target.startsWith('mailto:')) {
      window.location.href = target
    } else {
      router.push(target)
    }
  }

  return (
    <section id='home' className='l-hero'>
      <QianqianHeroScene />
      <div className='l-hero-poster' aria-hidden='true' />
      <div className='l-paper-grain' aria-hidden='true' />
      <div className='l-hero-vignette' aria-hidden='true' />

      <div className='l-hero-frame'>
        <div className='l-case-meta'>
          <span>IDEAS IN MOTION</span>
          <strong>QZ / 001</strong>
          <i>OPEN COLLABORATION</i>
        </div>

        <div className='l-hero-copy'>
          <p className='l-eyebrow'>THINK WIDER · CONNECT THE DOTS · MOVE IDEAS FORWARD</p>
          <h1 aria-label={title}>
            <span className='l-mark'>L</span>
            <span className='l-name'>{title}</span>
          </h1>
          <p className='l-hero-thesis'>从问题出发，连接人、技术与可能性。</p>
          <p className='l-role'>{slogan}</p>
          <p className='l-statement'>
            <span className='hidden md:inline'>{statement}</span>
            <span className='md:hidden'>{mobileStatement}</span>
          </p>

          <div className='l-hero-actions'>
            <button
              type='button'
              onClick={() => go(CONFIG.PROXIO_HERO_BUTTON_1_URL)}
            >
              <span>01</span>
              {CONFIG.PROXIO_HERO_BUTTON_1_TEXT}
            </button>
            <button
              type='button'
              onClick={() => go(CONFIG.PROXIO_HERO_BUTTON_2_URL)}
            >
              <span>02</span>
              {CONFIG.PROXIO_HERO_BUTTON_2_TEXT}
            </button>
          </div>
        </div>

        <EvidenceDesk />

        <button
          className='l-scroll-cue'
          type='button'
          onClick={() => go('#about')}
        >
          <span>SCROLL TO EVIDENCE</span>
          <i />
        </button>
      </div>

      <style jsx global>{`
        #theme-qianqian .l-hero {
          position: relative;
          isolation: isolate;
          min-height: calc(100svh - 64px);
          overflow: hidden;
          color: var(--l-paper);
          background: var(--color-ink);
        }
        #theme-qianqian .l-hero-poster {
          position: absolute;
          inset: 0;
          z-index: -4;
          background-image: url('/images/l-noir-poster.webp');
          background-position: 68% 50%;
          background-size: cover;
          filter: grayscale(1) contrast(1.22) brightness(0.48);
          opacity: 0.55;
          transform: scale(1.035);
        }
        #theme-qianqian .l-paper-grain {
          position: absolute;
          inset: 0;
          z-index: -2;
          pointer-events: none;
          opacity: 0.16;
          background-image:
            repeating-radial-gradient(
              circle at 27% 18%,
              rgba(255, 255, 255, 0.34) 0 0.4px,
              transparent 0.7px 3px
            ),
            repeating-linear-gradient(
              97deg,
              transparent 0 5px,
              rgba(255, 255, 255, 0.09) 6px,
              transparent 7px 12px
            );
          mix-blend-mode: screen;
        }
        #theme-qianqian .l-hero-vignette {
          position: absolute;
          inset: 0;
          z-index: -1;
          background:
            linear-gradient(
              90deg,
              rgba(0, 0, 0, 0.98) 0%,
              rgba(0, 0, 0, 0.86) 34%,
              rgba(0, 0, 0, 0.18) 72%,
              rgba(0, 0, 0, 0.64) 100%
            ),
            radial-gradient(
              circle at center,
              transparent 25%,
              rgba(0, 0, 0, 0.68) 100%
            );
        }
        #theme-qianqian .qianqian-hero-scene {
          position: absolute;
          inset: 0;
          z-index: -3;
          width: 100%;
          height: 100%;
          opacity: 0.42;
          mix-blend-mode: screen;
          filter: grayscale(1);
        }
        #theme-qianqian .l-hero-frame {
          position: relative;
          width: min(100% - 40px, 1440px);
          min-height: calc(100svh - 64px);
          margin: 0 auto;
          padding: clamp(72px, 9vh, 96px) 0 clamp(112px, 14vh, 132px);
          border-inline: 1px solid rgba(255, 255, 255, 0.13);
        }
        #theme-qianqian .l-hero-frame::before,
        #theme-qianqian .l-hero-frame::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          height: 1px;
          background: rgba(255, 255, 255, 0.13);
        }
        #theme-qianqian .l-hero-frame::before {
          top: 30px;
        }
        #theme-qianqian .l-hero-frame::after {
          bottom: 30px;
        }
        #theme-qianqian .l-case-meta {
          position: absolute;
          top: 38px;
          left: 22px;
          right: 22px;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          color: rgba(255, 255, 255, 0.5);
          font: 10px/1 var(--l-mono);
          letter-spacing: 0.22em;
        }
        #theme-qianqian .l-case-meta strong {
          color: var(--l-paper);
          font-weight: 500;
        }
        #theme-qianqian .l-case-meta i {
          justify-self: end;
          color: rgba(255, 255, 255, 0.7);
          font-style: normal;
        }
        #theme-qianqian .l-hero-copy {
          width: min(690px, 52vw);
          padding: 0 clamp(22px, 4vw, 72px);
        }
        #theme-qianqian .l-eyebrow {
          margin: 0 0 24px;
          color: rgba(255, 255, 255, 0.62);
          font: 11px/1.4 var(--l-mono);
          letter-spacing: 0.3em;
        }
        #theme-qianqian .l-hero h1 {
          margin: 0;
          line-height: 0.78;
        }
        #theme-qianqian .l-mark {
          display: block;
          margin-left: -0.07em;
          color: var(--color-paper);
          font:
            italic 700 clamp(9rem, 22vw, 20rem) / 0.68 Georgia,
            serif;
          letter-spacing: -0.12em;
          text-shadow: 0 0 50px rgba(255, 255, 255, 0.13);
        }
        #theme-qianqian .l-name {
          display: block;
          margin-top: 22px;
          color: var(--l-paper);
          font: 600 clamp(2rem, 5vw, 5.2rem) / 0.95 var(--l-sans);
          letter-spacing: -0.065em;
        }
        #theme-qianqian .l-role {
          margin: 16px 0 0;
          color: rgba(255, 255, 255, 0.74);
          font: 11px/1.6 var(--l-mono);
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }
        #theme-qianqian .l-hero-thesis {
          max-width: 620px;
          margin: 28px 0 0;
          color: var(--l-paper);
          font: 700 clamp(1.45rem, 2.6vw, 2.8rem)/1.08 var(--l-sans);
          letter-spacing: -0.045em;
        }
        #theme-qianqian .l-statement {
          max-width: 620px;
          margin: 20px 0 0;
          color: rgba(255, 255, 255, 0.58);
          font-size: clamp(0.92rem, 1.25vw, 1.08rem);
          line-height: 1.85;
        }
        #theme-qianqian .l-hero-actions {
          display: flex;
          gap: 0;
          margin-top: 34px;
        }
        #theme-qianqian .l-hero-actions button {
          display: inline-flex !important;
          align-items: center;
          gap: 20px;
          min-width: 168px;
          padding: 14px 18px !important;
          border: 1px solid rgba(255, 255, 255, 0.45) !important;
          border-radius: 0 !important;
          background: transparent !important;
          color: var(--color-white) !important;
          box-shadow: none !important;
          font: 600 12px/1 var(--l-sans) !important;
        }
        #theme-qianqian .l-hero-actions button + button {
          border-left: 0 !important;
        }
        #theme-qianqian .l-hero-actions button:hover {
          background: var(--l-paper) !important;
          color: var(--color-ink) !important;
          transform: none !important;
        }
        #theme-qianqian .l-hero-actions button span {
          color: currentColor;
          opacity: 0.48;
          font: 9px/1 var(--l-mono);
        }
        #theme-qianqian .l-signal-index {
          position: absolute;
          right: clamp(22px, 4vw, 64px);
          bottom: 98px;
          width: min(330px, 28vw);
          border-top: 1px solid rgba(255, 255, 255, 0.36);
        }
        #theme-qianqian .l-signal-heading {
          padding: 12px 0;
          color: rgba(255, 255, 255, 0.42);
          font: 9px/1 var(--l-mono);
          letter-spacing: 0.22em;
        }
        #theme-qianqian .l-signal {
          display: grid;
          grid-template-columns: 34px 1fr;
          padding: 12px 0;
          border-top: 1px solid rgba(255, 255, 255, 0.12);
        }
        #theme-qianqian .l-signal > span {
          color: rgba(255, 255, 255, 0.35);
          font: 9px/1.5 var(--l-mono);
        }
        #theme-qianqian .l-signal b {
          display: block;
          color: rgba(255, 255, 255, 0.88);
          font: 600 12px/1.2 var(--l-sans);
        }
        #theme-qianqian .l-signal small {
          display: block;
          margin-top: 5px;
          color: rgba(255, 255, 255, 0.4);
          font: 9px/1.5 var(--l-mono);
        }
        #theme-qianqian .l-scroll-cue {
          position: absolute !important;
          left: clamp(22px, 4vw, 72px);
          bottom: 38px;
          display: flex;
          gap: 16px;
          align-items: center;
          min-height: 44px;
          padding: 0 !important;
          border: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          color: rgba(255, 255, 255, 0.44) !important;
          font: 9px/1 var(--l-mono) !important;
          letter-spacing: 0.18em;
        }
        #theme-qianqian .l-scroll-cue i {
          width: 44px;
          height: 1px;
          background: currentColor;
        }
        @media (max-width: 899px) {
          #theme-qianqian .l-hero {
            min-height: calc(100svh - 48px);
          }
          #theme-qianqian .l-hero-poster {
            background-position: 60% 50%;
            opacity: 0.36;
          }
          #theme-qianqian .l-hero-vignette {
            background: linear-gradient(
              180deg,
              rgba(0, 0, 0, 0.72),
              rgba(0, 0, 0, 0.88) 52%,
              var(--color-ink) 88%
            );
          }
          #theme-qianqian .l-hero-frame {
            width: calc(100% - 24px);
            min-height: calc(100svh - 48px);
            padding: 70px 0 170px;
          }
          #theme-qianqian .l-case-meta {
            left: 14px;
            right: 14px;
            grid-template-columns: 1fr auto;
          }
          #theme-qianqian .l-case-meta i {
            display: none;
          }
          #theme-qianqian .l-hero-copy {
            width: 100%;
            padding: 0 18px;
          }
          #theme-qianqian .l-mark {
            font-size: clamp(8rem, 48vw, 13rem);
          }
          #theme-qianqian .l-name {
            max-width: 90%;
            font-size: clamp(2.2rem, 11vw, 3.6rem);
          }
          #theme-qianqian .l-role {
            font-size: 9px;
          }
          #theme-qianqian .l-statement {
            max-width: 92%;
            font-size: 0.88rem;
            line-height: 1.72;
          }
          #theme-qianqian .l-hero-actions button {
            min-width: 0;
            flex: 1;
            gap: 10px;
            padding: 13px 12px !important;
          }
          #theme-qianqian .l-signal-index {
            right: 18px;
            bottom: 52px;
            width: calc(100% - 36px);
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 0 18px;
          }
          #theme-qianqian .l-signal-heading {
            grid-column: 1 / -1;
          }
          #theme-qianqian .l-signal {
            grid-template-columns: 26px 1fr;
          }
          #theme-qianqian .l-signal small {
            display: none;
          }
          #theme-qianqian .l-scroll-cue {
            display: none;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          #theme-qianqian .qianqian-hero-scene {
            display: none;
          }
        }
      `}</style>
    </section>
  )
}
