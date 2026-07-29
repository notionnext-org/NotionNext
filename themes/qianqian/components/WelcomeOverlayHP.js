import { siteConfig } from '@/lib/config'
import { useEffect, useState } from 'react'

const WelcomeOverlayHP = ({ onFinishLoading }) => {
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const text = siteConfig('PROXIO_WELCOME_TEXT', '观察、推理、构建。')

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    if (window.sessionStorage.getItem('qianzhu-intro-seen') === '1') return
    window.sessionStorage.setItem('qianzhu-intro-seen', '1')
    setVisible(true)
    const leaveTimer = window.setTimeout(() => setLeaving(true), 280)
    const endTimer = window.setTimeout(() => {
      setVisible(false)
      onFinishLoading?.()
    }, 440)
    return () => {
      window.clearTimeout(leaveTimer)
      window.clearTimeout(endTimer)
    }
  }, [onFinishLoading])

  if (!visible) return null

  return (
    <div
      className={`l-intro ${leaving ? 'is-leaving' : ''}`}
      aria-hidden='true'
    >
      <div className='l-intro-noise' />
      <div className='l-intro-case'>CASE QZ / 001</div>
      <div className='l-intro-mark'>L</div>
      <p>{text}</p>
      <div className='l-intro-progress'>
        <i />
      </div>
      <style jsx global>{`
        .l-intro {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: grid;
          place-content: center;
          justify-items: center;
          overflow: hidden;
          background: var(--color-ink);
          color: var(--color-paper);
          transition:
            opacity var(--dur-micro) var(--ease-in),
            transform var(--dur-micro) var(--ease-in);
        }
        .l-intro.is-leaving {
          opacity: 0;
          transform: translateY(-8px);
        }
        .l-intro-noise {
          position: absolute;
          inset: 0;
          opacity: 0.13;
          background-image:
            repeating-radial-gradient(
              circle at 31% 24%,
              rgba(255, 255, 255, 0.34) 0 0.5px,
              transparent 0.8px 3px
            ),
            repeating-linear-gradient(
              93deg,
              transparent 0 6px,
              rgba(255, 255, 255, 0.08) 7px,
              transparent 8px 13px
            );
        }
        .l-intro-case {
          position: absolute;
          top: 28px;
          left: 32px;
          color: rgba(255, 255, 255, 0.38);
          font:
            9px/1 ui-monospace,
            monospace;
          letter-spacing: 0.2em;
        }
        .l-intro-mark {
          font:
            italic 700 clamp(10rem, 30vw, 24rem) / 0.7 Georgia,
            serif;
          font-style: italic;
        }
        .l-intro p {
          max-width: min(80vw, 680px);
          margin: 38px 0 0;
          text-align: center;
          color: rgba(255, 255, 255, 0.62);
          font:
            10px/1.7 ui-monospace,
            monospace;
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }
        .l-intro-progress {
          width: min(280px, 60vw);
          height: 1px;
          margin-top: 28px;
          background: rgba(255, 255, 255, 0.15);
        }
        .l-intro-progress i {
          display: block;
          width: 100%;
          height: 100%;
          background: var(--color-paper);
          transform-origin: left;
          animation: l-intro-load var(--dur-long) var(--ease-out) both;
        }
        @keyframes l-intro-load {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .l-intro {
            display: none;
          }
        }
      `}</style>
    </div>
  )
}

export default WelcomeOverlayHP
