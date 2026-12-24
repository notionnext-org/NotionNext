import { themeConsoleStyle } from '@/lib/themeConsoleStyle'
import CONFIG from './config'
import { buildPaletteCss } from './palettes'

/**
 * Tangly 主题全局样式（支持 4 套成熟浅/深配色预设）
 */
const Style = ({ accentOverride = '' }) => (
  <style jsx global>{`
    ${themeConsoleStyle('tangly', CONFIG)}
    ${buildPaletteCss()}

    :root:has(#theme-tangly[data-palette='editorial']),
    :root:has(#theme-tangly[data-palette='swiss']) {
      color-scheme: light;
    }

    :root:has(#theme-tangly[data-palette='graphite']),
    :root:has(#theme-tangly[data-palette='forest']) {
      color-scheme: dark;
    }

    #theme-tangly {
      --tangly-accent: ${accentOverride || 'var(--p-accent, var(--tangly-console-primary))'};
      --tangly-accent-soft: color-mix(
        in srgb,
        var(--tangly-accent) 11%,
        transparent
      );
      --tangly-accent-glow: color-mix(
        in srgb,
        var(--tangly-accent) 20%,
        transparent
      );
      --tangly-hairline: var(--tangly-console-border);
      --tangly-container: 70rem; /* 1120px */
      --tangly-prose: 45rem; /* 720px */
      --tangly-serif: 'Noto Serif SC', 'Songti SC', 'STSong', Georgia, serif;
      --tangly-mono:
        ui-monospace, 'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas,
        monospace;
      --tangly-sans:
        -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
        'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', sans-serif;
      background: var(--tangly-console-bg);
      color: var(--tangly-console-text);
      font-family: var(--tangly-sans);
      -webkit-font-smoothing: antialiased;
    }

    #theme-tangly .tangly-serif {
      font-family: var(--tangly-serif);
    }

    #theme-tangly .tangly-mono {
      font-family: var(--tangly-mono);
      font-variant-numeric: tabular-nums;
    }

    #theme-tangly .tangly-container {
      margin-left: auto;
      margin-right: auto;
      max-width: var(--tangly-container);
      padding-left: clamp(1.25rem, 4vw, 2rem);
      padding-right: clamp(1.25rem, 4vw, 2rem);
    }

    #theme-tangly .tangly-prose {
      margin-left: auto;
      margin-right: auto;
      max-width: var(--tangly-prose);
      padding-left: clamp(1.25rem, 4vw, 2rem);
      padding-right: clamp(1.25rem, 4vw, 2rem);
    }

    #theme-tangly .tangly-muted {
      color: var(--tangly-console-text-secondary);
    }

    /* 顶栏（使用高不透明度实底替代 backdrop-filter，避免滚动回读合成掉帧） */
    #theme-tangly .tangly-header {
      position: sticky;
      top: var(--tangly-matrix-bar-offset, 0px);
      z-index: 30;
      background: var(--tangly-console-bg);
      border-bottom: 1px solid var(--tangly-hairline);
    }

    /* 首页透明覆盖顶栏（随当前配色预设自动切换深/浅字与实底） */
    #theme-tangly .tangly-header.is-overlay {
      position: fixed;
      top: var(--tangly-matrix-bar-offset, 0px);
      left: 0;
      right: 0;
      z-index: 40;
      background: transparent;
      border-bottom: 1px solid transparent;
      color: var(--p-text, var(--tangly-console-text));
      transition:
        background-color 200ms ease,
        border-color 200ms ease,
        color 200ms ease;
    }

    #theme-tangly .tangly-header.is-overlay.is-scrolled {
      background: var(--p-bg, var(--tangly-console-bg));
      border-bottom-color: var(--p-line, var(--tangly-hairline));
    }

    #theme-tangly .tangly-header.is-overlay a,
    #theme-tangly .tangly-header.is-overlay .tangly-nav-link {
      color: var(--p-muted, var(--tangly-console-text-secondary));
    }

    #theme-tangly .tangly-header.is-overlay a:hover,
    #theme-tangly .tangly-header.is-overlay .tangly-nav-link:hover,
    #theme-tangly .tangly-header.is-overlay .tangly-brand-name {
      color: var(--p-text, var(--tangly-console-text));
    }

    #theme-tangly .tangly-header.is-overlay .tangly-status-pill {
      background: var(--p-accent-soft, rgba(30, 58, 95, 0.08));
      border-color: var(--p-accent-border, var(--tangly-hairline));
      color: var(--p-accent-text, var(--tangly-console-text));
    }

    #theme-tangly .tangly-header.is-overlay .tangly-status-dot {
      background: var(--p-accent, var(--tangly-accent));
    }

    /* 顶栏 4 色快速切换圆点 */
    #theme-tangly .tangly-palette-dots {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.22rem 0.42rem;
      border-radius: 9999px;
      border: 1px solid var(--p-line, var(--tangly-hairline));
      background: var(--p-surface, var(--tangly-console-card));
    }

    #theme-tangly .tangly-palette-dot {
      position: relative;
      width: 0.9rem;
      height: 0.9rem;
      border-radius: 9999px;
      border: 1px solid rgba(128, 128, 128, 0.4);
      cursor: pointer;
      padding: 0;
      transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1);
    }

    #theme-tangly .tangly-palette-dot:hover {
      transform: scale(1.18);
    }

    #theme-tangly .tangly-palette-dot.is-active {
      outline: 2px solid var(--p-accent, var(--tangly-accent));
      outline-offset: 2px;
    }

    #theme-tangly .tangly-nav-link {
      color: var(--tangly-console-text-secondary);
      transition: color 0.16s ease;
    }

    #theme-tangly .tangly-nav-link:hover {
      color: var(--tangly-accent);
    }

    #theme-tangly .tangly-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      border: 1px solid var(--tangly-hairline);
      border-radius: 9999px;
      padding: 0.2rem 0.7rem;
      font-family: var(--tangly-mono);
      font-size: 0.72rem;
      color: var(--tangly-console-text-secondary);
      background: var(--tangly-console-card);
      white-space: nowrap;
    }

    #theme-tangly .tangly-status-dot {
      width: 0.42rem;
      height: 0.42rem;
      border-radius: 9999px;
      background: var(--tangly-accent);
    }

    @media (max-width: 719px) {
      #theme-tangly .tangly-status-pill {
        display: none;
      }
    }

    #theme-tangly .tangly-icon-btn {
      display: inline-flex;
      height: 2.25rem;
      width: 2.25rem;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--tangly-hairline);
      border-radius: 0.5rem;
      color: var(--tangly-console-text-secondary);
      background: var(--tangly-console-card);
      transition:
        border-color 0.16s ease,
        color 0.16s ease;
    }

    #theme-tangly .tangly-icon-btn:hover {
      border-color: var(--tangly-accent);
      color: var(--tangly-accent);
    }

    /* 首屏 */
    #theme-tangly .tangly-hero {
      padding-top: clamp(3rem, 7vw, 5.5rem);
      padding-bottom: clamp(3rem, 6vw, 4.75rem);
      border-bottom: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .tangly-kicker {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      font-family: var(--tangly-mono);
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--tangly-console-text-secondary);
    }

    #theme-tangly .tangly-kicker-box {
      display: inline-block;
      width: 0.5rem;
      height: 0.5rem;
      background: var(--tangly-accent);
      flex-shrink: 0;
    }

    #theme-tangly .tangly-hero-title {
      font-family: var(--tangly-serif);
      font-size: clamp(2.75rem, 6.5vw, 5.25rem);
      line-height: 1.06;
      letter-spacing: -0.025em;
      font-weight: 700;
      color: var(--tangly-console-text);
    }

    #theme-tangly .tangly-hero-tagline {
      font-size: clamp(1.15rem, 2.2vw, 1.55rem);
      line-height: 1.5;
      font-weight: 500;
      color: var(--tangly-console-text);
    }

    /* 实验日志面板（Hero 右侧） */
    #theme-tangly .tangly-lab-wrap {
      position: relative;
      isolation: isolate;
    }

    #theme-tangly .tangly-lab-wrap::before {
      content: '';
      position: absolute;
      inset: -12px 10px 10px -12px;
      z-index: -1;
      border-radius: 1.25rem;
      background: radial-gradient(
        circle at 75% 20%,
        var(--tangly-accent-glow),
        transparent 68%
      );
      pointer-events: none;
    }

    #theme-tangly .tangly-lab-panel {
      border: 1px solid var(--tangly-hairline);
      border-radius: 1rem;
      background-color: var(--tangly-console-card);
      background-image: radial-gradient(
        color-mix(in srgb, var(--tangly-console-text) 14%, transparent) 1px,
        transparent 1px
      );
      background-size: 16px 16px;
      overflow: hidden;
    }

    #theme-tangly .tangly-lab-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.85rem 1.25rem;
      border-bottom: 1px solid var(--tangly-hairline);
      background: color-mix(in srgb, var(--tangly-console-card) 92%, transparent);
    }

    #theme-tangly .tangly-lab-item {
      display: flex;
      align-items: baseline;
      gap: 0.85rem;
      padding: 0.9rem 1.25rem;
      border-bottom: 1px solid var(--tangly-hairline);
      background: color-mix(in srgb, var(--tangly-console-card) 88%, transparent);
      transition: background-color 0.16s ease;
    }

    #theme-tangly .tangly-lab-item:last-child {
      border-bottom: 0;
    }

    #theme-tangly .tangly-lab-item:hover {
      background: var(--tangly-console-card);
    }

    #theme-tangly .tangly-lab-item:hover .tangly-lab-title {
      color: var(--tangly-accent);
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    /* 跑马灯 */
    #theme-tangly .tangly-marquee-band {
      border-bottom: 1px solid var(--tangly-hairline);
      background: var(--tangly-console-card);
      overflow: hidden;
    }

    #theme-tangly .tangly-marquee-track {
      display: flex;
      width: max-content;
      gap: 2rem;
      padding: 0.75rem 0;
      animation: tangly-marquee 32s linear infinite;
    }

    #theme-tangly .tangly-marquee-band:hover .tangly-marquee-track {
      animation-play-state: paused;
    }

    @keyframes tangly-marquee {
      from {
        transform: translateX(0);
      }
      to {
        transform: translateX(-50%);
      }
    }

    /* 按钮：确保浅色白字 / 深色深字高对比度 */
    #theme-tangly .tangly-btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 2.75rem;
      padding: 0 1.25rem;
      border-radius: 0.5rem;
      background: var(--tangly-accent);
      color: #ffffff;
      font-size: 0.875rem;
      font-weight: 600;
      transition:
        opacity 0.16s ease,
        transform 0.16s ease;
    }

    .dark #theme-tangly .tangly-btn-primary {
      color: #0c0c0c;
    }

    #theme-tangly .tangly-btn-primary:hover {
      opacity: 0.9;
      transform: translateY(-1px);
    }

    #theme-tangly .tangly-btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 2.75rem;
      padding: 0 1.25rem;
      border-radius: 0.5rem;
      border: 1px solid var(--tangly-hairline);
      background: var(--tangly-console-card);
      color: var(--tangly-console-text);
      font-size: 0.875rem;
      font-weight: 500;
      transition:
        border-color 0.16s ease,
        color 0.16s ease;
    }

    #theme-tangly .tangly-btn-secondary:hover {
      border-color: var(--tangly-accent);
      color: var(--tangly-accent);
    }

    /* 区块通用 */
    #theme-tangly .tangly-section {
      padding-top: clamp(3rem, 6vw, 4.75rem);
      padding-bottom: clamp(3rem, 6vw, 4.75rem);
      border-bottom: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .tangly-section-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 2.25rem;
    }

    #theme-tangly .tangly-section-index {
      font-family: var(--tangly-mono);
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--tangly-accent);
    }

    #theme-tangly .tangly-section-title {
      font-family: var(--tangly-serif);
      margin-top: 0.45rem;
      font-size: clamp(1.65rem, 3.2vw, 2.25rem);
      line-height: 1.22;
      letter-spacing: -0.02em;
      font-weight: 700;
    }

    /* Bento 卡片 + Spotlight 跟随 */
    #theme-tangly .tangly-bento-card {
      position: relative;
      border: 1px solid var(--tangly-hairline);
      border-radius: 1rem;
      background: var(--tangly-console-card);
      padding: 1.5rem;
      overflow: hidden;
      transition:
        border-color 0.18s ease,
        transform 0.18s ease;
    }

    #theme-tangly .tangly-bento-card::before {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(
        360px circle at var(--mx, 50%) var(--my, 50%),
        var(--tangly-accent-soft),
        transparent 70%
      );
      transition: opacity 0.22s ease;
    }

    #theme-tangly .tangly-bento-card:hover {
      border-color: color-mix(
        in srgb,
        var(--tangly-accent) 45%,
        var(--tangly-hairline)
      );
      transform: translateY(-2px);
    }

    #theme-tangly .tangly-bento-card:hover::before {
      opacity: 1;
    }

    #theme-tangly .tangly-bento-hero-metric {
      font-family: var(--tangly-mono);
      font-size: clamp(2rem, 4vw, 3rem);
      line-height: 1;
      letter-spacing: -0.03em;
      font-weight: 700;
      color: var(--tangly-accent);
    }

    #theme-tangly .tangly-metric-badge {
      display: inline-flex;
      align-items: center;
      border-radius: 0.375rem;
      background: var(--tangly-accent-soft);
      color: var(--tangly-accent);
      padding: 0.2rem 0.6rem;
      font-family: var(--tangly-mono);
      font-size: 0.75rem;
      font-weight: 600;
    }

    /* 正在做：时间线 */
    #theme-tangly .tangly-timeline {
      position: relative;
      display: grid;
      gap: 2rem;
    }

    @media (min-width: 768px) {
      #theme-tangly .tangly-timeline {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 2.25rem;
      }
      #theme-tangly .tangly-timeline::before {
        content: '';
        position: absolute;
        top: 0.95rem;
        left: 0;
        right: 0;
        height: 1px;
        background: var(--tangly-hairline);
      }
    }

    #theme-tangly .tangly-timeline-item {
      position: relative;
      padding-left: 1.5rem;
      border-left: 1px solid var(--tangly-hairline);
    }

    @media (min-width: 768px) {
      #theme-tangly .tangly-timeline-item {
        padding-left: 0;
        border-left: 0;
      }
    }

    #theme-tangly .tangly-timeline-node {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: var(--tangly-console-bg);
      padding-right: 0.75rem;
      font-family: var(--tangly-mono);
      font-size: 0.8125rem;
      font-weight: 700;
      color: var(--tangly-accent);
    }

    #theme-tangly .tangly-timeline-dot {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 9999px;
      background: var(--tangly-accent);
      box-shadow: 0 0 0 4px var(--tangly-accent-soft);
    }

    /* 精选文章行 */
    #theme-tangly .tangly-post-row {
      display: block;
      padding: 1.35rem 0;
      border-top: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .tangly-post-row:last-child {
      border-bottom: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .tangly-post-num {
      font-family: var(--tangly-mono);
      font-size: 1.125rem;
      font-weight: 600;
      color: var(--tangly-console-text-secondary);
      transition: color 0.16s ease;
    }

    #theme-tangly .tangly-post-row:hover .tangly-post-num,
    #theme-tangly .tangly-post-row:hover .tangly-post-title {
      color: var(--tangly-accent);
    }

    #theme-tangly .tangly-post-row:hover .tangly-post-title {
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    #theme-tangly .tangly-post-row:hover .tangly-arrow {
      transform: translate(3px, -3px);
      color: var(--tangly-accent);
    }

    #theme-tangly .tangly-arrow {
      display: inline-block;
      transition:
        transform 0.16s ease,
        color 0.16s ease;
    }

    /* 关于：引语样式 */
    #theme-tangly .tangly-quote {
      border-left: 3px solid var(--tangly-accent);
      padding-left: 1.5rem;
      font-family: var(--tangly-serif);
      font-size: clamp(1.125rem, 2.2vw, 1.45rem);
      line-height: 1.75;
      color: var(--tangly-console-text);
    }

    /* 社交链接 */
    #theme-tangly .tangly-social-link {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      border: 1px solid var(--tangly-hairline);
      border-radius: 0.5rem;
      padding: 0.45rem 0.9rem;
      font-size: 0.8125rem;
      color: var(--tangly-console-text);
      background: var(--tangly-console-card);
      transition:
        border-color 0.16s ease,
        color 0.16s ease;
    }

    #theme-tangly .tangly-social-link:hover {
      border-color: var(--tangly-accent);
      color: var(--tangly-accent);
    }

    /* 文章详情页（暗色电影感实验室阅读体验） */
    #theme-tangly .tangly-read-progress-wrap {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      z-index: 60;
      pointer-events: none;
      background: rgba(255, 255, 255, 0.04);
    }

    #theme-tangly .tangly-read-progress-bar {
      height: 100%;
      width: 100%;
      background: linear-gradient(90deg, #ff5a1f 0%, #ffb347 100%);
      transform-origin: left center;
      transition: transform 0.08s linear;
    }

    #theme-tangly .tangly-article-hero {
      position: relative;
      overflow: hidden;
      border-bottom: 1px solid var(--tangly-hairline);
      padding-top: clamp(3rem, 7vw, 5rem);
      padding-bottom: clamp(2.5rem, 5vw, 4rem);
      background:
        radial-gradient(circle at 18% 15%, rgba(255, 90, 31, 0.16), transparent 48%),
        radial-gradient(circle at 84% 80%, rgba(29, 58, 138, 0.22), transparent 52%),
        var(--tangly-console-bg);
    }

    #theme-tangly .tangly-article-cover {
      position: absolute;
      inset: 0;
      z-index: 0;
      opacity: 0.22;
      pointer-events: none;
    }

    #theme-tangly .tangly-article-cover::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to bottom,
        rgba(7, 7, 10, 0.45) 0%,
        rgba(7, 7, 10, 0.92) 85%,
        #07070a 100%
      );
    }

    #theme-tangly .tangly-article-title {
      font-family: var(--tangly-serif);
      font-size: clamp(2rem, 4.4vw, 3.35rem);
      line-height: 1.18;
      letter-spacing: -0.02em;
      font-weight: 700;
      color: var(--tangly-console-text);
    }

    #theme-tangly .tangly-tag-pill {
      display: inline-flex;
      align-items: center;
      border-radius: 9999px;
      border: 1px solid var(--tangly-hairline);
      background: rgba(255, 255, 255, 0.03);
      padding: 0.2rem 0.7rem;
      font-family: var(--tangly-mono);
      font-size: 0.72rem;
      color: var(--tangly-console-text-secondary);
      transition:
        border-color 0.16s ease,
        color 0.16s ease;
    }

    #theme-tangly .tangly-tag-pill:hover {
      border-color: var(--tangly-accent);
      color: var(--tangly-accent);
    }

    /* 文章双栏容器 */
    #theme-tangly .tangly-article-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 3rem;
      padding-top: clamp(2.5rem, 5vw, 4rem);
      padding-bottom: clamp(3.5rem, 6vw, 5rem);
    }

    @media (min-width: 1024px) {
      #theme-tangly .tangly-article-grid.has-toc {
        grid-template-columns: minmax(0, 1fr) 16rem;
        gap: 3.5rem;
      }
    }

    /* 右侧粘性目录 */
    #theme-tangly .tangly-toc {
      position: sticky;
      top: 6rem;
      max-height: calc(100vh - 8rem);
      overflow-y: auto;
      padding-left: 1rem;
      border-left: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .tangly-toc-label {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-family: var(--tangly-mono);
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.16em;
      color: var(--tangly-console-text-secondary);
    }

    #theme-tangly .tangly-toc-item {
      display: block;
      width: 100%;
      padding-top: 0.35rem;
      padding-bottom: 0.35rem;
      border-left: 2px solid transparent;
      margin-left: -1rem;
      font-size: 0.8125rem;
      line-height: 1.45;
      color: var(--tangly-console-text-secondary);
      transition:
        color 0.16s ease,
        border-color 0.16s ease;
    }

    #theme-tangly .tangly-toc-item:hover {
      color: var(--tangly-console-text);
    }

    #theme-tangly .tangly-toc-item.is-active {
      color: var(--tangly-accent);
      border-left-color: var(--tangly-accent);
      font-weight: 600;
    }

    /* 上一篇 / 下一篇导读 */
    #theme-tangly .tangly-prev-next {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 1rem;
      margin-top: 3rem;
      padding-top: 2rem;
      border-top: 1px solid var(--tangly-hairline);
    }

    @media (min-width: 640px) {
      #theme-tangly .tangly-prev-next {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    #theme-tangly .tangly-pn-card {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      border: 1px solid var(--tangly-hairline);
      border-radius: 0.85rem;
      background: var(--tangly-console-card);
      padding: 1.15rem 1.25rem;
      transition:
        border-color 0.18s ease,
        transform 0.18s ease;
    }

    #theme-tangly .tangly-pn-card:hover {
      border-color: var(--tangly-accent);
      transform: translateY(-2px);
    }

    /* Notion 正文配色适配（跟随当前浅/深预设） */
    #theme-tangly .notion {
      color: var(--tangly-console-text);
      font-size: 1.03rem;
      line-height: 1.85;
    }

    #theme-tangly .notion-h1,
    #theme-tangly .notion-h2,
    #theme-tangly .notion-h3 {
      font-family: var(--tangly-serif);
      color: var(--tangly-console-text);
      scroll-margin-top: 5.5rem;
    }

    #theme-tangly .notion-h2 {
      margin-top: 2.25rem;
      padding-bottom: 0.45rem;
      border-bottom: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .notion-quote {
      border-left: 3px solid var(--tangly-accent);
      background: rgba(255, 90, 31, 0.05);
      padding: 0.85rem 1.15rem;
      border-radius: 0 0.5rem 0.5rem 0;
      color: rgba(242, 240, 235, 0.86);
    }

    #theme-tangly .notion-callout {
      background: var(--tangly-console-card) !important;
      border: 1px solid var(--tangly-hairline);
      border-radius: 0.75rem;
      color: var(--tangly-console-text);
    }

    #theme-tangly .notion-link {
      color: var(--tangly-accent);
      border-bottom-color: color-mix(in srgb, var(--tangly-accent) 45%, transparent);
    }

    #theme-tangly .notion-hr {
      border-color: var(--tangly-hairline);
    }

    #theme-tangly .notion-code {
      border: 1px solid var(--tangly-hairline);
      border-radius: 0.75rem;
    }

    /* 页脚 */
    #theme-tangly .tangly-footer {
      padding-top: 2rem;
      padding-bottom: 2.5rem;
      font-size: 0.8125rem;
    }

    #theme-tangly .tangly-footer a {
      color: var(--tangly-console-text-secondary);
      transition: color 0.16s ease;
    }

    #theme-tangly .tangly-footer a:hover {
      color: var(--tangly-accent);
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    /* 滚动出现动画：仅在 js-reveal 挂载后启用隐藏，保证 SSR 首屏可见 */
    #theme-tangly.js-reveal [data-reveal] {
      opacity: 0;
      transform: translateY(16px);
      transition:
        opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--reveal-delay, 0ms),
        transform 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--reveal-delay, 0ms);
    }

    #theme-tangly.js-reveal [data-reveal].is-visible {
      opacity: 1;
      transform: translateY(0);
    }

    @media (prefers-reduced-motion: reduce) {
      #theme-tangly .tangly-marquee-track {
        animation: none;
        flex-wrap: wrap;
        width: auto;
        justify-content: flex-start;
      }
      #theme-tangly .tangly-marquee-dup {
        display: none;
      }
      #theme-tangly.js-reveal [data-reveal] {
        opacity: 1 !important;
        transform: none !important;
        transition: none !important;
      }
    }
  `}</style>
)

export default Style
