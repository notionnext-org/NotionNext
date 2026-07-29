import { useEffect, useRef, useState } from 'react'

const PROFILE_AVATAR_URL =
  'https://img.qianzhu.online/qianzhu/profile/qianzhu-avatar-l-ink.jpg'

const PERSPECTIVES = [
  {
    id: 'context',
    index: '01',
    label: 'UNDERSTAND THE CONTEXT',
    short: '理解背景',
    signal: 'CONTEXT',
    title: '先理解问题为什么存在',
    thesis:
      '我不太喜欢一上来就讨论功能。一个问题背后通常还有它产生的环境、参与其中的人、原有的解决方式，以及一直没有被满足的需求。只有先把这些讲清楚，方案才不会只是一个看起来合理的答案。',
    practices: ['问题发生的环境', '参与其中的角色', '没有被满足的需求'],
    now: '方案不从功能清单开始，而从问题为什么存在开始。',
    nodes: ['背景', '角色', '旧方案', '需求']
  },
  {
    id: 'path',
    index: '02',
    label: 'SEE THE WHOLE PATH',
    short: '看完整链路',
    signal: 'PATH',
    title: '从想法看到完整链路',
    thesis:
      '我习惯把一个模糊想法继续拆开，不只盯着某个页面或功能，而是追问它怎样被使用，如何进入现实，又在哪一步最容易断掉。',
    practices: ['背景研究 → 需求判断', '角色识别 → 方案设计', '原型验证 → 协作与迭代'],
    now: '站在完整链路里，当前最需要验证的那一步才会变得清楚。',
    nodes: ['研究', '判断', '验证', '迭代']
  },
  {
    id: 'build',
    index: '03',
    label: 'BUILD TO LEARN',
    short: '做出来再学',
    signal: 'BUILD',
    title: '用技术和原型验证判断',
    thesis:
      '当问题适合通过技术解决时，我会使用 AI Coding、Agent 工作流和快速原型，把想法推进成可以操作、可以体验，也可以被质疑的东西。技术不只是实现手段，也是一种验证方法。',
    practices: ['AI Coding / 快速实现', 'Agent / Workflow', '可操作的第一版'],
    now: '很多问题只有真正做出第一版，才会暴露原来的判断哪里过于乐观。',
    nodes: ['想法', '原型', '操作', '反馈']
  },
  {
    id: 'connect',
    index: '04',
    label: 'CONNECT THE DOTS',
    short: '连接关键节点',
    signal: 'CONNECT',
    title: '让合适的人和资源发生连接',
    thesis:
      '通过 IGNAI / 洋来社以及长期参与的 AI 社区和开发者活动，我持续连接高校学生、开发者、产品人、创作者、组织方与青年 Builder。社区对我来说不只是结果，更是一张不断生长的协作网络。',
    practices: ['谁拥有真实需求', '谁具备解决能力', '哪些资源还没有接上'],
    now: '我更关心的是，一件事为什么值得让这些人坐到一起。',
    nodes: ['需求', '能力', '资源', '协作']
  }
]

const NODE_POSITIONS = [
  { x: 50, y: 13 },
  { x: 84, y: 50 },
  { x: 50, y: 87 },
  { x: 16, y: 50 }
]

