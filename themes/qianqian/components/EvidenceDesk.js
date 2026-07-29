import { useState } from 'react'

const EVIDENCE = [
  {
    id: 'context',
    index: '01',
    label: 'UNDERSTAND THE CONTEXT',
    title: '先理解问题为什么存在',
    text: '背景、角色和未被满足的需求，往往比功能更早出现。',
    x: 8,
    y: 8,
    rotate: -4,
    tone: 'paper'
  },
  {
    id: 'path',
    index: '02',
    label: 'SEE THE WHOLE PATH',
    title: '从想法看到完整链路',
    text: '继续追问它怎样被使用，又会在哪一步断掉。',
    x: 48,
    y: 4,
    rotate: 3,
    tone: 'dark'
  },
  {
    id: 'build',
    index: '04',
    label: 'BUILD TO LEARN',
    title: '用原型验证判断',
    text: '先做出一版，让真实操作暴露原来的乐观。',
    x: 17,
    y: 48,
    rotate: 2,
    tone: 'glass'
  },
  {
    id: 'connect',
    index: '03',
    label: 'CONNECT THE DOTS',
    title: '让合适的人发生连接',
    text: '需求、能力与资源，需要被放到同一张桌面上。',
    x: 57,
    y: 49,
    rotate: -3,
    tone: 'paper'
  }
]

