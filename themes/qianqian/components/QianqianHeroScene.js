import { useEffect, useRef } from 'react'

const THEME = {
    jade: '#2f5c56',
    jadeSoft: '#6fa59b',
    mint: '#c2ddd4',
    coral: '#b86a5b',
    coralHot: '#e49b83',
    gold: '#e3bd73',
    aqua: '#78c9c2',
    ink: '#203832',
    paper: '#f8f4ec'
}

/**
 * 商业官网式动态场景。
 * 用 canvas 做稳定的 3D-like 轨道与节点，避免首屏依赖外部 WebGL/CDN。
 */
export default function QianqianHeroScene() {
    const canvasRef = useRef(null)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext('2d')
        if (!ctx) return
        let frameId = 0
        let width = 0
        let height = 0
        const pointer = { x: 0, y: 0 }
        const start = performance.now()

        const nodes = [
            { x: 0.52, y: 0.28, r: 7, label: 'AI Product', speed: 0.9, color: THEME.jade },
            { x: 0.66, y: 0.42, r: 9, label: 'Community', speed: 1.1, color: THEME.coralHot },
            { x: 0.57, y: 0.62, r: 6, label: 'Workflow', speed: 1.25, color: THEME.aqua },
            { x: 0.76, y: 0.68, r: 7, label: 'Open Systems', speed: 0.82, color: THEME.gold },
            { x: 0.43, y: 0.58, r: 6, label: 'Writing', speed: 1.05, color: THEME.jadeSoft },
            { x: 0.72, y: 0.24, r: 5, label: 'Archive', speed: 0.72, color: '#7da7d9' }
        ]

        const particles = Array.from({ length: 220 }, () => ({
            a: Math.random() * Math.PI * 2,
            d: 90 + Math.random() * 310,
            y: Math.random(),
            s: 0.2 + Math.random() * 0.65
        }))

        const resize = () => {
            const scale = Math.min(window.devicePixelRatio || 1, 2)
            width = canvas.clientWidth || window.innerWidth
            height = canvas.clientHeight || window.innerHeight
            canvas.width = width * scale
            canvas.height = height * scale
            ctx.setTransform(scale, 0, 0, scale, 0, 0)
        }

        const handlePointerMove = event => {
            pointer.x = (event.clientX / window.innerWidth - 0.5) * 2
            pointer.y = (event.clientY / window.innerHeight - 0.5) * 2
        }

        const drawMobileAtmosphere = (time, cx, cy, radius) => {
            const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 2.1)
            glow.addColorStop(0, 'rgba(255,253,247,0.68)')
            glow.addColorStop(0.18, 'rgba(228,155,131,0.28)')
            glow.addColorStop(0.42, 'rgba(120,201,194,0.2)')
            glow.addColorStop(1, 'rgba(248,244,236,0)')
            ctx.fillStyle = glow
            ctx.beginPath()
            ctx.arc(cx, cy, radius * 2.1, 0, Math.PI * 2)
            ctx.fill()

            const ribbons = [
                { color: '47,92,86', y: 0.58, amp: 18, alpha: 0.16 },
                { color: '184,106,91', y: 0.64, amp: 26, alpha: 0.2 },
                { color: '227,189,115', y: 0.71, amp: 22, alpha: 0.16 },
                { color: '120,201,194', y: 0.78, amp: 16, alpha: 0.14 }
            ]

            ribbons.forEach((ribbon, index) => {
                ctx.strokeStyle = `rgba(${ribbon.color},${ribbon.alpha})`
                ctx.lineWidth = 1.4
                ctx.beginPath()
                for (let x = -20; x <= width + 20; x += 18) {
                    const y =
                        height * ribbon.y +
                        Math.sin(x * 0.015 + time * 0.0009 + index) * ribbon.amp
                    if (x === -20) ctx.moveTo(x, y)
                    else ctx.lineTo(x, y)
                }
                ctx.stroke()
            })

            for (let i = 0; i < 36; i += 1) {
                const angle = time * 0.00018 + i * 0.74
                const distance = radius * (0.38 + (i % 7) * 0.12)
                const x = cx + Math.cos(angle) * distance
                const y = cy + Math.sin(angle * 0.75) * distance * 0.48
                ctx.fillStyle =
                    i % 4 === 0 ? 'rgba(184,106,91,0.28)' : 'rgba(47,92,86,0.22)'
                ctx.beginPath()
                ctx.arc(x, y, i % 5 === 0 ? 2.2 : 1.4, 0, Math.PI * 2)
                ctx.fill()
            }

            ctx.save()
            ctx.translate(cx, cy)
            ctx.rotate(time * 0.00018)
            ctx.strokeStyle = 'rgba(184,106,91,0.26)'
            ctx.lineWidth = 1.2
            ctx.beginPath()
            ctx.roundRect(-radius * 0.26, -radius * 0.18, radius * 0.52, radius * 0.36, 18)
            ctx.stroke()
            ctx.restore()
        }

        const draw = now => {
            const time = now - start
            const isMobile = width < 768
            const cx = width * (isMobile ? 0.7 : 0.67) + pointer.x * 18
            const cy = height * (isMobile ? 0.58 : 0.46) + pointer.y * 18
            const radius = Math.min(width, height) * (isMobile ? 0.34 : 0.35)

            ctx.clearRect(0, 0, width, height)
            ctx.globalCompositeOperation = 'source-over'

            if (isMobile) {
                drawMobileAtmosphere(time, cx, cy, radius)
                frameId = requestAnimationFrame(draw)
                return
            }

            const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.6)
            glow.addColorStop(0, 'rgba(228,155,131,0.62)')
            glow.addColorStop(0.25, 'rgba(120,201,194,0.42)')
            glow.addColorStop(0.54, 'rgba(194,221,212,0.22)')
            glow.addColorStop(1, 'rgba(248,244,236,0)')
            ctx.fillStyle = glow
            ctx.beginPath()
            ctx.arc(cx, cy, radius * 1.6, 0, Math.PI * 2)
            ctx.fill()

            const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.44)
            coreGlow.addColorStop(0, 'rgba(255,253,247,0.86)')
            coreGlow.addColorStop(0.25, 'rgba(227,189,115,0.5)')
            coreGlow.addColorStop(0.52, 'rgba(228,155,131,0.34)')
            coreGlow.addColorStop(1, 'rgba(120,201,194,0)')
            ctx.fillStyle = coreGlow
            ctx.beginPath()
            ctx.arc(cx, cy, radius * 0.44, 0, Math.PI * 2)
            ctx.fill()

            const ringColors = ['47,92,86', '120,201,194', '184,106,91', '227,189,115']
            for (let i = 0; i < 7; i += 1) {
                ctx.save()
                ctx.translate(cx, cy)
                ctx.rotate(time * 0.00008 * (i + 1))
                ctx.scale(1, 0.36 + i * 0.055)
                ctx.strokeStyle = `rgba(${ringColors[i % ringColors.length]},${0.16 + i * 0.024})`
                ctx.lineWidth = i % 2 === 0 ? 1.4 : 1
                ctx.beginPath()
                ctx.arc(0, 0, radius * (0.52 + i * 0.105), 0, Math.PI * 2)
                ctx.stroke()
                ctx.restore()
            }

            particles.forEach((particle, index) => {
                const angle = particle.a + time * 0.00012 * particle.s
                const x = cx + Math.cos(angle) * particle.d
                const y = cy + (particle.y - 0.5) * radius * 1.7 + Math.sin(angle * 1.4) * 20
                ctx.fillStyle =
                    index % 5 === 0 ? 'rgba(227,189,115,0.62)' : 'rgba(47,92,86,0.38)'
                ctx.fillRect(x, y, 1.4, 1.4)
            })

            const points = nodes.map((node, index) => {
                const orbit = time * 0.00018 * node.speed + index
                return {
                    ...node,
                    px: cx + (node.x - 0.62) * width * 0.56 + Math.sin(orbit) * 20,
                    py: cy + (node.y - 0.48) * height * 0.6 + Math.cos(orbit * 0.9) * 16
                }
            })

            const links = [[0, 1], [1, 2], [2, 3], [3, 5], [5, 0], [4, 0], [4, 2], [1, 3]]
            links.forEach(([a, b], index) => {
                const from = points[a]
                const to = points[b]
                ctx.strokeStyle =
                    index % 3 === 0
                        ? `rgba(184,106,91,${0.28 + Math.sin(time * 0.001 + index) * 0.06})`
                        : `rgba(47,92,86,${0.22 + Math.sin(time * 0.001 + index) * 0.05})`
                ctx.lineWidth = index % 3 === 0 ? 1.6 : 1.2
                ctx.beginPath()
                ctx.moveTo(from.px, from.py)
                ctx.lineTo(to.px, to.py)
                ctx.stroke()
            })

            points.forEach((point, index) => {
                const pulse = 1 + Math.sin(time * 0.002 + index) * 0.22
                ctx.fillStyle =
                    index === 1
                        ? 'rgba(228,155,131,0.26)'
                        : index === 3
                          ? 'rgba(227,189,115,0.24)'
                          : 'rgba(111,165,155,0.2)'
                ctx.beginPath()
                ctx.arc(point.px, point.py, point.r * 4.8 * pulse, 0, Math.PI * 2)
                ctx.fill()
                ctx.fillStyle = point.color
                ctx.beginPath()
                ctx.arc(point.px, point.py, point.r * 1.18 * pulse, 0, Math.PI * 2)
                ctx.fill()

                if (!isMobile) {
                    ctx.fillStyle = 'rgba(32,56,50,0.52)'
                    ctx.font =
                        '12px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
                    ctx.fillText(point.label, point.px + 16, point.py + 4)
                }
            })

            ctx.save()
            ctx.translate(cx, cy)
            ctx.rotate(time * 0.00022)
            ctx.strokeStyle = 'rgba(184,106,91,0.68)'
            ctx.lineWidth = 2
            ctx.beginPath()
            for (let i = 0; i <= 6; i += 1) {
                const angle = (Math.PI * 2 * i) / 6
                const x = Math.cos(angle) * radius * 0.2
                const y = Math.sin(angle) * radius * 0.2
                if (i === 0) ctx.moveTo(x, y)
                else ctx.lineTo(x, y)
            }
            ctx.stroke()
            ctx.restore()

            frameId = requestAnimationFrame(draw)
        }

        resize()
        window.addEventListener('resize', resize)
        window.addEventListener('pointermove', handlePointerMove, { passive: true })
        frameId = requestAnimationFrame(draw)

        return () => {
            cancelAnimationFrame(frameId)
            window.removeEventListener('resize', resize)
            window.removeEventListener('pointermove', handlePointerMove)
        }
    }, [])

    return <canvas ref={canvasRef} className='qianqian-hero-scene' aria-hidden='true' />
}