export const Career = () => {
  const [activeIndex, setActiveIndex] = useState(0)
  const mapRef = useRef(null)
  const frameRef = useRef(null)
  const active = PERSPECTIVES[activeIndex]

  useEffect(
    () => () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    },
    []
  )

  const handlePointerMove = event => {
    if (!mapRef.current) return
    const { left, top, width, height } = mapRef.current.getBoundingClientRect()
    const x = ((event.clientX - left) / width) * 100
    const y = ((event.clientY - top) / height) * 100
    if (frameRef.current) cancelAnimationFrame(frameRef.current)
    frameRef.current = requestAnimationFrame(() => {
      mapRef.current?.style.setProperty('--map-x', `${x}%`)
      mapRef.current?.style.setProperty('--map-y', `${y}%`)
    })
  }

  const handlePointerLeave = () => {
    mapRef.current?.style.setProperty('--map-x', '50%')
    mapRef.current?.style.setProperty('--map-y', '50%')
  }

  return (
    <section id='about' className='l-section l-practice-section'>
      <div className='l-section-head'>
        <h2>我更感兴趣的，是一件事如何从模糊走向清楚。</h2>
        <p>
          我的思路通常跑得比较快。但比起停留在“这个想法很有意思”，我更关心它能不能继续往下走。理解背景、看见链路、做出验证，再让合适的人加入。
        </p>
      </div>

      <div className='l-practice-console'>
        <div
          ref={mapRef}
          className={`l-practice-map is-${active.id}`}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <div className='l-map-header'>
            <span>QZ / THINKING MODEL</span>
            <b>FROM QUESTION TO MOTION</b>
          </div>

          <svg className='l-map-wires' viewBox='0 0 100 100' aria-hidden='true'>
            <circle cx='50' cy='50' r='31' />
            <circle cx='50' cy='50' r='18' />
            {NODE_POSITIONS.map((position, index) => (
              <line
                key={`${position.x}-${position.y}`}
                className={activeIndex === index ? 'is-active' : ''}
                x1='50'
                y1='50'
                x2={position.x}
                y2={position.y}
              />
            ))}
          </svg>

          <div className='l-map-core'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PROFILE_AVATAR_URL} alt='千逐的黑白水墨头像' />
            <small>{active.signal}</small>
          </div>

          {PERSPECTIVES.map((lens, index) => (
            <button
              key={lens.id}
              type='button'
              className={`l-map-node ${activeIndex === index ? 'is-active' : ''}`}
              style={{
                '--node-x': `${NODE_POSITIONS[index].x}%`,
                '--node-y': `${NODE_POSITIONS[index].y}%`
              }}
              aria-pressed={activeIndex === index}
              onClick={() => setActiveIndex(index)}
            >
              <span>{lens.index}</span>
              <b>{lens.short}</b>
              <small>{lens.label}</small>
            </button>
          ))}

          <div className='l-map-fragments' aria-live='polite'>
            {active.nodes.map((node, index) => (
              <span key={node} style={{ '--fragment-index': index }}>
                {node}
              </span>
            ))}
          </div>

          <div className='l-map-footer'>
            <span>MOVE POINTER / SELECT A PERSPECTIVE</span>
            <span>PATH {active.index} / 04</span>
          </div>
        </div>

        <div className='l-practice-record'>
          <nav aria-label='切换思考视角'>
            {PERSPECTIVES.map((lens, index) => (
              <button
                key={lens.id}
                type='button'
                className={activeIndex === index ? 'is-active' : ''}
                onClick={() => setActiveIndex(index)}
              >
                <span>{lens.index}</span>
                <b>{lens.label}</b>
              </button>
            ))}
          </nav>

          <article key={active.id}>
            <div className='l-record-stamp'>
              <span>{active.signal}</span>
              <small>ACTIVE PATH / {active.index}</small>
            </div>
            <h3>{active.title}</h3>
            <p>{active.thesis}</p>
            <div className='l-record-practices'>
              {active.practices.map((item, index) => (
                <div key={item}>
                  <span>0{index + 1}</span>
                  <b>{item}</b>
                </div>
              ))}
            </div>
            <aside>
              <span>WORKING PRINCIPLE / CURRENT</span>
              <p>{active.now}</p>
            </aside>
          </article>
        </div>
      </div>

      <style jsx global>{`
        #theme-qianqian .l-practice-console {
          display: grid;
          grid-template-columns: minmax(0, 1.16fr) minmax(360px, 0.84fr);
          min-height: 680px;
          border: 1px solid var(--l-line-dark);
          background: var(--l-ink);
          color: var(--l-paper);
        }
        #theme-qianqian .l-practice-map {
          --map-x: 50%;
          --map-y: 50%;
          position: relative;
          min-height: 680px;
          overflow: hidden;
          border-right: 1px solid var(--l-line);
          background:
            radial-gradient(circle at var(--map-x) var(--map-y), rgba(255,255,255,.14), transparent 25%),
            repeating-linear-gradient(0deg, transparent 0 39px, rgba(255,255,255,.045) 40px),
            repeating-linear-gradient(90deg, transparent 0 39px, rgba(255,255,255,.045) 40px),
            #090909;
        }
        #theme-qianqian .l-practice-map::before {
          content: '';
          position: absolute;
          inset: -30%;
          background: conic-gradient(from 45deg, transparent 0 44%, rgba(255,255,255,.05) 50%, transparent 56%);
          animation: l-map-scan 18s linear infinite;
          pointer-events: none;
        }
        @keyframes l-map-scan { to { transform: rotate(360deg); } }
        #theme-qianqian .l-map-header,
        #theme-qianqian .l-map-footer {
          position: absolute;
          z-index: 4;
          right: 24px;
          left: 24px;
          display: flex;
          justify-content: space-between;
          font: 8px/1 var(--l-mono);
          letter-spacing: .15em;
          color: rgba(255,255,255,.48);
        }
        #theme-qianqian .l-map-header { top: 22px; }
        #theme-qianqian .l-map-footer { bottom: 22px; }
        #theme-qianqian .l-map-header b { color: var(--l-paper); font-weight: 400; }
        #theme-qianqian .l-map-wires {
          position: absolute;
          z-index: 1;
          inset: 12%;
          width: 76%;
          height: 76%;
          overflow: visible;
        }
        #theme-qianqian .l-map-wires circle,
        #theme-qianqian .l-map-wires line {
          fill: none;
          stroke: rgba(255,255,255,.16);
          stroke-width: .18;
          vector-effect: non-scaling-stroke;
        }
        #theme-qianqian .l-map-wires circle { stroke-dasharray: 1 2; }
        #theme-qianqian .l-map-wires line { transition: stroke .42s ease, stroke-width .42s ease; }
        #theme-qianqian .l-map-wires line.is-active { stroke: #fff; stroke-width: .7; }
        #theme-qianqian .l-map-core {
          position: absolute;
          z-index: 3;
          top: 50%;
          left: 50%;
          width: 124px;
          aspect-ratio: 1;
          overflow: hidden;
          border: 1px solid rgba(255,255,255,.5);
          border-radius: 50%;
          transform: translate(-50%, -50%);
          background: #090909;
          box-shadow: 0 0 0 12px rgba(255,255,255,.025), 0 0 60px rgba(255,255,255,.08);
        }
        #theme-qianqian .l-map-core::before {
          content: '';
          position: absolute;
          z-index: 1;
          inset: 0;
          border-radius: inherit;
          background:
            radial-gradient(circle at 62% 42%, transparent 34%, rgba(0,0,0,.52) 100%),
            linear-gradient(180deg, transparent 58%, rgba(0,0,0,.54));
          pointer-events: none;
        }
        #theme-qianqian .l-map-core::after {
          content: '';
          position: absolute;
          z-index: 2;
          inset: 7px;
          border: 1px solid rgba(255,255,255,.24);
          border-radius: inherit;
          pointer-events: none;
        }
        #theme-qianqian .l-map-core img {
          display: block;
          width: 100%;
          height: 100%;
          border-radius: inherit;
          object-fit: cover;
          object-position: 58% 50%;
          filter: grayscale(1) contrast(1.1);
        }
        #theme-qianqian .l-map-core small {
          position: absolute;
          z-index: 3;
          bottom: 10px;
          left: 50%;
          padding: 4px 7px;
          border: 1px solid rgba(255,255,255,.32);
          transform: translateX(-50%);
          background: rgba(8,8,8,.76);
          color: #fff;
          font: 7px/1 var(--l-mono);
          letter-spacing: .18em;
          white-space: nowrap;
          backdrop-filter: blur(4px);
        }
        #theme-qianqian .l-map-node {
          position: absolute !important;
          z-index: 5;
          top: var(--node-y);
          left: var(--node-x);
          display: grid !important;
          grid-template-columns: 24px 1fr;
          width: 154px;
          min-height: 72px;
          padding: 12px !important;
          border: 1px solid rgba(255,255,255,.25) !important;
          border-radius: 0 !important;
          background: rgba(9,9,9,.82) !important;
          color: var(--l-paper) !important;
          box-shadow: none !important;
          transform: translate(-50%, -50%) !important;
          text-align: left;
          backdrop-filter: blur(8px);
        }
        #theme-qianqian .l-map-node:hover,
        #theme-qianqian .l-map-node.is-active {
          border-color: #fff !important;
          background: var(--l-paper) !important;
          color: var(--l-ink) !important;
          transform: translate(-50%, -50%) scale(1.06) !important;
        }
        #theme-qianqian .l-map-node > span { grid-row: 1 / 3; font: 8px/1 var(--l-mono); opacity: .55; }
        #theme-qianqian .l-map-node b { font: 700 14px/1.15 var(--l-sans); }
        #theme-qianqian .l-map-node small { margin-top: 6px; font: 6px/1 var(--l-mono); letter-spacing: .12em; opacity: .56; }
        #theme-qianqian .l-map-fragments span {
          position: absolute;
          z-index: 2;
          right: calc(8% + var(--fragment-index) * 8%);
          bottom: calc(17% + var(--fragment-index) * 6%);
          font: 8px/1 var(--l-mono);
          letter-spacing: .12em;
          color: rgba(255,255,255,.35);
          animation: l-fragment-in .42s both;
          animation-delay: calc(var(--fragment-index) * 55ms);
        }
        @keyframes l-fragment-in { from { opacity: 0; transform: translateY(9px); } }
        #theme-qianqian .l-practice-record { display: grid; grid-template-rows: auto 1fr; background: var(--l-paper); color: var(--l-ink); }
        #theme-qianqian .l-practice-record nav { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 1px solid var(--l-line-dark); }
        #theme-qianqian .l-practice-record nav button {
          min-height: 76px;
          padding: 14px !important;
          border-right: 1px solid var(--l-line-dark) !important;
          border-radius: 0 !important;
          background: transparent !important;
          color: var(--l-ink) !important;
          box-shadow: none !important;
          transform: none !important;
          text-align: left;
        }
        #theme-qianqian .l-practice-record nav button:last-child { border-right: 0 !important; }
        #theme-qianqian .l-practice-record nav button.is-active { background: var(--l-ink) !important; color: var(--l-paper) !important; }
        #theme-qianqian .l-practice-record nav span { display: block; margin-bottom: 9px; font: 8px/1 var(--l-mono); opacity: .5; }
        #theme-qianqian .l-practice-record nav b { font: 6px/1.3 var(--l-mono); letter-spacing: .06em; }
        #theme-qianqian .l-practice-record article { padding: clamp(36px, 5vw, 72px); animation: l-record-in .42s var(--ease-out) both; }
        @keyframes l-record-in { from { opacity: 0; transform: translateY(14px); } }
        #theme-qianqian .l-record-stamp { display: flex; align-items: center; justify-content: space-between; padding-bottom: 16px; border-bottom: 1px solid var(--l-line-dark); font: 8px/1 var(--l-mono); letter-spacing: .15em; }
        #theme-qianqian .l-record-stamp span { padding: 7px 9px; background: var(--l-ink); color: var(--l-paper); }
        #theme-qianqian .l-practice-record h3 { max-width: 560px; margin-top: 42px; font: 700 clamp(1.8rem,3vw,3.2rem)/1.04 var(--l-sans); letter-spacing: -.05em; }
        #theme-qianqian .l-practice-record article > p { margin-top: 28px; color: rgba(8,8,8,.68); font-size: 15px; line-height: 1.9; }
        #theme-qianqian .l-record-practices { margin-top: 38px; border-top: 1px solid var(--l-line-dark); }
        #theme-qianqian .l-record-practices > div { display: grid; grid-template-columns: 34px 1fr; padding: 14px 0; border-bottom: 1px solid var(--l-line-dark); }
        #theme-qianqian .l-record-practices span { font: 8px/1.5 var(--l-mono); opacity: .42; }
        #theme-qianqian .l-record-practices b { font-size: 12px; }
        #theme-qianqian .l-practice-record aside { margin-top: 38px; padding: 18px; border-left: 4px solid var(--l-ink); background: rgba(8,8,8,.055); }
        #theme-qianqian .l-practice-record aside span { font: 8px/1 var(--l-mono); letter-spacing: .15em; }
        #theme-qianqian .l-practice-record aside p { margin-top: 10px; font-size: 12px; line-height: 1.75; }
        @media (max-width: 1023px) {
          #theme-qianqian .l-practice-console { grid-template-columns: 1fr; }
          #theme-qianqian .l-practice-map { min-height: 620px; border-right: 0; border-bottom: 1px solid var(--l-line); }
        }
        @media (max-width: 600px) {
          #theme-qianqian .l-practice-map { min-height: 500px; }
          #theme-qianqian .l-map-node { width: 112px; min-height: 60px; padding: 9px !important; }
          #theme-qianqian .l-map-node b { font-size: 12px; }
          #theme-qianqian .l-map-node small { display: none; }
          #theme-qianqian .l-map-core { width: 88px; }
          #theme-qianqian .l-map-core::after { inset: 5px; }
          #theme-qianqian .l-map-core small { bottom: 7px; padding: 3px 5px; font-size: 6px; }
          #theme-qianqian .l-map-fragments { display: none; }
          #theme-qianqian .l-practice-record article { padding: 34px 20px 46px; }
          #theme-qianqian .l-practice-record nav b { font-size: 6px; }
        }
        @media (prefers-reduced-motion: reduce) {
          #theme-qianqian .l-practice-map::before { animation: none; }
          #theme-qianqian .l-map-fragments span,
          #theme-qianqian .l-practice-record article { animation: none; }
        }
      `}</style>
    </section>
  )
}