export default function EvidenceDesk() {
  const [activeId, setActiveId] = useState('context')
  const [topId, setTopId] = useState('context')
  const active = EVIDENCE.find(item => item.id === activeId) || EVIDENCE[0]

  const resetDesk = () => {
    setActiveId('context')
    setTopId('context')
  }

  const selectEvidence = item => {
    setActiveId(item.id)
    setTopId(item.id)
  }

  const openCase = () => {
    window.dispatchEvent(
      new CustomEvent('qz:select-case', { detail: { id: active.id } })
    )
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className='l-evidence-desk-shell' data-active={active.id}>
      <div className='l-evidence-desk-meta'>
        <span>SELECT / CONNECT / MOVE FORWARD</span>
        <button type='button' onClick={resetDesk}>
          RESET
        </button>
      </div>

      <div className='l-evidence-desk' aria-label='可选择的个人线索桌面'>
        <div className='l-evidence-crosshair' aria-hidden='true' />
        <div className='l-evidence-watermark' aria-hidden='true'>
          <span>{active.index}</span>
          <b>{active.label}</b>
        </div>
        {EVIDENCE.map(item => {
          const isActive = activeId === item.id
          return (
            <button
              key={item.id}
              type='button'
              className={`l-evidence-card is-${item.tone}${
                isActive ? ' is-active' : ''
              }`}
              style={{
                '--card-x': `${item.x}%`,
                '--card-y': `${item.y}%`,
                '--card-rotate': `${item.rotate}deg`,
                zIndex: topId === item.id ? 8 : Number(item.index)
              }}
              aria-pressed={isActive}
              onClick={() => selectEvidence(item)}
            >
              <span>{item.index} / {item.label}</span>
              <b>{item.title}</b>
              <p>{item.text}</p>
              <i aria-hidden='true'>＋</i>
            </button>
          )
        })}
      </div>

      <div className='l-evidence-readout' aria-live='polite'>
        <span>SELECTED / {active.index}</span>
        <p>
          <b>{active.title}</b> — {active.text}
        </p>
        <button type='button' onClick={openCase}>
          OPEN CASE ↘
        </button>
      </div>

      <style jsx global>{`
        #theme-qianqian .l-evidence-desk-shell {
          position: absolute;
          top: 92px;
          right: clamp(22px, 3vw, 48px);
          bottom: 86px;
          width: min(45vw, 650px);
          min-height: 500px;
        }
        #theme-qianqian .l-evidence-desk-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          min-height: 44px;
          padding: 0 8px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.22);
          color: rgba(255, 255, 255, 0.5);
          font: 8px/1 var(--l-mono);
          letter-spacing: 0.17em;
        }
        #theme-qianqian .l-evidence-desk-meta button,
        #theme-qianqian .l-evidence-readout button {
          min-width: 44px;
          min-height: 44px !important;
          padding: 0 !important;
          border: 0 !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          color: inherit !important;
          font: inherit !important;
          letter-spacing: inherit;
        }
        #theme-qianqian .l-evidence-desk-meta button:hover,
        #theme-qianqian .l-evidence-readout button:hover {
          transform: none !important;
          opacity: 0.62;
        }
        #theme-qianqian .l-evidence-desk {
          position: absolute;
          inset: 45px 0 70px;
          overflow: hidden;
          border-inline: 1px solid rgba(255, 255, 255, 0.12);
          background:
            linear-gradient(rgba(255, 255, 255, 0.055) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.055) 1px, transparent 1px),
            rgba(0, 0, 0, 0.12);
          background-size: 48px 48px;
        }
        #theme-qianqian .l-evidence-crosshair {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 34%;
          aspect-ratio: 1;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          transition:
            top var(--dur-long) var(--ease-out),
            left var(--dur-long) var(--ease-out),
            width var(--dur-long) var(--ease-out);
        }
        #theme-qianqian .l-evidence-desk-shell[data-active='path']
          .l-evidence-crosshair {
          top: 32%;
          left: 68%;
          width: 26%;
        }
        #theme-qianqian .l-evidence-desk-shell[data-active='build']
          .l-evidence-crosshair {
          top: 68%;
          left: 35%;
          width: 42%;
        }
        #theme-qianqian .l-evidence-desk-shell[data-active='connect']
          .l-evidence-crosshair {
          top: 66%;
          left: 70%;
          width: 30%;
        }
        #theme-qianqian .l-evidence-crosshair::before,
        #theme-qianqian .l-evidence-crosshair::after {
          content: '';
          position: absolute;
          background: rgba(255, 255, 255, 0.14);
        }
        #theme-qianqian .l-evidence-crosshair::before {
          top: 50%;
          left: -70%;
          width: 240%;
          height: 1px;
        }
        #theme-qianqian .l-evidence-crosshair::after {
          top: -70%;
          left: 50%;
          width: 1px;
          height: 240%;
        }
        #theme-qianqian .l-evidence-watermark {
          position: absolute;
          right: 18px;
          bottom: 12px;
          display: grid;
          justify-items: end;
          color: rgba(255, 255, 255, 0.055);
          pointer-events: none;
          user-select: none;
        }
        #theme-qianqian .l-evidence-watermark span {
          font: 500 clamp(7rem, 13vw, 12rem) / 0.72 var(--l-sans);
          letter-spacing: -0.1em;
        }
        #theme-qianqian .l-evidence-watermark b {
          margin-top: 18px;
          color: rgba(255, 255, 255, 0.16);
          font: 7px/1 var(--l-mono);
          letter-spacing: 0.2em;
        }
        #theme-qianqian .l-evidence-card {
          position: absolute !important;
          top: var(--card-y);
          left: var(--card-x);
          display: flex !important;
          flex-direction: column;
          width: clamp(178px, 17vw, 238px);
          min-height: 154px;
          padding: 16px !important;
          overflow: visible !important;
          border: 1px solid rgba(255, 255, 255, 0.32) !important;
          border-radius: 0 !important;
          box-shadow: 12px 15px 26px rgba(0, 0, 0, 0.34) !important;
          text-align: left;
          touch-action: manipulation;
          cursor: pointer;
          user-select: none;
          transform: rotate(var(--card-rotate));
          transition:
            box-shadow var(--dur-short) var(--ease-out),
            border-color var(--dur-short) var(--ease-out),
            filter var(--dur-short) var(--ease-out) !important;
          will-change: transform;
          opacity: 0.78;
        }
        #theme-qianqian .l-evidence-card:active {
          cursor: pointer;
          box-shadow: 20px 24px 44px rgba(0, 0, 0, 0.5) !important;
        }
        #theme-qianqian .l-evidence-card:focus-visible {
          outline: 2px solid var(--color-focus);
          outline-offset: 4px;
        }
        #theme-qianqian .l-evidence-card:hover,
        #theme-qianqian .l-evidence-card.is-active {
          border-color: rgba(255, 255, 255, 0.82) !important;
          filter: brightness(1.08);
          opacity: 1;
          transform: rotate(var(--card-rotate)) scale(1.025) !important;
        }
        #theme-qianqian .l-evidence-card.is-paper {
          background: #e7e6e0 !important;
          color: #0a0a0a !important;
        }
        #theme-qianqian .l-evidence-card.is-dark {
          background: #0a0a0a !important;
          color: #f1f0eb !important;
        }
        #theme-qianqian .l-evidence-card.is-glass {
          backdrop-filter: blur(12px);
          background: rgba(255, 255, 255, 0.12) !important;
          color: #f1f0eb !important;
        }
        #theme-qianqian .l-evidence-card > span {
          font: 7px/1.4 var(--l-mono);
          letter-spacing: 0.12em;
          opacity: 0.55;
        }
        #theme-qianqian .l-evidence-card b {
          margin-top: 22px;
          font: 650 clamp(1rem, 1.5vw, 1.28rem) / 1.12 var(--l-sans);
          letter-spacing: -0.035em;
        }
        #theme-qianqian .l-evidence-card p {
          margin: 9px 22px 0 0;
          font-size: 11px;
          line-height: 1.55;
          opacity: 0.62;
        }
        #theme-qianqian .l-evidence-card i {
          position: absolute;
          right: 13px;
          bottom: 11px;
          font: 14px/1 var(--l-mono);
          font-style: normal;
        }
        #theme-qianqian .l-evidence-card.is-active::after {
          content: 'SELECTED';
          position: absolute;
          right: -1px;
          top: -17px;
          padding: 4px 7px;
          background: #f1f0eb;
          color: #090909;
          font: 6px/1 var(--l-mono);
          letter-spacing: 0.1em;
        }
        #theme-qianqian .l-evidence-readout {
          position: absolute;
          right: 0;
          bottom: 0;
          left: 0;
          display: grid;
          grid-template-columns: 90px 1fr auto;
          gap: 16px;
          align-items: center;
          min-height: 70px;
          padding: 0 8px;
          border-top: 1px solid rgba(255, 255, 255, 0.22);
          color: rgba(255, 255, 255, 0.55);
          font: 8px/1.45 var(--l-mono);
          letter-spacing: 0.08em;
        }
        #theme-qianqian .l-evidence-readout p {
          margin: 0;
          color: rgba(255, 255, 255, 0.74);
        }
        #theme-qianqian .l-evidence-readout p b {
          color: rgba(255, 255, 255, 0.92);
          font-weight: 600;
        }
        #theme-qianqian .l-evidence-readout button {
          white-space: nowrap;
        }
        @media (max-width: 1023px) {
          #theme-qianqian .l-evidence-desk-shell {
            width: 45vw;
          }
          #theme-qianqian .l-evidence-card {
            width: 190px;
            min-height: 142px;
          }
          #theme-qianqian .l-evidence-readout p {
            display: none;
          }
          #theme-qianqian .l-evidence-readout {
            grid-template-columns: 1fr auto;
          }
        }
        @media (max-width: 899px) {
          #theme-qianqian .l-evidence-desk-shell {
            position: relative;
            inset: auto;
            width: auto;
            min-height: 396px;
            margin: 54px 14px 0;
          }
          #theme-qianqian .l-evidence-desk {
            inset: 45px 0 62px;
            display: flex;
            gap: 12px;
            overflow-x: auto;
            padding: 24px 18px;
            scroll-snap-type: x mandatory;
            touch-action: pan-x pan-y;
            scrollbar-width: none;
          }
          #theme-qianqian .l-evidence-desk::-webkit-scrollbar {
            display: none;
          }
          #theme-qianqian .l-evidence-card {
            position: relative !important;
            top: auto;
            left: auto;
            flex: 0 0 220px;
            min-height: 238px;
            scroll-snap-align: center;
            touch-action: pan-x pan-y;
            transform: rotate(var(--card-rotate)) !important;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          #theme-qianqian .l-evidence-card {
            transition: none !important;
          }
        }
      `}</style>
    </div>
  )
}
