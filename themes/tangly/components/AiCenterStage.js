import { useEffect, useRef, useState } from 'react'

// 全宽 SVG 星轨画布（1440 x 620，完全铺开无小盒子）
const VIEW_W = 1440
const VIEW_H = 620
const AI_CX = 720
const AI_CY = 310

const DEFAULT_NODES = [
  {
    id: 'code',
    name: '写代码',
    tag: 'SYSTEM',
    side: -1,
    s1: { top: '24%', left: '13%', rot: -6 },
    from: { x: 540, y: 215 },
    to: { x: 205, y: 122 },
    aiRole: '生成实现、补齐单测、定位报错与批量重构',
    humanRole: '定义架构边界、评审核心变更与合并上线'
  },
  {
    id: 'content',
    name: '写内容',
    tag: 'STORY',
    side: 1,
    s1: { top: '22%', left: '87%', rot: 6 },
    from: { x: 900, y: 215 },
    to: { x: 1235, y: 122 },
    aiRole: '调研热点、整理提纲、起草初稿与多语言翻译',
    humanRole: '给出核心观点、校准语感与事实核查'
  },
  {
    id: 'product',
    name: '做产品',
    tag: 'PRODUCT',
    side: -1,
    s1: { top: '52%', left: '8%', rot: 4 },
    from: { x: 510, y: 310 },
    to: { x: 138, y: 310 },
    aiRole: '快速搭原型、生成交互界面与验证方案变体',
    humanRole: '识别真问题、取舍优先级与体验拍板'
  },
  {
    id: 'design',
    name: '做设计',
    tag: 'MOTION',
    side: 1,
    s1: { top: '51%', left: '92%', rot: -4 },
    from: { x: 930, y: 310 },
    to: { x: 1302, y: 310 },
    aiRole: '输出视觉系统、动效实现与多端自适应布局',
    humanRole: '决定气质方向、删掉多余装饰与真机验收'
  },
  {
    id: 'data',
    name: '查数据',
    tag: 'METRICS',
    side: -1,
    s1: { top: '80%', left: '16%', rot: -5 },
    from: { x: 550, y: 405 },
    to: { x: 240, y: 498 },
    aiRole: '抓取指标、对比基线、定位瓶颈与生成复盘',
    humanRole: '定义北极星指标与决定下一轮实验'
  },
  {
    id: 'ops',
    name: '跑运维',
    tag: 'DEPLOY',
    side: 1,
    s1: { top: '79%', left: '84%', rot: 5 },
    from: { x: 890, y: 405 },
    to: { x: 1200, y: 498 },
    aiRole: '编写脚本、执行回归检查、部署验证与回退',
    humanRole: '审批生产发布、管理凭据与关键风控'
  }
]

const PIPELINE_STEPS = [
  { num: '01', title: '定目标', desc: '你只决定做什么、为什么值得做，写清边界与预期结果。' },
  { num: '02', title: '交任务', desc: '把需求、规范和上下文一次交出去，不再亲手逐页点击。' },
  { num: '03', title: 'AI 并发执行', desc: '代码、内容、设计、数据与脚本围绕同一核心同步推进。' },
  { num: '04', title: '人做验收', desc: '只看真实产物、关键风险与最终体验，通过即交付。' }
]

