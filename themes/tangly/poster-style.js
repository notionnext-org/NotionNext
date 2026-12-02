/**
 * Tangly 首页「暗色电影感海报」专用样式
 * 全部限定在 #theme-tangly .tangly-poster（及首页透明顶栏 .tangly-header.is-overlay）下，不影响子页面
 */
const PosterStyle = () => (
  <style jsx global>{`
    /* 首页透明覆盖顶栏 */
    #theme-tangly .tangly-header.is-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 40;
      background: transparent;
      backdrop-filter: none;
      border-bottom: 1px solid transparent;
      color: #f2f0eb;
      transition:
        background-color 0.28s ease,
        border-color 0.28s ease,
        backdrop-filter 0.28s ease;
    }

    #theme-tangly .tangly-header.is-overlay.is-scrolled {
      background: rgba(7, 7, 10, 0.78);
      backdrop-filter: saturate(150%) blur(14px);
      border-bottom-color: rgba(255, 255, 255, 0.08);
    }

    #theme-tangly .tangly-header.is-overlay a,
    #theme-tangly .tangly-header.is-overlay .tangly-nav-link {
      color: rgba(242, 240, 235, 0.72);
    }

    #theme-tangly .tangly-header.is-overlay a:hover,
    #theme-tangly .tangly-header.is-overlay .tangly-nav-link:hover,
    #theme-tangly .tangly-header.is-overlay .tangly-brand-name {
      color: #f2f0eb;
    }

    #theme-tangly .tangly-header.is-overlay .tangly-status-pill {
      background: rgba(255, 255, 255, 0.05);
      border-color: rgba(255, 255, 255, 0.12);
      color: rgba(242, 240, 235, 0.8);
    }

    #theme-tangly .tangly-header.is-overlay .tangly-status-dot {
      background: #ff5a1f;
    }

    /* 海报根容器 */
    #theme-tangly .tangly-poster {
      --p-bg: #07070a;
      --p-surface: #0f1016;
      --p-text: #f2f0eb;
      --p-muted: #9a968d;
      --p-accent: #ff5a1f;
      --p-line: rgba(255, 255, 255, 0.08);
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
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: var(--p-muted);
    }

    #theme-tangly .tangly-p-kicker-dot {
      width: 0.45rem;
      height: 0.45rem;
      border-radius: 9999px;
      background: var(--p-accent);
      box-shadow: 0 0 12px rgba(255, 90, 31, 0.75);
    }

    /* 全局顶部实时滚动进度条 */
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
      background: linear-gradient(90deg, #ff5a1f 0%, #ffb347 100%);
      transform-origin: left center;
      transform: scaleX(0);
    }

    /* 光标跟随光晕 */
    #theme-tangly .tangly-cursor-glow {
      position: fixed;
      top: 0;
      left: 0;
      width: 480px;
      height: 480px;
      border-radius: 9999px;
      pointer-events: none;
      z-index: 35;
      background: radial-gradient(
        circle,
        rgba(255, 90, 31, 0.14) 0%,
        rgba(255, 179, 71, 0.05) 36%,
        transparent 70%
      );
      mix-blend-mode: screen;
      will-change: transform;
    }

    /* 第 1 屏 Hero */
    #theme-tangly .tangly-p-hero {
      position: relative;
      min-height: 100svh;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding-top: 6.5rem;
      padding-bottom: clamp(2.5rem, 6vh, 4.5rem);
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
      inset: -10%;
      background:
        radial-gradient(circle at 22% 28%, rgba(255, 90, 31, 0.34), transparent 46%),
        radial-gradient(circle at 76% 24%, rgba(255, 179, 71, 0.22), transparent 42%),
        radial-gradient(circle at 64% 76%, rgba(29, 58, 138, 0.4), transparent 50%),
        radial-gradient(circle at 20% 78%, rgba(15, 181, 166, 0.22), transparent 44%),
        #07070a;
    }

    #theme-tangly .tangly-poster-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      transition: opacity 0.4s ease;
    }

    #theme-tangly .tangly-poster-noise {
      position: absolute;
      inset: 0;
      opacity: 0.07;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
      background-repeat: repeat;
    }

    #theme-tangly .tangly-p-hero-inner {
      position: relative;
      z-index: 2;
    }

    #theme-tangly .tangly-p-hero-title {
      font-family: var(--tangly-serif);
      font-size: clamp(2.65rem, 10vw, 10.5rem);
      line-height: 1.04;
      letter-spacing: -0.03em;
      font-weight: 700;
      color: var(--p-text);
    }

    #theme-tangly .tangly-char-mask {
      display: inline-block;
      overflow: hidden;
      vertical-align: bottom;
    }

    #theme-tangly .tangly-char {
      display: inline-block;
      will-change: transform, opacity;
    }

    #theme-tangly .tangly-p-hero-intro {
      max-width: 34em;
      font-size: clamp(1rem, 1.35vw, 1.2rem);
      line-height: 1.75;
      color: rgba(242, 240, 235, 0.8);
    }

    /* 磁吸按钮 */
    #theme-tangly .tangly-magnetic-wrap {
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
    }

    #theme-tangly .tangly-p-btn-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 3rem;
      padding: 0 1.5rem;
      border-radius: 9999px;
      background: var(--p-accent);
      color: #07070a;
      font-size: 0.9rem;
      font-weight: 700;
      letter-spacing: 0.01em;
      transition:
        background-color 0.2s ease,
        box-shadow 0.2s ease;
    }

    #theme-tangly .tangly-p-btn-primary:hover {
      background: #ff7340;
      box-shadow: 0 10px 30px rgba(255, 90, 31, 0.32);
    }

    #theme-tangly .tangly-p-btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 3rem;
      padding: 0 1.5rem;
      border-radius: 9999px;
      border: 1px solid rgba(255, 255, 255, 0.22);
      background: rgba(255, 255, 255, 0.03);
      color: var(--p-text);
      font-size: 0.9rem;
      font-weight: 500;
      transition:
        border-color 0.2s ease,
        background-color 0.2s ease;
    }

    #theme-tangly .tangly-p-btn-secondary:hover {
      border-color: var(--p-accent);
      background: rgba(255, 90, 31, 0.08);
    }

    /* SCROLL 提示 */
    #theme-tangly .tangly-scroll-cue {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 0.6rem;
      font-family: var(--tangly-mono);
      font-size: 0.68rem;
      letter-spacing: 0.22em;
      color: var(--p-muted);
    }

    #theme-tangly .tangly-scroll-line {
      width: 1px;
      height: 3rem;
      background: linear-gradient(to bottom, var(--p-accent), transparent);
      transform-origin: top;
      animation: tangly-scroll-pulse 2.2s ease-in-out infinite;
    }

    @keyframes tangly-scroll-pulse {
      0%,
      100% {
        transform: scaleY(0.45);
        opacity: 0.45;
      }
      50% {
        transform: scaleY(1);
        opacity: 1;
      }
    }

    /* 第 2 屏：我在想的问题（左粘性标题 + 右侧流动放大卡片，不锁死整屏） */
    #theme-tangly .tangly-p-questions {
      position: relative;
      padding-top: clamp(5rem, 10vh, 8rem);
      padding-bottom: clamp(5rem, 10vh, 8rem);
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-q-card {
      position: relative;
      border: 1px solid var(--p-line);
      border-left: 3px solid rgba(255, 255, 255, 0.14);
      border-radius: 1rem;
      background: rgba(255, 255, 255, 0.02);
      padding: clamp(1.5rem, 3vw, 2.5rem);
      transition:
        border-color 0.25s ease,
        background-color 0.25s ease;
      will-change: transform, opacity;
    }

    #theme-tangly .tangly-q-card:hover {
      border-color: rgba(255, 90, 31, 0.45);
      border-left-color: var(--p-accent);
      background: rgba(255, 90, 31, 0.04);
    }

    #theme-tangly .tangly-q-title {
      font-family: var(--tangly-serif);
      font-size: clamp(1.6rem, 3.2vw, 2.85rem);
      line-height: 1.24;
      letter-spacing: -0.02em;
      font-weight: 700;
      color: var(--p-text);
    }

    #theme-tangly .tangly-q-num {
      font-family: var(--tangly-mono);
      font-size: 0.85rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: var(--p-accent);
    }

    /* 第 3 屏：实验进行中（不锁屏的横向长廊 + 左右控制 + 错位视差） */
    #theme-tangly .tangly-p-lab {
      position: relative;
      padding-top: clamp(5rem, 10vh, 7.5rem);
      padding-bottom: clamp(5rem, 10vh, 7.5rem);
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
      background: rgba(255, 255, 255, 0.03);
      color: var(--p-text);
      font-size: 1rem;
      cursor: pointer;
      transition:
        border-color 0.2s ease,
        background-color 0.2s ease,
        transform 0.2s ease;
    }

    #theme-tangly .tangly-lab-nav-btn:hover {
      border-color: var(--p-accent);
      background: rgba(255, 90, 31, 0.14);
      transform: scale(1.06);
    }

    #theme-tangly .tangly-lab-track {
      display: flex;
      gap: 1.5rem;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scroll-behavior: smooth;
      padding: 0.5rem 0 1.25rem;
      scrollbar-width: none;
    }

    #theme-tangly .tangly-lab-track::-webkit-scrollbar {
      display: none;
    }

    #theme-tangly .tangly-exp-card {
      position: relative;
      flex: 0 0 clamp(280px, 32vw, 440px);
      height: 60vh;
      min-height: 360px;
      max-height: 540px;
      scroll-snap-align: start;
      border-radius: 1rem;
      border: 1px solid var(--p-line);
      background: var(--p-surface);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      transition:
        transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
        border-color 0.25s ease;
    }

    #theme-tangly .tangly-exp-card:hover {
      transform: scale(1.018);
      border-color: var(--p-accent);
    }

    #theme-tangly .tangly-exp-media {
      position: absolute;
      inset: -8%;
      z-index: 0;
    }

    #theme-tangly .tangly-exp-scrim {
      position: absolute;
      inset: 0;
      z-index: 1;
      background: linear-gradient(
        to top,
        rgba(7, 7, 10, 0.96) 0%,
        rgba(7, 7, 10, 0.68) 50%,
        rgba(7, 7, 10, 0.36) 100%
      );
    }

    #theme-tangly .tangly-exp-content {
      position: relative;
      z-index: 2;
      padding: 1.5rem;
    }

    #theme-tangly .tangly-exp-badge {
      position: absolute;
      top: 1.25rem;
      left: 1.25rem;
      z-index: 2;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
      background: rgba(7, 7, 10, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.14);
      backdrop-filter: blur(8px);
      font-family: var(--tangly-mono);
      font-size: 0.72rem;
      color: var(--p-text);
    }

    /* 第 4 屏：最近的思考大字清单 */
    #theme-tangly .tangly-p-writing {
      padding-top: clamp(4.5rem, 9vh, 7rem);
      padding-bottom: clamp(4.5rem, 9vh, 7rem);
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-row {
      display: block;
      padding: 1.6rem 0;
      border-top: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-row:last-child {
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-title {
      font-family: var(--tangly-serif);
      font-size: clamp(1.375rem, 2.6vw, 2.25rem);
      line-height: 1.3;
      font-weight: 700;
      color: var(--p-text);
      transition: color 0.2s ease;
    }

    #theme-tangly .tangly-w-row:hover .tangly-w-title {
      color: var(--p-accent);
    }

    #theme-tangly .tangly-w-arrow {
      display: inline-block;
      transition:
        transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
        color 0.2s ease;
    }

    #theme-tangly .tangly-w-row:hover .tangly-w-arrow {
      transform: translate(5px, -5px);
      color: var(--p-accent);
    }

    #theme-tangly .tangly-w-summary {
      color: var(--p-muted);
      font-size: 0.9375rem;
      line-height: 1.65;
      margin-top: 0.6rem;
    }

    @media (hover: hover) and (pointer: fine) {
      #theme-tangly .tangly-w-summary {
        max-height: 0;
        opacity: 0;
        margin-top: 0;
        overflow: hidden;
        transition:
          max-height 0.32s ease,
          opacity 0.28s ease,
          margin-top 0.28s ease;
      }

      #theme-tangly .tangly-w-row:hover .tangly-w-summary,
      #theme-tangly .tangly-w-row:focus-visible .tangly-w-summary {
        max-height: 5.5rem;
        opacity: 1;
        margin-top: 0.7rem;
      }
    }

    /* 第 5 屏：收尾 + NotionNext 过往行 */
    #theme-tangly .tangly-p-outro {
      position: relative;
      padding-top: clamp(5rem, 11vh, 8.5rem);
      padding-bottom: clamp(4rem, 8vh, 6rem);
      overflow: hidden;
    }

    #theme-tangly .tangly-p-outro-glow {
      position: absolute;
      left: 50%;
      bottom: -28%;
      transform: translateX(-50%);
      width: min(820px, 95vw);
      height: 460px;
      border-radius: 9999px;
      background: radial-gradient(
        circle,
        rgba(255, 90, 31, 0.24) 0%,
        rgba(255, 90, 31, 0.06) 45%,
        transparent 72%
      );
      pointer-events: none;
      z-index: 0;
    }

    #theme-tangly .tangly-p-outro-title {
      font-family: var(--tangly-serif);
      font-size: clamp(2rem, 6vw, 5.5rem);
      line-height: 1.08;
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

    @keyframes tangly-row-in {
      from {
        opacity: 0;
        transform: translateY(16px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    #theme-tangly .tangly-w-row-in {
      animation: tangly-row-in 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    #theme-tangly .tangly-w-skeleton {
      height: 1.5rem;
      border-radius: 0.375rem;
      background: rgba(255, 255, 255, 0.06);
    }

    @media (prefers-reduced-motion: reduce) {
      #theme-tangly .tangly-scroll-line {
        animation: none;
        transform: scaleY(0.8);
        opacity: 0.7;
      }
      #theme-tangly .tangly-w-row-in {
        animation: none !important;
      }
      #theme-tangly .tangly-w-summary {
        max-height: none !important;
        opacity: 1 !important;
        margin-top: 0.6rem !important;
      }
    }
  `}</style>
)

export default PosterStyle
