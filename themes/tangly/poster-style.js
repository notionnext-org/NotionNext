/**
 * Tangly 首页「轻量暗色编辑风」专用样式
 * 性能约束：零 Canvas、零 SVG feTurbulence 噪点、零 backdrop-filter、零 mix-blend-mode、零无限动画。
 * 全部限定在 #theme-tangly .tangly-poster 下，不影响子页面。
 */
const PosterStyle = () => (
  <style jsx global>{`
    #theme-tangly .tangly-poster {
      --p-bg: #07070a;
      --p-surface: #0f1016;
      --p-surface-hover: #14161e;
      --p-text: #f2f0eb;
      --p-muted: #9a968d;
      --p-accent: #ff5a1f;
      --p-line: rgba(255, 255, 255, 0.09);
      position: relative;
      background: var(--p-bg);
      color: var(--p-text);
      overflow-x: clip;
    }

    #theme-tangly .tangly-poster a:focus-visible,
    #theme-tangly .tangly-poster button:focus-visible {
      outline: 2px solid var(--p-accent);
      outline-offset: 3px;
    }

    #theme-tangly .tangly-p-container {
      margin-left: auto;
      margin-right: auto;
      max-width: 78rem;
      padding-left: clamp(1.25rem, 4vw, 2.5rem);
      padding-right: clamp(1.25rem, 4vw, 2.5rem);
    }

    #theme-tangly .tangly-p-muted {
      color: var(--p-muted);
    }

    #theme-tangly .tangly-p-kicker {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      font-family: var(--tangly-mono);
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--p-muted);
    }

    #theme-tangly .tangly-p-kicker-dot {
      width: 0.45rem;
      height: 0.45rem;
      border-radius: 9999px;
      background: var(--p-accent);
      flex-shrink: 0;
    }

    /* 顶部轻量滚动进度条（仅 transform: scaleX） */
    #theme-tangly .tangly-scroll-progress-wrap {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      z-index: 60;
      pointer-events: none;
      background: rgba(255, 255, 255, 0.04);
    }

    #theme-tangly .tangly-scroll-progress-bar {
      width: 100%;
      height: 100%;
      background: var(--p-accent);
      transform-origin: left center;
      transform: scaleX(0);
    }

    /* 第 1 屏 Hero：克制高度、排版优先、纯静态微光 */
    #theme-tangly .tangly-p-hero {
      position: relative;
      min-height: min(82svh, 740px);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding-top: 6rem;
      padding-bottom: clamp(2.5rem, 6vh, 4rem);
      border-bottom: 1px solid var(--p-line);
      overflow: hidden;
    }

    #theme-tangly .tangly-poster-bg {
      position: absolute;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      pointer-events: none;
    }

    #theme-tangly .tangly-poster-static-glow {
      position: absolute;
      inset: 0;
      background:
        radial-gradient(
          circle at 18% 24%,
          rgba(255, 90, 31, 0.16),
          transparent 44%
        ),
        radial-gradient(
          circle at 82% 20%,
          rgba(29, 58, 138, 0.2),
          transparent 46%
        ),
        #07070a;
    }

    #theme-tangly .tangly-p-hero-inner {
      position: relative;
      z-index: 2;
    }

    #theme-tangly .tangly-p-hero-title {
      font-family: var(--tangly-serif);
      font-size: clamp(2.4rem, 6.8vw, 5.75rem);
      line-height: 1.08;
      letter-spacing: -0.025em;
      font-weight: 700;
      color: var(--p-text);
    }

    #theme-tangly .tangly-p-hero-intro {
      max-width: 36em;
      font-size: clamp(1rem, 1.3vw, 1.15rem);
      line-height: 1.75;
      color: rgba(242, 240, 235, 0.82);
    }

    #theme-tangly .tangly-p-btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 2.9rem;
      padding: 0 1.45rem;
      border-radius: 9999px;
      background: var(--p-accent);
      color: #07070a;
      font-size: 0.9rem;
      font-weight: 700;
      letter-spacing: 0.01em;
      transition: background-color 0.16s ease;
    }

    #theme-tangly .tangly-p-btn-primary:hover {
      background: #ff7340;
    }

    #theme-tangly .tangly-p-btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 2.9rem;
      padding: 0 1.45rem;
      border-radius: 9999px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(255, 255, 255, 0.04);
      color: var(--p-text);
      font-size: 0.9rem;
      font-weight: 500;
      transition:
        border-color 0.16s ease,
        background-color 0.16s ease;
    }

    #theme-tangly .tangly-p-btn-secondary:hover {
      border-color: var(--p-accent);
      background: rgba(255, 90, 31, 0.1);
    }

    /* 静态滚动提示（零无限动画） */
    #theme-tangly .tangly-scroll-cue {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      font-family: var(--tangly-mono);
      font-size: 0.68rem;
      letter-spacing: 0.2em;
      color: var(--p-muted);
    }

    #theme-tangly .tangly-scroll-line {
      width: 1px;
      height: 2.5rem;
      background: linear-gradient(to bottom, var(--p-accent), transparent);
      opacity: 0.75;
    }

    /* 第 2 屏：我在想的问题 */
    #theme-tangly .tangly-p-questions {
      position: relative;
      padding-top: clamp(3.75rem, 8vh, 6rem);
      padding-bottom: clamp(3.75rem, 8vh, 6rem);
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-q-card {
      position: relative;
      border: 1px solid var(--p-line);
      border-left: 3px solid rgba(255, 255, 255, 0.16);
      border-radius: 0.875rem;
      background: var(--p-surface);
      padding: clamp(1.4rem, 2.6vw, 2rem);
      transition:
        border-color 0.18s ease,
        background-color 0.18s ease;
    }

    #theme-tangly .tangly-q-card:hover {
      border-color: rgba(255, 90, 31, 0.45);
      border-left-color: var(--p-accent);
      background: var(--p-surface-hover);
    }

    #theme-tangly .tangly-q-title {
      font-family: var(--tangly-serif);
      font-size: clamp(1.35rem, 2.5vw, 2.1rem);
      line-height: 1.3;
      letter-spacing: -0.015em;
      font-weight: 700;
      color: var(--p-text);
    }

    #theme-tangly .tangly-q-num {
      font-family: var(--tangly-mono);
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: var(--p-accent);
    }

    /* 第 3 屏：实验进行中（轻量化横向长廊） */
    #theme-tangly .tangly-p-lab {
      position: relative;
      padding-top: clamp(3.75rem, 8vh, 6rem);
      padding-bottom: clamp(3.75rem, 8vh, 6rem);
      border-bottom: 1px solid var(--p-line);
      overflow: hidden;
    }

    #theme-tangly .tangly-lab-nav-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2.5rem;
      height: 2.5rem;
      border-radius: 9999px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: var(--p-surface);
      color: var(--p-text);
      font-size: 1rem;
      cursor: pointer;
      transition:
        border-color 0.16s ease,
        background-color 0.16s ease;
    }

    #theme-tangly .tangly-lab-nav-btn:hover {
      border-color: var(--p-accent);
      background: rgba(255, 90, 31, 0.14);
    }

    #theme-tangly .tangly-lab-track {
      display: flex;
      gap: 1.25rem;
      overflow-x: auto;
      scroll-snap-type: x proximity;
      padding: 0.25rem 0 0.75rem;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
    }

    #theme-tangly .tangly-exp-card {
      position: relative;
      flex: 0 0 clamp(270px, 28vw, 380px);
      height: clamp(310px, 44vh, 420px);
      scroll-snap-align: start;
      border-radius: 0.875rem;
      border: 1px solid var(--p-line);
      background: var(--p-surface);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      transition: border-color 0.18s ease;
    }

    #theme-tangly .tangly-exp-card:hover {
      border-color: var(--p-accent);
    }

    #theme-tangly .tangly-exp-media {
      position: absolute;
      inset: 0;
      z-index: 0;
    }

    #theme-tangly .tangly-exp-scrim {
      position: absolute;
      inset: 0;
      z-index: 1;
      background: linear-gradient(
        to top,
        rgba(7, 7, 10, 0.96) 0%,
        rgba(7, 7, 10, 0.72) 52%,
        rgba(7, 7, 10, 0.28) 100%
      );
    }

    #theme-tangly .tangly-exp-content {
      position: relative;
      z-index: 2;
      padding: 1.35rem;
    }

    #theme-tangly .tangly-exp-badge {
      position: absolute;
      top: 1rem;
      left: 1rem;
      z-index: 2;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
      background: rgba(7, 7, 10, 0.86);
      border: 1px solid rgba(255, 255, 255, 0.16);
      font-family: var(--tangly-mono);
      font-size: 0.72rem;
      color: var(--p-text);
    }

    /* 第 4 屏：最近的思考 */
    #theme-tangly .tangly-p-writing {
      padding-top: clamp(3.75rem, 8vh, 5.75rem);
      padding-bottom: clamp(3.75rem, 8vh, 5.75rem);
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-row {
      display: block;
      padding: 1.4rem 0;
      border-top: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-row:last-child {
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-title {
      font-family: var(--tangly-serif);
      font-size: clamp(1.25rem, 2.2vw, 1.85rem);
      line-height: 1.32;
      font-weight: 700;
      color: var(--p-text);
      transition: color 0.16s ease;
    }

    #theme-tangly .tangly-w-row:hover .tangly-w-title {
      color: var(--p-accent);
    }

    #theme-tangly .tangly-w-arrow {
      display: inline-block;
      transition: color 0.16s ease;
    }

    #theme-tangly .tangly-w-row:hover .tangly-w-arrow {
      color: var(--p-accent);
    }

    #theme-tangly .tangly-w-summary {
      color: var(--p-muted);
      font-size: 0.9375rem;
      line-height: 1.65;
      margin-top: 0.45rem;
    }

    /* 第 5 屏：收尾 + NotionNext 过往行 */
    #theme-tangly .tangly-p-outro {
      position: relative;
      padding-top: clamp(3.75rem, 9vh, 6.25rem);
      padding-bottom: clamp(3.5rem, 7vh, 5rem);
      overflow: hidden;
    }

    #theme-tangly .tangly-p-outro-glow {
      position: absolute;
      left: 50%;
      bottom: -36%;
      transform: translateX(-50%);
      width: min(720px, 95vw);
      height: 360px;
      border-radius: 9999px;
      background: radial-gradient(
        circle,
        rgba(255, 90, 31, 0.14) 0%,
        transparent 70%
      );
      pointer-events: none;
      z-index: 0;
    }

    #theme-tangly .tangly-p-outro-title {
      font-family: var(--tangly-serif);
      font-size: clamp(1.9rem, 5vw, 4.25rem);
      line-height: 1.1;
      letter-spacing: -0.025em;
      font-weight: 700;
      color: var(--p-text);
    }

    #theme-tangly .tangly-p-past-line {
      border-top: 1px solid var(--p-line);
      background: var(--p-bg);
      color: var(--p-muted);
      font-family: var(--tangly-mono);
      font-size: 0.78rem;
    }

    #theme-tangly .tangly-p-past-line a {
      color: var(--p-text);
      text-decoration: underline;
      text-decoration-color: rgba(255, 255, 255, 0.25);
      text-underline-offset: 4px;
    }

    #theme-tangly .tangly-p-past-line a:hover {
      color: var(--p-accent);
      text-decoration-color: var(--p-accent);
    }

    #theme-tangly .tangly-w-skeleton {
      height: 1.35rem;
      border-radius: 0.375rem;
      background: rgba(255, 255, 255, 0.06);
    }
  `}</style>
)

export default PosterStyle
