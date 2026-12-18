#!/usr/bin/env node
/**
 * End-to-end verification script for blog.tangly1024.com magzine redesign.
 * Uses local `next start` + headless Chrome CDP (no external playwright dependency).
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 3099
const BASE_URL = `http://127.0.0.1:${PORT}`
const CDP_PORT = 9229

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    if (!line || line.trim().startsWith('#')) continue
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!match) continue
    const key = match[1]
    let val = match[2].trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

async function waitForHttp(url, timeoutMs = 45000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return true
    } catch {}
    await new Promise(r => setTimeout(r, 500))
  }
  throw new Error(`Timeout waiting for ${url}`)
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl)
    this.id = 0
    this.pending = new Map()
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
    this.ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)))
        else resolve(msg.result)
      }
    })
  }

  send(method, params = {}) {
    const id = ++this.id
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async evalJs(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    })
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'JS eval error')
    }
    return res.result?.value
  }

  async navigate(url) {
    await this.send('Page.navigate', { url })
    await new Promise(r => setTimeout(r, 1800))
  }

  async setViewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile
    })
    await new Promise(r => setTimeout(r, 400))
  }

  async screenshot(outPath, fullPage = false, mirrorDir = null) {
    const { data } = await this.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: fullPage
    })
    const buf = Buffer.from(data, 'base64')
    if (buf.length === 0) {
      throw new Error(`Empty screenshot buffer for ${outPath}`)
    }
    fs.writeFileSync(outPath, buf)
    if (mirrorDir) {
      fs.mkdirSync(mirrorDir, { recursive: true })
      fs.copyFileSync(outPath, path.join(mirrorDir, path.basename(outPath)))
    }
  }

  close() {
    try {
      this.ws.close()
    } catch {}
  }
}

async function main() {
  const rootDir = process.cwd()
  loadEnvFile(path.join(rootDir, '.env.local'))
  loadEnvFile(path.join(rootDir, '.env.copilot.local'))

  const mirrorIdx = process.argv.indexOf('--mirror-dir')
  const mirrorDir = mirrorIdx !== -1 && process.argv[mirrorIdx + 1]
    ? path.resolve(process.argv[mirrorIdx + 1])
    : null

  const outDir = path.join(rootDir, 'output')
  fs.mkdirSync(outDir, { recursive: true })

  // Find latest snapshot for Assertion 2
  const backupDir = path.join(rootDir, '.backup')
  const snapFile = fs
    .readdirSync(backupDir)
    .filter(f => f.startsWith('notion-taxonomy-snapshot-') && f.endsWith('.json'))
    .sort()
    .pop()
  const snapshot = JSON.parse(fs.readFileSync(path.join(backupDir, snapFile), 'utf8'))

  console.log('Starting next start on port', PORT)
  const nextProc = spawn(
    process.execPath,
    [path.join(rootDir, 'node_modules/next/dist/bin/next'), 'start', '-p', String(PORT)],
    {
      cwd: rootDir,
      env: { ...process.env },
      stdio: ['ignore', 'pipe', 'pipe']
    }
  )

  const userDataDir = path.join(rootDir, '.tmp-chrome-verify')
  fs.mkdirSync(userDataDir, { recursive: true })
  let chromeProc = null
  let cdp = null

  try {
    await waitForHttp(`${BASE_URL}/`, 45000)
    console.log('Next.js server ready.')

    chromeProc = spawn(
      CHROME_PATH,
      [
        '--headless=new',
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${userDataDir}`,
        '--no-sandbox',
        '--disable-gpu',
        '--hide-scrollbars',
        'about:blank'
      ],
      { stdio: 'ignore' }
    )

    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/version`, 20000)
    const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json()
    const pageTarget = targets.find(t => t.type === 'page')
    cdp = new CdpClient(pageTarget.webSocketDebuggerUrl)
    await cdp.connect()
    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('DOM.enable')

    // === 1440x900 Desktop Light ===
    await cdp.setViewport(1440, 900, false)
    await cdp.navigate(`${BASE_URL}/`)
    await cdp.evalJs(`document.documentElement.classList.remove('dark'); localStorage.setItem('darkMode', 'false');`)
    await new Promise(r => setTimeout(r, 500))
    await cdp.screenshot(path.join(outDir, 'magzine-desktop-light.png'), false, mirrorDir)

    const homeDesktop = await cdp.evalJs(`(() => {
      const rootEl = document.getElementById('theme-editorial') || document.getElementById('main') || document.body;
      const mainBg = getComputedStyle(rootEl).backgroundColor;
      const cmdBar = document.querySelector('[data-testid="tc-hero-command-bar"]');
      const cmdHeight = cmdBar ? cmdBar.getBoundingClientRect().height : 0;
      const islandCount = document.querySelectorAll('[data-testid="tc-dynamic-island"]').length;
      const latestGrid = document.querySelector('[data-testid="editorial-latest-grid"]');
      const bento = document.querySelector('[data-testid="editorial-columns-bento"]');
      const archiveBanner = document.querySelector('[data-testid="editorial-archive-banner"]');
      const navLinks = Array.from(document.querySelectorAll('header nav a')).map(a => a.textContent.trim()).filter(Boolean);
      const bentoHeadings = bento ? Array.from(bento.querySelectorAll('h4')).map(h => h.textContent.trim()) : [];
      return {
        mainBg,
        cmdHeight: Math.round(cmdHeight),
        islandCount,
        hasLatestGrid: Boolean(latestGrid),
        hasBento: Boolean(bento),
        bentoHeadings,
        hasArchiveBanner: Boolean(archiveBanner),
        firstNavItem: navLinks[0] || '',
        navLinks: navLinks.slice(0, 8),
        hasTechToolSectionHeading: bentoHeadings.some(h => /技术工具|技术归档/.test(h)),
        hasFriendLinkInNav: navLinks.slice(0, 6).some(t => t.includes('友情链接'))
      };
    })()`)

    // === 1440x900 Desktop Dark ===
    await cdp.evalJs(`document.documentElement.classList.add('dark'); localStorage.setItem('darkMode', 'true');`)
    await new Promise(r => setTimeout(r, 500))
    await cdp.screenshot(path.join(outDir, 'magzine-desktop-dark.png'), false, mirrorDir)
    const darkBg = await cdp.evalJs(`getComputedStyle(document.getElementById('theme-editorial') || document.body).backgroundColor`)

    // === 390x844 Mobile Light ===
    await cdp.evalJs(`document.documentElement.classList.remove('dark'); localStorage.setItem('darkMode', 'false');`)
    await cdp.setViewport(390, 844, true)
    await new Promise(r => setTimeout(r, 500))
    await cdp.screenshot(path.join(outDir, 'magzine-mobile-light.png'), false, mirrorDir)
    const mobileOverflow = await cdp.evalJs(`document.documentElement.scrollWidth > window.innerWidth`)

    // === Assertion 2: 5 random historical slugs (200 OK) + aged notice ===
    const oldTechPosts = snapshot.pages.filter(
      p => p.type === 'Post' && p.status === 'Published' && p.category === '技术工具' && p.slug && p.date && p.date < '2024-11-01'
    )
    const oldHumanPosts = snapshot.pages.filter(
      p => p.type === 'Post' && p.status === 'Published' && (p.category === '个人成长' || p.category === '随笔') && p.slug
    )
    const samplePosts = [...oldTechPosts.slice(0, 3), ...oldHumanPosts.slice(0, 2)]
    const slugResults = []
    for (const p of samplePosts) {
      const url = `${BASE_URL}/article/${p.slug.replace(/^\/+/, '')}`
      const res = await fetch(url)
      slugResults.push({ slug: p.slug, oldCategory: p.category, status: res.status })
    }

    // Check aged notice on first old tech post
    await cdp.setViewport(1440, 900, false)
    await cdp.navigate(`${BASE_URL}/article/${oldTechPosts[0].slug.replace(/^\/+/, '')}`)
    const agedNoticeText = await cdp.evalJs(`(() => {
      const el = document.querySelector('[data-testid="aged-post-notice"]');
      return el ? el.innerText.trim() : null;
    })()`)

    // === Assertion 4: ?theme=hexo canonical & noindex ===
    await cdp.navigate(`${BASE_URL}/?theme=hexo`)
    const seoCheck = await cdp.evalJs(`(() => {
      const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
      const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
      return { canonical, robots };
    })()`)

    const assertions = {
      assertion1_no_obsolete_on_home:
        !homeDesktop.hasTechToolSectionHeading &&
        homeDesktop.hasLatestGrid &&
        homeDesktop.hasBento &&
        homeDesktop.bentoHeadings.length === 4 &&
        homeDesktop.hasArchiveBanner,
      assertion2_zero_broken_links_and_aged_notice:
        slugResults.length === 5 &&
        slugResults.every(r => r.status === 200) &&
        Boolean(agedNoticeText && agedNoticeText.includes('时效提示')),
      assertion3_visual_skeleton_and_copilot_dedup:
        homeDesktop.mainBg !== 'rgb(255, 255, 255)' &&
        homeDesktop.cmdHeight > 0 &&
        homeDesktop.cmdHeight <= 85 &&
        homeDesktop.islandCount === 0 &&
        !homeDesktop.hasFriendLinkInNav,
      assertion4_theme_param_canonical_noindex:
        !seoCheck.canonical.includes('theme=') &&
        seoCheck.robots.includes('noindex') &&
        seoCheck.robots.includes('follow'),
      assertion5_mobile_and_dark_mode:
        !mobileOverflow && darkBg !== 'rgb(255, 255, 255)' && darkBg !== homeDesktop.mainBg
    }

    console.log(
      JSON.stringify(
        {
          assertions,
          homeDesktop,
          darkBg,
          mobileOverflow,
          slugResults,
          agedNoticeText,
          seoCheck
        },
        null,
        2
      )
    )

    if (!Object.values(assertions).every(Boolean)) {
      process.exitCode = 1
    }
  } finally {
    if (cdp) cdp.close()
    if (chromeProc) chromeProc.kill('SIGKILL')
    nextProc.kill('SIGKILL')
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true })
    } catch {}
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