const clamp01 = v => Math.max(0, Math.min(1, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeOutCubic = t => 1 - Math.pow(1 - t, 3)

const parseCustomNodes = raw => {
  if (!raw || typeof raw !== 'string') return DEFAULT_NODES
  const items = raw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  if (items.length === 0) return DEFAULT_NODES
  return DEFAULT_NODES.map((base, idx) => {
    const entry = items[idx]
    if (!entry) return base
    const [name, aiRole, humanRole] = entry.split('|').map(p => p.trim())
    return {
      ...base,
      name: name || base.name,
      aiRole: aiRole || base.aiRole,
      humanRole: humanRole || base.humanRole
    }
  })
}

const buildArcPath = (cx, cy, tx, ty) => {
  const mx = (cx + tx) / 2
  const curveLift = ty < cy ? -38 : ty > cy ? 38 : -18
  return `M ${cx} ${cy} Q ${mx} ${cy + curveLift} ${tx} ${ty}`
}

/**
 * 全宽连续流动 3 镜电影分镜（不锁死 sticky、大尺度位移、一镜推进）
 * - 镜头 1：OLD ERA 巨字横扫 + 6 大工作流卡片从屏幕左右向外撕裂飞散
 * - 镜头 2：AI-FIRST 全宽星系展开，巨型 AI 核从远景轰然推近 + 节点大跨度飞向两翼
 * - 镜头 3：你只掌舵 + 4 步流水线大卡片交错飞入落位
 * 仅操作 transform / opacity / SVG strokeDashoffset，零模糊滤镜，稳守 60fps。
 */
export default function AiCenterStage({
  kicker = '01 / PARADIGM · AI 为中心的新工作方式',
  nodesConfig = '',
  motionOff = false
}) {
  const nodes = parseCustomNodes(nodesConfig)
  const [selectedId, setSelectedId] = useState(nodes[0].id)
  const selectedNode = nodes.find(n => n.id === selectedId) || nodes[0]

  // Scene 1 refs
  const s1Ref = useRef(null)
  const s1WordRef = useRef(null)
  const s1CopyRef = useRef(null)
  const s1ChipRefs = useRef([])

  // Scene 2 refs
  const s2Ref = useRef(null)
  const s2WordRef = useRef(null)
  const s2CoreRef = useRef(null)
  const s2PulseRef = useRef(null)
  const s2RingOuterRef = useRef(null)
  const s2RingInnerRef = useRef(null)
  const s2LineRefs = useRef([])
  const s2NodeRefs = useRef([])

  // Scene 3 refs
  const s3Ref = useRef(null)
  const s3HeadRef = useRef(null)
  const s3PipeLineRef = useRef(null)
  const s3StepRefs = useRef([])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const applyFinalState = () => {
      if (s1WordRef.current) s1WordRef.current.style.transform = 'translate3d(0, 0, 0)'
      if (s1CopyRef.current) {
        s1CopyRef.current.style.transform = 'none'
        s1CopyRef.current.style.opacity = '1'
      }
      s1ChipRefs.current.forEach((el, i) => {
        if (!el) return
        el.style.transform = `translate3d(-50%, -50%, 0) rotate(${nodes[i].s1.rot}deg)`
        el.style.opacity = '1'
      })
      if (s2WordRef.current) s2WordRef.current.style.transform = 'translate3d(0, 0, 0)'
      if (s2CoreRef.current) {
        s2CoreRef.current.style.transform = 'translate3d(-50%, -50%, 0) scale(1)'
        s2CoreRef.current.style.opacity = '1'
      }
      if (s2PulseRef.current) {
        s2PulseRef.current.style.transform = 'translate3d(-50%, -50%, 0) scale(1)'
        s2PulseRef.current.style.opacity = '0.55'
      }
      if (s2RingOuterRef.current) {
        s2RingOuterRef.current.style.strokeDashoffset = '0'
        s2RingOuterRef.current.style.opacity = '0.75'
      }
      if (s2RingInnerRef.current) {
        s2RingInnerRef.current.style.strokeDashoffset = '0'
        s2RingInnerRef.current.style.opacity = '0.85'
      }
      nodes.forEach((node, idx) => {
        const line = s2LineRefs.current[idx]
        if (line) {
          line.style.strokeDashoffset = '0'
          line.style.opacity = '0.9'
        }
        const el = s2NodeRefs.current[idx]
        if (el) {
          el.style.left = `${((node.to.x / VIEW_W) * 100).toFixed(2)}%`
          el.style.top = `${((node.to.y / VIEW_H) * 100).toFixed(2)}%`
          el.style.opacity = '1'
          el.style.transform = 'translate3d(-50%, -50%, 0) scale(1)'
        }
      })
      if (s3HeadRef.current) {
        s3HeadRef.current.style.transform = 'none'
        s3HeadRef.current.style.opacity = '1'
      }
      if (s3PipeLineRef.current) {
        s3PipeLineRef.current.style.transform = 'scaleX(1)'
      }
      s3StepRefs.current.forEach(el => {
        if (!el) return
        el.style.transform = 'none'
        el.style.opacity = '1'
      })
    }

    const reduced =
      motionOff ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ||
      false

    if (reduced) {
      applyFinalState()
      return
    }

    let rafId = 0

    // 计算某 section 穿过视口时的进度：0（顶边刚进底）→ 0.5（居中）→ 1（底边刚离顶）
    const sectionProgress = (el, vh) => {
      const rect = el.getBoundingClientRect()
      const total = Math.max(1, vh + rect.height)
      return clamp01((vh - rect.top) / total)
    }

    const measure = () => {
      rafId = 0
      const vh = window.innerHeight || 900
      const vw = window.innerWidth || 1440
      const isCompact = vw < 768

      // --- 镜头 1：痛点撕裂（0.08–0.36 进场，0.36–0.62 居中稳稳停留，0.62–0.96 离开时才飞散） ---
      if (s1Ref.current) {
        const p = sectionProgress(s1Ref.current, vh)
        const enterT = easeOutCubic(clamp01((p - 0.08) / 0.28))
        const exitT = clamp01((p - 0.62) / 0.34)
        const exitEased = exitT * exitT

        if (s1WordRef.current) {
          const wx = lerp(14, -16, p)
          s1WordRef.current.style.transform = `translate3d(${wx.toFixed(2)}%, 0, 0)`
        }

        if (s1CopyRef.current) {
          // 居中停留期保持平稳可读，离开时再轻盈上移收束
          const cy = lerp(42, 0, enterT) - exitEased * 44
          const cs = lerp(0.95, 1.0, enterT) * lerp(1.0, 0.96, exitEased)
          const co =
            clamp01(enterT * 1.15) * clamp01(1 - Math.max(0, p - 0.74) * 3.2)
          s1CopyRef.current.style.transform = `translate3d(0, ${cy.toFixed(1)}px, 0) scale(${cs.toFixed(3)})`
          s1CopyRef.current.style.opacity = Math.max(0.18, co).toFixed(3)
        }

        const spreadFactor = isCompact ? 0.35 : 1
        s1ChipRefs.current.forEach((el, idx) => {
          if (!el) return
          const node = nodes[idx]
          // 0.36–0.62 之间 exitEased === 0，6 张卡片稳稳留在原位清晰展示，绝不提前飞走
          const distX =
            node.side *
            (lerp(-14, 0, enterT) + exitEased * 42) *
            spreadFactor
          const distY =
            lerp(36, 0, enterT) -
            (p - 0.5) * 18 -
            exitEased * (76 + (idx % 3) * 26)
          const rot = node.s1.rot + node.side * exitEased * 22
          const sc = lerp(0.88, 1.0, enterT) * lerp(1, 0.86, exitEased)
          const op = clamp01(enterT * 1.2) * (1 - exitEased * 0.85)
          el.style.transform = `translate3d(calc(-50% + ${distX.toFixed(1)}vw), calc(-50% + ${distY.toFixed(1)}px), 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`
          el.style.opacity = op.toFixed(3)
        })
      }

      // --- 镜头 2：AI 中心大星系（居中前展开完成，0.46–0.78 稳定满态便于点击） ---
      if (s2Ref.current) {
        const p = sectionProgress(s2Ref.current, vh)
        const expand = easeOutCubic(clamp01((p - 0.06) / 0.4))
        const ringP = easeOutCubic(clamp01((p - 0.1) / 0.36))
        const exitHold = clamp01((p - 0.78) / 0.22)
        const coreScale =
          lerp(0.3, 1.04, easeOutCubic(clamp01((p - 0.04) / 0.38))) *
          lerp(1, 0.92, exitHold)

        if (s2WordRef.current) {
          const wx = lerp(-16, 16, p)
          s2WordRef.current.style.transform = `translate3d(${wx.toFixed(2)}%, 0, 0)`
        }

        if (s2CoreRef.current) {
          const coreOp = clamp01((p - 0.02) / 0.22)
          const coreY = lerp(38, 0, expand) - exitHold * 34
          s2CoreRef.current.style.transform = `translate3d(-50%, calc(-50% + ${coreY.toFixed(1)}px), 0) scale(${coreScale.toFixed(3)})`
          s2CoreRef.current.style.opacity = coreOp.toFixed(3)
        }

        if (s2PulseRef.current) {
          const pulseScale = lerp(0.4, 1.44, expand)
          s2PulseRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${pulseScale.toFixed(3)})`
          s2PulseRef.current.style.opacity = (Math.sin(clamp01(p) * Math.PI) * 0.62).toFixed(3)
        }

        if (s2RingOuterRef.current) {
          s2RingOuterRef.current.style.strokeDashoffset = (1 - ringP).toFixed(3)
          s2RingOuterRef.current.style.opacity = (ringP * 0.72).toFixed(3)
        }
        if (s2RingInnerRef.current) {
          s2RingInnerRef.current.style.strokeDashoffset = (1 - ringP).toFixed(3)
          s2RingInnerRef.current.style.opacity = (ringP * 0.88).toFixed(3)
        }

        nodes.forEach((node, idx) => {
          const line = s2LineRefs.current[idx]
          const lineProg = easeOutCubic(clamp01((p - (0.1 + idx * 0.02)) / 0.3))
          if (line) {
            line.style.strokeDashoffset = (1 - lineProg).toFixed(3)
            line.style.opacity = (lineProg * 0.92).toFixed(3)
          }

          const el = s2NodeRefs.current[idx]
          if (el) {
            const nx = lerp(node.from.x, node.to.x, expand)
            const ny = lerp(node.from.y, node.to.y, expand)
            const sc = lerp(0.58, 1, expand)
            el.style.left = `${((nx / VIEW_W) * 100).toFixed(2)}%`
            el.style.top = `${((ny / VIEW_H) * 100).toFixed(2)}%`
            el.style.opacity = clamp01((p - 0.04) / 0.22).toFixed(3)
            el.style.transform = `translate3d(-50%, -50%, 0) scale(${sc.toFixed(3)})`
          }
        })
      }

      // --- 镜头 3：你只掌舵 + 4 步流水线（到中心 p=0.49 即全部落位） ---
      if (s3Ref.current) {
        const p = sectionProgress(s3Ref.current, vh)
        const headP = easeOutCubic(clamp01((p - 0.04) / 0.3))
        if (s3HeadRef.current) {
          const hy = lerp(52, 0, headP)
          const hs = lerp(0.94, 1, headP)
          s3HeadRef.current.style.transform = `translate3d(0, ${hy.toFixed(1)}px, 0) scale(${hs.toFixed(3)})`
          s3HeadRef.current.style.opacity = Math.max(0.25, headP).toFixed(3)
        }

        if (s3PipeLineRef.current) {
          const lp = easeOutCubic(clamp01((p - 0.1) / 0.36))
          s3PipeLineRef.current.style.transform = `scaleX(${lp.toFixed(4)})`
        }

        s3StepRefs.current.forEach((el, idx) => {
          if (!el) return
          const stepP = easeOutCubic(clamp01((p - (0.06 + idx * 0.05)) / 0.28))
          const sy = lerp(84 + idx * 12, 0, stepP)
          const ss = lerp(0.92, 1, stepP)
          el.style.transform = `translate3d(0, ${sy.toFixed(1)}px, 0) scale(${ss.toFixed(3)})`
          el.style.opacity = Math.max(0.2, stepP).toFixed(3)
        })
      }
    }

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(measure)
    }

    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motionOff])

  return (
    <section
      id='paradigm'
      className='tangly-cinema'
      aria-label='AI 为中心的新工作方式'
    >
      {/* 镜头 1：痛点撕裂（全宽不锁屏，6 枚大卡片向外侧炸开） */}
      <div ref={s1Ref} className='tangly-cinema-s1'>
        <div
          ref={s1WordRef}
          className='tangly-cinema-watermark'
          aria-hidden='true'
        >
          OLD ERA
        </div>

        <div className='tangly-cinema-chips' aria-hidden='true'>
          {nodes.map((node, idx) => (
            <div
              key={`s1-${node.id}`}
              ref={el => {
                s1ChipRefs.current[idx] = el
              }}
              style={{ top: node.s1.top, left: node.s1.left }}
              className='tangly-chaos-chip'
            >
              <span className='tangly-mono tangly-p-accent-text text-[10px] tracking-widest'>
                {node.tag}
              </span>
              <span className='tangly-serif text-base font-bold sm:text-xl'>
                {node.name}
              </span>
            </div>
          ))}
        </div>

        <div ref={s1CopyRef} className='tangly-p-container relative z-10 text-center'>
          <div className='tangly-p-kicker mx-auto'>
            <span className='tangly-p-kicker-dot' aria-hidden='true' />
            <span>{kicker}</span>
          </div>
          <h2 className='tangly-cinema-title mt-6'>
            过去，人是唯一的瓶颈。
          </h2>
          <p className='tangly-p-muted mx-auto mt-5 max-w-xl text-base leading-8 sm:text-lg'>
            工具再多，也只是等你亲手点击的孤岛。
            代码、内容、设计、运维同时拉扯，注意力很快被撕碎。
          </p>
        </div>
      </div>

      {/* 镜头 2：AI 中心大星系（100vw 全宽展开 + 巨型 AI 核推近） */}
      <div ref={s2Ref} className='tangly-cinema-s2'>
        <div
          ref={s2WordRef}
          className='tangly-cinema-watermark is-accent'
          aria-hidden='true'
        >
          AI-FIRST
        </div>

        <div className='tangly-p-container relative z-10 mb-4 text-center'>
          <div className='tangly-mono tangly-p-accent-text text-xs font-semibold tracking-[0.22em] uppercase'>
            ACT 02 · 奇点切换
          </div>
          <h2 className='tangly-cinema-title mt-3'>
            现在，把 AI 放回中心。
          </h2>
        </div>

        {/* 100vw 无边框全宽星轨舞台 */}
        <div className='tangly-galaxy-stage'>
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            preserveAspectRatio='none'
            className='tangly-galaxy-svg'
            aria-hidden='true'
          >
            <ellipse
              ref={s2RingOuterRef}
              cx={AI_CX}
              cy={AI_CY}
              rx='620'
              ry='228'
              pathLength='1'
              strokeDasharray='1'
              strokeDashoffset='1'
              className='tangly-galaxy-ring'
            />
            <ellipse
              ref={s2RingInnerRef}
              cx={AI_CX}
              cy={AI_CY}
              rx='340'
              ry='168'
              pathLength='1'
              strokeDasharray='1'
              strokeDashoffset='1'
              className='tangly-galaxy-ring is-inner'
            />
            {nodes.map((node, idx) => (
              <path
                key={`ray-${node.id}`}
                ref={el => {
                  s2LineRefs.current[idx] = el
                }}
                d={buildArcPath(AI_CX, AI_CY, node.to.x, node.to.y)}
                pathLength='1'
                strokeDasharray='1'
                strokeDashoffset='1'
                className='tangly-galaxy-ray'
              />
            ))}
          </svg>

          {/* 扩散脉冲环 */}
          <div ref={s2PulseRef} className='tangly-galaxy-pulse' aria-hidden='true' />

          {/* 巨型 AI 核心 */}
          <div ref={s2CoreRef} className='tangly-galaxy-core'>
            <span className='tangly-galaxy-core-label'>AI</span>
            <span className='tangly-galaxy-core-sub'>并发执行中心</span>
          </div>

          {/* 6 个大跨度飞出节点（可点击查看分工） */}
          {nodes.map((node, idx) => (
            <button
              key={node.id}
              type='button'
              ref={el => {
                s2NodeRefs.current[idx] = el
              }}
              onClick={() => setSelectedId(node.id)}
              aria-pressed={selectedId === node.id}
              style={{
                left: `${((node.to.x / VIEW_W) * 100).toFixed(2)}%`,
                top: `${((node.to.y / VIEW_H) * 100).toFixed(2)}%`
              }}
              className={`tangly-galaxy-node ${selectedId === node.id ? 'is-selected' : ''}`}
            >
              <span className='tangly-galaxy-node-dot' aria-hidden='true' />
              <span className='tangly-galaxy-node-name'>{node.name}</span>
              <span className='tangly-galaxy-node-tag tangly-mono'>{node.tag}</span>
            </button>
          ))}
        </div>

        {/* 全宽极简分工条（无臃肿侧边卡） */}
        <div className='tangly-p-container relative z-10 mt-6'>
          <div className='tangly-division-strip'>
            <div className='flex flex-wrap items-center justify-between gap-2 pb-3'>
              <span className='tangly-bento-label'>
                节点分工 · {selectedNode.name}
              </span>
              <span className='tangly-mono tangly-p-muted text-[11px]'>
                点击任意节点切换
              </span>
            </div>
            <div className='grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2'>
              <div>
                <div className='tangly-mono tangly-p-accent-text text-xs font-semibold'>
                  AI 接管
                </div>
                <p className='mt-1.5 text-sm leading-6'>{selectedNode.aiRole}</p>
              </div>
              <div className='tangly-division-human'>
                <div className='tangly-mono tangly-p-muted text-xs font-semibold'>
                  人来拍板
                </div>
                <p className='mt-1.5 text-sm leading-6'>{selectedNode.humanRole}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 镜头 3：你只掌舵 + 4 步全宽流水线大卡片交错飞入 */}
      <div ref={s3Ref} className='tangly-cinema-s3'>
        <div className='tangly-p-container'>
          <div ref={s3HeadRef} className='mx-auto max-w-3xl text-center'>
            <div className='tangly-mono tangly-p-accent-text text-xs font-semibold tracking-[0.22em] uppercase'>
              ACT 03 · 新范式
            </div>
            <h2 className='tangly-cinema-title mt-3'>
              你只掌舵，和验收结果。
            </h2>
            <p className='tangly-p-muted mx-auto mt-4 max-w-xl text-base leading-7'>
              一个人加上 AI 中心流水线，把精力收回真正需要判断的地方。
            </p>
          </div>

          <div className='relative mt-14'>
            <div className='tangly-pipeline-rail' aria-hidden='true'>
              <div ref={s3PipeLineRef} className='tangly-pipeline-fill' />
            </div>
            <div className='grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4'>
              {PIPELINE_STEPS.map((step, idx) => (
                <div
                  key={step.num}
                  ref={el => {
                    s3StepRefs.current[idx] = el
                  }}
                  className='tangly-pipeline-card'
                >
                  <span className='tangly-mono tangly-p-accent-text text-xs font-bold tracking-widest'>
                    STEP {step.num}
                  </span>
                  <h3 className='tangly-serif mt-3 text-xl font-bold'>
                    {step.title}
                  </h3>
                  <p className='tangly-p-muted mt-2.5 text-sm leading-6'>
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
