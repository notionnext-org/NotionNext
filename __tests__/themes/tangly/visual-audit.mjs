/**
 * Tangly 首页全页视觉一致性、几何咬合与动画时机巡检脚本（ego-browser 可复用入口）
 *
 * 运行方式（PowerShell，在本地预览服务已启动后执行）：
 *   ego-browser nodejs -e "await import('file:///E:/Workspace/wt-tangly1024-home-perf/__tests__/themes/tangly/visual-audit.mjs')"
 *
 * 可选自定义（在 import 前挂 globalThis.__TANGLY_AUDIT__）：
 *   - url: 默认 'http://127.0.0.1:3108/?theme=tangly'
 *   - outDir: 默认 'E:/Workspace/wt-tangly1024-home-perf/.tangly-visual-audit'
 *   - captureShots: 默认 true
 *
 * 检查阶段：
 *   1. 桌面浅色（editorial, 1440x900）：逐 section 稳定落位核验 + s1 防提前退场 3 帧采样
 *   2. 桌面暗色（graphite, 1440x900）：重点板块亮度突变 + 双色回归截图
 *   3. 移动端（editorial, 390x844）：溢出 + SVG 咬合 + 重点板块截图
 *
 * 退出码：
 *   - 0：零 error
 *   - 1：检出至少 1 项 error，完整证据写入 <outDir>/audit-report.json
 *
 * 回滚：严格只读浏览器页面、仅写入 outDir，不修改任何源码或业务数据。
 */
const fs = await import('node:fs/promises')
const path = await import('node:path')

const cfg = globalThis.__TANGLY_AUDIT__ || {}
const targetUrl = cfg.url || 'http://127.0.0.1:3108/?theme=tangly'
const outDir =
  cfg.outDir ||
  'E:/Workspace/wt-tangly1024-home-perf/.tangly-visual-audit'
const captureShots = cfg.captureShots !== false

await fs.mkdir(outDir, { recursive: true })

const waitFrames = page =>
  page.evaluate(
    () =>
      new Promise(r =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setTimeout(r, 280))
        )
      )
  )

const runDomAudit = async (page, contextLabel, expectedScheme, activeSection = null) => {
  const report = await page.evaluate(
    ({ scheme, sectionSel }) => {
      const parseColor = str => {
        const m = String(str || '').match(
          /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/
        )
        if (!m) return null
        return {
          r: Number(m[1]),
          g: Number(m[2]),
          b: Number(m[3]),
          a: m[4] === undefined ? 1 : Number(m[4])
        }
      }
      const lum = c => {
        const n = v => {
          const x = v / 255
          return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * n(c.r) + 0.7152 * n(c.g) + 0.0722 * n(c.b)
      }
      const ratio = (a, b) => {
        const l1 = lum(a)
        const l2 = lum(b)
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
      }
      const getEffectiveBg = el => {
        let cur = el
        while (cur && cur.nodeType === 1) {
          const bg = parseColor(getComputedStyle(cur).backgroundColor)
          if (bg && bg.a >= 0.85) return bg
          cur = cur.parentElement
        }
        return scheme === 'dark'
          ? { r: 11, g: 13, b: 17, a: 1 }
          : { r: 247, g: 245, b: 240, a: 1 }
      }

      const issues = []
      const root = document.getElementById('theme-tangly')
      if (!root) {
        return {
          issues: [
            { rule: 'missing-root', severity: 'error', msg: '未找到 #theme-tangly 根节点' }
          ]
        }
      }

      const scope = sectionSel ? document.querySelector(sectionSel) : root
      if (!scope) {
        return { palette: root.getAttribute('data-palette'), checkedText: 0, issues }
      }

      if (document.documentElement.scrollWidth > window.innerWidth + 1) {
        issues.push({
          rule: 'horizontal-overflow',
          severity: 'error',
          msg: `scrollWidth(${document.documentElement.scrollWidth}) > innerWidth(${window.innerWidth})`
        })
      }

      const cardSelectors =
        '.tangly-exp-card, .tangly-bento-card, .tangly-q-card, .tangly-pipeline-card, .tangly-live-card, .tangly-w-row'
      scope.querySelectorAll(cardSelectors).forEach(el => {
        const rect = el.getBoundingClientRect()
        if (rect.width * rect.height < 35000) return
        const cs = getComputedStyle(el)
        const bg = parseColor(cs.backgroundColor)
        if (!bg || bg.a < 0.7) return
        const l = lum(bg)
        if (scheme === 'light' && l < 0.16) {
          issues.push({
            rule: 'luminance-clash',
            severity: 'error',
            msg: `浅色模式下发现突兀深黑卡片 ${el.className} (lum=${l.toFixed(2)}, bg=${cs.backgroundColor})`
          })
        } else if (scheme === 'dark' && l > 0.85) {
          issues.push({
            rule: 'luminance-clash',
            severity: 'error',
            msg: `暗色模式下发现突兀纯白卡片 ${el.className} (lum=${l.toFixed(2)}, bg=${cs.backgroundColor})`
          })
        }
      })

      if (window.innerWidth >= 1024 && sectionSel) {
        const alignMap = {
          '#bento': ['#bento h2', '#bento .tangly-bento-card'],
          '#questions': ['#questions h2', '#questions .tangly-q-card'],
          '#lab': ['#lab h2', '#lab .tangly-exp-card'],
          '#writing': ['#writing h2', '#writing .tangly-w-row'],
          '#contact': ['#contact h2', '#contact .tangly-p-kicker']
        }
        const pair = alignMap[sectionSel]
        if (pair) {
          const h = document.querySelector(pair[0])
          const c = document.querySelector(pair[1])
          if (h && c) {
            const diff = Math.abs(
              h.getBoundingClientRect().left - c.getBoundingClientRect().left
            )
            if (diff > 6) {
              issues.push({
                rule: 'left-align-drift',
                severity: 'error',
                msg: `${sectionSel} 标题与首元素左对齐偏差 ${diff.toFixed(1)}px`
              })
            }
          }
        }
      }

      if (window.innerWidth >= 768 && (!sectionSel || sectionSel === '#lab')) {
        const track = document.querySelector('.tangly-lab-track')
        if (track && track.scrollWidth > track.clientWidth + 20) {
          const fade = document.querySelector('.tangly-lab-fade-right')
          if (!fade || getComputedStyle(fade).display === 'none') {
            issues.push({
              rule: 'rail-hard-clip',
              severity: 'warn',
              msg: '.tangly-lab-track 存在横向溢出但缺少右侧渐隐遮罩'
            })
          }
        }
      }

      if (!sectionSel || sectionSel.includes('paradigm')) {
        const stage = document.querySelector('#paradigm .tangly-galaxy-stage')
        const svg = document.querySelector('#paradigm .tangly-galaxy-svg')
        if (stage && svg) {
          const sRect = svg.getBoundingClientRect()
          const rays = Array.from(svg.querySelectorAll('.tangly-galaxy-ray'))
          const nodes = Array.from(
            stage.querySelectorAll('.tangly-galaxy-node')
          )
          const vb = (svg.getAttribute('viewBox') || '0 0 1440 620')
            .split(/\s+/)
            .map(Number)
          const [vw = 1440, vh = 620] = [vb[2], vb[3]]
          const par = svg.getAttribute('preserveAspectRatio') || 'xMidYMid meet'

          rays.forEach((ray, i) => {
            const node = nodes[i]
            if (!node) return
            const d = ray.getAttribute('d') || ''
            const nums = d.match(/-?[\d.]+/g)?.map(Number)
            if (!nums || nums.length < 2) return
            const endX = nums[nums.length - 2]
            const endY = nums[nums.length - 1]
            let sx = sRect.left + (endX / vw) * sRect.width
            let sy = sRect.top + (endY / vh) * sRect.height
            if (par.includes('meet')) {
              const scale = Math.min(sRect.width / vw, sRect.height / vh)
              const offX = (sRect.width - vw * scale) / 2
              const offY = (sRect.height - vh * scale) / 2
              sx = sRect.left + offX + endX * scale
              sy = sRect.top + offY + endY * scale
            }
            const nRect = node.getBoundingClientRect()
            const nx = nRect.left + nRect.width / 2
            const ny = nRect.top + nRect.height / 2
            const dist = Math.hypot(sx - nx, sy - ny)
            if (dist > 10) {
              issues.push({
                rule: 'svg-node-mismatch',
                severity: 'error',
                msg: `节点 #${i + 1} (${node.textContent?.trim()}) 与星轨连线终点偏离 ${dist.toFixed(1)}px`
              })
            }
          })
        }
      }

      if (document.querySelectorAll('.lazy-image-placeholder').length > 0) {
        issues.push({
          rule: 'lazy-placeholder-stuck',
          severity: 'error',
          msg: '发现残留的 .lazy-image-placeholder 占位图'
        })
      }
      scope.querySelectorAll('img').forEach(img => {
        if (img.complete && img.naturalWidth === 0) {
          issues.push({
            rule: 'broken-image',
            severity: 'error',
            msg: `图片加载失败: ${img.getAttribute('alt') || img.src}`
          })
        }
      })

      let checkedText = 0
      scope
        .querySelectorAll(
          'h1, h2, h3, .tangly-exp-summary, .tangly-p-hero-intro'
        )
        .forEach(el => {
          const cs = getComputedStyle(el)
          if (Number(cs.opacity) < 0.85) return
          const r = el.getBoundingClientRect()
          if (r.width === 0 || r.height === 0) return
          const fg = parseColor(cs.color)
          const bg = getEffectiveBg(el)
          if (!fg || !bg) return
          const cr = ratio(fg, bg)
          const fontSize = parseFloat(cs.fontSize) || 16
          const min = fontSize >= 22 ? 3.0 : 4.5
          checkedText += 1
          if (cr < min) {
            issues.push({
              rule: 'contrast-low',
              severity: 'warn',
              msg: `对比度偏低 ${el.tagName} "${(el.textContent || '').trim().slice(0, 18)}" (${cr.toFixed(2)}:1 < ${min}:1)`
            })
          }
        })

      return {
        palette: root.getAttribute('data-palette'),
        checkedText,
        issues
      }
    },
    { scheme: expectedScheme, sectionSel: activeSection }
  )
  return { context: contextLabel, ...report }
}

const task = await createTaskSpace('tangly visual audit')
const page = task.page('p1')
const results = []
const shots = []

try {
  // === 阶段 1：桌面浅色（editorial, 1440x900）逐 section 落位审计 + 截屏 ===
  await page.cdp('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  })
  await page.goto(targetUrl, { waitUntil: 'load', timeout: 30000 })
  await new Promise(r => setTimeout(r, 1200))
  await page.evaluate(() => {
    document.getElementById('draggableBox')?.remove()
    document.getElementById('sidebar-drawer')?.remove()
    document.querySelector('button[aria-label="配色：纸墨编辑"]')?.click()
  })
  await waitFrames(page)

  for (const [label, sel] of [
    ['hero', '.tangly-p-hero'],
    ['s2', '#paradigm .tangly-cinema-s2'],
    ['bento', '#bento'],
    ['questions', '#questions'],
    ['lab', '#lab'],
    ['writing', '#writing'],
    ['contact', '#contact']
  ]) {
    await page.evaluate(s => {
      document.querySelector(s)?.scrollIntoView({
        behavior: 'instant',
        block: s === '.tangly-p-hero' ? 'start' : 'center'
      })
    }, sel)
    await waitFrames(page)
    results.push(
      await runDomAudit(page, `desktop-editorial-${label}`, 'light', sel)
    )
    if (captureShots) {
      const file = path.join(outDir, `audit-light-${label}.png`)
      await page.screenshot({ path: file })
      shots.push(path.basename(file))
    }
  }

  // === 阶段 1.5：防提前退场时机检查（s1 进场 / 居中 / 离开 3 帧） ===
  const s1Geo = await page.evaluate(() => {
    const el = document.querySelector('#paradigm .tangly-cinema-s1')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { top: window.scrollY + r.top, height: r.height, vh: window.innerHeight }
  })
  if (s1Geo) {
    const timingIssues = []
    const sampleChips = async (yPos, label, shotFile) => {
      await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), Math.max(0, Math.round(yPos)))
      await waitFrames(page)
      const data = await page.evaluate(() =>
        Array.from(document.querySelectorAll('#paradigm .tangly-chaos-chip')).map(
          (el, i) => {
            const r = el.getBoundingClientRect()
            return {
              i,
              cx: Math.round(r.left + r.width / 2),
              op: Number(getComputedStyle(el).opacity),
              inView: r.left + r.width / 2 > 0 && r.left + r.width / 2 < window.innerWidth
            }
          }
        )
      )
      if (captureShots && shotFile) {
        const file = path.join(outDir, shotFile)
        await page.screenshot({ path: file })
        shots.push(path.basename(file))
      }
      return { label, data }
    }

    const total = s1Geo.vh + s1Geo.height
    const pre = await sampleChips(s1Geo.top - s1Geo.vh + total * 0.44, 'pre-center', 'audit-s1-pre.png')
    const mid = await sampleChips(s1Geo.top - s1Geo.vh + total * 0.5, 'center', 'audit-s1-center.png')
    const exit = await sampleChips(s1Geo.top - s1Geo.vh + total * 0.8, 'post-exit', 'audit-s1-exit.png')

    for (const snap of [pre, mid]) {
      snap.data.forEach(c => {
        if (c.op < 0.9 || !c.inView) {
          timingIssues.push({
            rule: 'early-exit',
            severity: 'error',
            msg: `s1 ${snap.label} 节点 #${c.i + 1} 提前退场 (opacity=${c.op.toFixed(2)}, cx=${c.cx})`
          })
        }
      })
    }
    const leftShift = mid.data[0].cx - exit.data[0].cx
    if (leftShift < 80) {
      timingIssues.push({
        rule: 'missing-exit-motion',
        severity: 'error',
        msg: `s1 离开后左侧节点飞出距离不足 (${leftShift}px < 80px)`
      })
    }
    results.push({
      context: 'desktop-s1-timing',
      palette: 'editorial',
      checkedText: 6,
      s1LeftShiftPx: leftShift,
      issues: timingIssues
    })
  }

  // === 阶段 2：桌面暗色（graphite, 1440x900）重点板块回归 ===
  await page.evaluate(async () => {
    document.querySelector('button[aria-label="配色：石墨钛黑"]')?.click()
    await new Promise(r => setTimeout(r, 350))
  })
  for (const [label, sel] of [
    ['s2', '#paradigm .tangly-cinema-s2'],
    ['lab', '#lab'],
    ['writing', '#writing']
  ]) {
    await page.evaluate(s => {
      document.querySelector(s)?.scrollIntoView({ behavior: 'instant', block: 'center' })
    }, sel)
    await waitFrames(page)
    results.push(
      await runDomAudit(page, `desktop-graphite-${label}`, 'dark', sel)
    )
    if (captureShots) {
      const file = path.join(outDir, `audit-dark-${label}.png`)
      await page.screenshot({ path: file })
      shots.push(path.basename(file))
    }
  }

  await page.evaluate(() => {
    document.querySelector('button[aria-label="配色：纸墨编辑"]')?.click()
    window.localStorage.removeItem('tangly-palette')
  })

  // === 阶段 3：移动端（editorial, 390x844）重点板块回归 ===
  await page.cdp('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  })
  await page.goto(targetUrl, { waitUntil: 'load', timeout: 30000 })
  await new Promise(r => setTimeout(r, 900))
  await page.evaluate(() => {
    document.getElementById('draggableBox')?.remove()
    document.getElementById('sidebar-drawer')?.remove()
  })
  for (const [label, sel] of [
    ['s2', '#paradigm .tangly-cinema-s2'],
    ['lab', '#lab']
  ]) {
    await page.evaluate(s => {
      document.querySelector(s)?.scrollIntoView({ behavior: 'instant', block: 'center' })
    }, sel)
    await waitFrames(page)
    results.push(
      await runDomAudit(page, `mobile-editorial-${label}`, 'light', sel)
    )
    if (captureShots) {
      const file = path.join(outDir, `audit-mobile-${label}.png`)
      await page.screenshot({ path: file })
      shots.push(path.basename(file))
    }
  }

  const allIssues = results.flatMap(r =>
    r.issues.map(iss => ({ context: r.context, ...iss }))
  )
  const errors = allIssues.filter(i => i.severity === 'error')
  const warns = allIssues.filter(i => i.severity === 'warn')
  const summary = {
    url: targetUrl,
    contextsChecked: results.length,
    errorCount: errors.length,
    warnCount: warns.length,
    shots,
    issues: allIssues
  }
  await fs.writeFile(
    path.join(outDir, 'audit-report.json'),
    JSON.stringify({ summary, results }, null, 2),
    'utf8'
  )
  console.log(JSON.stringify(summary, null, 2))
  if (errors.length > 0) {
    process.exitCode = 1
  }
} finally {
  await task.finish({ keep: [] })
}
