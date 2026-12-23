/**
 * Tangly 首页「电影级 60fps 丝滑动画 + 4 套成熟配色预设」专用样式
 * 全套动效仅操作 GPU 合成器属性（transform / opacity），
 * 严禁 Canvas 全屏重绘、SVG feTurbulence、全局 mix-blend-mode、backdrop-filter 与 transition: all。
 */
const PosterStyle = () => (
  <style jsx global>{`
    #theme-tangly .tangly-poster {
      --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
      --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
      position: relative;
      background: var(--p-bg);
      color: var(--p-text);
      overflow-x: clip;
      transition:
        background-color 280ms var(--ease-out),
        color 280ms var(--ease-out);
    }

    #theme-tangly .tangly-poster ::selection {
      background: var(--p-accent);
      color: var(--p-accent-contrast);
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

    #theme-tangly .tangly-p-accent-text {
      color: var(--p-accent-text);
    }

    #theme-tangly .tangly-p-kicker {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      font-family: var(--tangly-mono);
      font-size: 0.72rem;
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
      animation: tangly-dot-pulse 2.4s var(--ease-in-out) infinite;
      flex-shrink: 0;
    }

    /* 顶部实时滚动进度条 */
    #theme-tangly .tangly-scroll-progress-wrap {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      z-index: 60;
      pointer-events: none;
      background: var(--p-line);
    }

    #theme-tangly .tangly-scroll-progress-bar {
      width: 100%;
      height: 100%;
      background: linear-gradient(
        90deg,
        var(--p-accent) 0%,
        var(--p-progress-end) 100%
      );
      transform-origin: left center;
      transform: scaleX(0);
    }

    /* 关键帧：全部仅动 transform / opacity */
    @keyframes tangly-dot-pulse {
      0%,
      100% {
        transform: scale(1);
        opacity: 1;
      }
      50% {
        transform: scale(1.45);
        opacity: 0.55;
      }
    }

    @keyframes tangly-mask-slide-up {
      from {
        transform: translate3d(0, 112%, 0);
        opacity: 0;
      }
      to {
        transform: translate3d(0, 0, 0);
        opacity: 1;
      }
    }

    @keyframes tangly-hero-fade-up {
      from {
        opacity: 0;
        transform: translate3d(0, 20px, 0);
      }
      to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
    }

    @keyframes tangly-orb-drift-warm {
      from {
        transform: translate3d(-10%, -8%, 0) scale(0.96);
      }
      to {
        transform: translate3d(14%, 10%, 0) scale(1.22);
      }
    }

    @keyframes tangly-orb-drift-cool {
      from {
        transform: translate3d(12%, 8%, 0) scale(1.16);
      }
      to {
        transform: translate3d(-14%, -10%, 0) scale(0.94);
      }
    }

    @keyframes tangly-marquee-loop {
      from {
        transform: translate3d(0, 0, 0);
      }
      to {
        transform: translate3d(-50%, 0, 0);
      }
    }

    @keyframes tangly-btn-shimmer {
      0% {
        transform: translate3d(-140%, 0, 0) skewX(-22deg);
      }
      38%,
      100% {
        transform: translate3d(260%, 0, 0) skewX(-22deg);
      }
    }

    /* 电影字幕遮罩窗口 */
    #theme-tangly .tangly-reveal-mask {
      display: block;
      overflow: hidden;
      padding-bottom: 0.06em;
    }

    #theme-tangly .tangly-reveal-line {
      display: block;
    }

    /* 第 1 屏 Hero：居中黄金重心（修复原先 flex-end 空旷失重） */
    #theme-tangly .tangly-p-hero {
      position: relative;
      min-height: clamp(560px, 78svh, 740px);
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding-top: 5.5rem;
      padding-bottom: 3rem;
      border-bottom: 1px solid var(--p-line);
      overflow: hidden;
    }

    #theme-tangly .tangly-poster-bg {
      position: absolute;
      inset: -6% 0;
      z-index: 0;
      overflow: hidden;
      pointer-events: none;
      background: var(--p-bg);
      transform-origin: center center;
    }

    #theme-tangly .tangly-orb {
      position: absolute;
      border-radius: 9999px;
      pointer-events: none;
    }

    #theme-tangly .tangly-orb-warm {
      top: -16%;
      left: -6%;
      width: min(72vw, 940px);
      height: min(72vw, 940px);
      background: radial-gradient(
        circle at 46% 46%,
        var(--p-orb-warm) 0%,
        var(--p-orb-warm-mid) 34%,
        transparent 68%
      );
      animation: tangly-orb-drift-warm 9s var(--ease-in-out) infinite alternate;
    }

    #theme-tangly .tangly-orb-cool {
      right: -10%;
      bottom: -20%;
      width: min(76vw, 1000px);
      height: min(76vw, 1000px);
      background: radial-gradient(
        circle at 52% 48%,
        var(--p-orb-cool) 0%,
        var(--p-orb-cool-mid) 36%,
        transparent 68%
      );
      animation: tangly-orb-drift-cool 11s var(--ease-in-out) infinite alternate;
    }

    #theme-tangly .tangly-poster-vignette {
      position: absolute;
      inset: 0;
      background: radial-gradient(
        ellipse 82% 76% at 48% 46%,
        transparent 40%,
        var(--p-vignette-edge) 100%
      );
    }

    #theme-tangly .tangly-p-hero-inner {
      position: relative;
      z-index: 2;
    }

    #theme-tangly .tangly-p-hero-title {
      font-family: var(--tangly-serif);
      font-size: clamp(2.6rem, 5.4vw, 4.95rem);
      line-height: 1.07;
      letter-spacing: -0.032em;
      font-weight: 700;
      color: var(--p-text);
      text-wrap: balance;
    }

    #theme-tangly .tangly-p-hero-title .tangly-reveal-line {
      animation: tangly-mask-slide-up 820ms var(--ease-out) both;
      animation-delay: calc(var(--line-idx, 0) * 120ms);
    }

    #theme-tangly .tangly-p-hero-kicker-anim {
      animation: tangly-hero-fade-up 520ms var(--ease-out) both;
    }

    #theme-tangly .tangly-p-hero-intro {
      max-width: 34em;
      font-size: clamp(1.02rem, 1.3vw, 1.16rem);
      line-height: 1.75;
      color: var(--p-muted);
      animation: tangly-hero-fade-up 700ms var(--ease-out) 220ms both;
    }

    #theme-tangly .tangly-p-hero-actions {
      animation: tangly-hero-fade-up 650ms var(--ease-out) 320ms both;
    }

    #theme-tangly .tangly-hero-proof {
      animation: tangly-hero-fade-up 650ms var(--ease-out) 400ms both;
      color: var(--p-muted);
      border-top: 1px solid var(--p-line);
    }

    /* 主 CTA 按钮：斜向流光扫边 + Apple 即时按压回弹 */
    #theme-tangly .tangly-p-btn-primary {
      position: relative;
      overflow: hidden;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 3.05rem;
      padding: 0 1.65rem;
      border-radius: 9999px;
      background: var(--p-accent);
      color: var(--p-accent-contrast);
      font-size: 0.92rem;
      font-weight: 700;
      letter-spacing: 0.01em;
      transition:
        background-color 180ms var(--ease-out),
        transform 150ms var(--ease-out);
    }

    #theme-tangly .tangly-p-btn-primary::after {
      content: '';
      position: absolute;
      inset: 0;
      width: 42%;
      background: linear-gradient(
        90deg,
        transparent 0%,
        var(--p-shimmer) 50%,
        transparent 100%
      );
      pointer-events: none;
      animation: tangly-btn-shimmer 4.4s var(--ease-in-out) infinite;
    }

    #theme-tangly .tangly-p-btn-primary:hover {
      background: var(--p-accent-hover);
      transform: translate3d(0, -2px, 0);
    }

    #theme-tangly .tangly-p-btn-primary:active {
      transform: scale(0.95);
      transition-duration: 90ms;
    }

    #theme-tangly .tangly-p-btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 3.05rem;
      padding: 0 1.6rem;
      border-radius: 9999px;
      border: 1px solid var(--p-line-strong);
      background: var(--p-btn-secondary-bg);
      color: var(--p-text);
      font-size: 0.92rem;
      font-weight: 500;
      transition:
        border-color 180ms var(--ease-out),
        background-color 180ms var(--ease-out),
        transform 150ms var(--ease-out);
    }

    #theme-tangly .tangly-p-btn-secondary:hover {
      border-color: var(--p-accent);
      background: var(--p-accent-soft);
      transform: translate3d(0, -2px, 0);
    }

    #theme-tangly .tangly-p-btn-secondary:active {
      transform: scale(0.95);
      transition-duration: 90ms;
    }

    /* 首屏右侧活体实验室名片卡 */
    #theme-tangly .tangly-live-card {
      border: 1px solid var(--p-line-strong);
      border-radius: 1.1rem;
      background: var(--p-surface);
      padding: 1.45rem;
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.08);
      animation: tangly-hero-fade-up 780ms var(--ease-out) 260ms both;
    }

    #theme-tangly .tangly-live-card-head {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-live-avatar {
      display: inline-flex;
      height: 2.5rem;
      width: 2.5rem;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      border-radius: 0.75rem;
      background: var(--p-accent);
      color: var(--p-accent-contrast);
      font-family: var(--tangly-serif);
      font-size: 1.15rem;
      font-weight: 700;
    }

    #theme-tangly .tangly-live-name {
      color: var(--p-text);
    }

    #theme-tangly .tangly-live-status {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      border-radius: 9999px;
      border: 1px solid var(--p-accent-border);
      background: var(--p-accent-soft);
      padding: 0.22rem 0.65rem;
      font-family: var(--tangly-mono);
      font-size: 0.7rem;
      font-weight: 600;
      color: var(--p-accent-text);
      white-space: nowrap;
    }

    #theme-tangly .tangly-live-item {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.8rem 0;
      border-bottom: 1px solid var(--p-line);
      transition: transform 220ms var(--ease-out);
    }

    #theme-tangly .tangly-live-item:last-child {
      border-bottom: 0;
      padding-bottom: 0.2rem;
    }

    #theme-tangly .tangly-live-item:hover {
      transform: translate3d(4px, 0, 0);
    }

    #theme-tangly .tangly-live-item:hover .tangly-live-item-title {
      color: var(--p-accent-text);
    }

    #theme-tangly .tangly-live-item-title {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--p-text);
      transition: color 180ms var(--ease-out);
    }

    #theme-tangly .tangly-live-foot {
      position: relative;
      z-index: 2;
      border-top: 1px solid var(--p-line);
    }

    /* 无限丝滑关键词跑马灯 */
    #theme-tangly .tangly-kinetic-band {
      position: relative;
      border-bottom: 1px solid var(--p-line);
      background: var(--p-band-bg);
      overflow: hidden;
      padding: 0.95rem 0;
    }

    #theme-tangly .tangly-kinetic-track {
      display: flex;
      width: max-content;
      align-items: center;
      gap: 2.5rem;
      animation: tangly-marquee-loop 24s linear infinite;
    }

    #theme-tangly .tangly-kinetic-band:hover .tangly-kinetic-track {
      animation-play-state: paused;
    }

    #theme-tangly .tangly-kinetic-item {
      display: inline-flex;
      align-items: center;
      gap: 2.5rem;
      font-family: var(--tangly-mono);
      font-size: 0.78rem;
      font-weight: 600;
      letter-spacing: 0.2em;
      color: var(--p-muted);
      white-space: nowrap;
    }

    #theme-tangly .tangly-kinetic-sep {
      width: 0.36rem;
      height: 0.36rem;
      border-radius: 9999px;
      background: var(--p-accent);
      opacity: 0.85;
    }

    /* 局部聚光 + 3D 微倾卡片 */
    #theme-tangly .tangly-spot-card {
      position: relative;
      overflow: hidden;
      transition:
        transform 280ms var(--ease-out),
        border-color 220ms var(--ease-out),
        background-color 220ms var(--ease-out);
      transform-style: preserve-3d;
    }

    #theme-tangly .tangly-spot-glow {
      position: absolute;
      top: 0;
      left: 0;
      width: 380px;
      height: 380px;
      border-radius: 9999px;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(
        circle,
        var(--p-spot-glow) 0%,
        var(--p-spot-glow-mid) 38%,
        transparent 70%
      );
      transition: opacity 260ms var(--ease-out);
      z-index: 1;
    }

    #theme-tangly .tangly-spot-card[data-hovered='true'] .tangly-spot-glow {
      opacity: 1;
    }

    /* 全宽连续流动 3 镜电影分镜：AI 为中心的新工作方式（不锁屏、大尺度位移） */
    #theme-tangly .tangly-cinema {
      position: relative;
      border-bottom: 1px solid var(--p-line);
      overflow-x: clip;
      background: linear-gradient(
        180deg,
        var(--p-bg) 0%,
        var(--p-band-bg) 48%,
        var(--p-bg) 100%
      );
    }

    #theme-tangly .tangly-cinema-watermark {
      position: absolute;
      top: 50%;
      left: 50%;
      translate: -50% -50%;
      font-family: var(--tangly-serif);
      font-size: clamp(5rem, 19vw, 18rem);
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 0.9;
      white-space: nowrap;
      color: var(--p-line-strong);
      opacity: 0.42;
      pointer-events: none;
      user-select: none;
      z-index: 0;
    }

    #theme-tangly .tangly-cinema-watermark.is-accent {
      color: var(--p-accent);
      opacity: 0.08;
    }

    #theme-tangly .tangly-cinema-title {
      font-family: var(--tangly-serif);
      font-size: clamp(2.4rem, 5.8vw, 5.2rem);
      line-height: 1.06;
      letter-spacing: -0.032em;
      font-weight: 700;
      color: var(--p-text);
      text-wrap: balance;
    }

    /* 镜头 1：痛点撕裂（6 大工作流卡片向外侧剧烈飞散） */
    #theme-tangly .tangly-cinema-s1 {
      position: relative;
      min-height: clamp(520px, 78svh, 760px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: clamp(4.5rem, 10vh, 7.5rem) 0;
      overflow: hidden;
    }

    #theme-tangly .tangly-cinema-chips {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 2;
    }

    #theme-tangly .tangly-chaos-chip {
      position: absolute;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.18rem;
      border-radius: 1rem;
      border: 1px solid var(--p-line-strong);
      background: var(--p-surface);
      padding: 0.72rem 1.35rem;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.08);
      white-space: nowrap;
      color: var(--p-text);
    }

    /* 镜头 2：AI 中心大星系（100vw 无框大舞台 + 巨型 AI 核推近） */
    #theme-tangly .tangly-cinema-s2 {
      position: relative;
      padding: clamp(2.25rem, 5vh, 3.5rem) 0 clamp(2.5rem, 5vh, 4rem);
      overflow: hidden;
    }

    #theme-tangly .tangly-galaxy-stage {
      position: relative;
      width: 100%;
      max-width: 1360px;
      margin: 0 auto;
      aspect-ratio: 1440 / 540;
      min-height: 360px;
    }

    #theme-tangly .tangly-galaxy-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    #theme-tangly .tangly-galaxy-ring {
      fill: none;
      stroke: var(--p-line-strong);
      stroke-width: 1.5;
      opacity: 0;
    }

    #theme-tangly .tangly-galaxy-ring.is-inner {
      stroke: var(--p-accent-border);
      stroke-width: 1.6;
    }

    #theme-tangly .tangly-galaxy-ray {
      fill: none;
      stroke: var(--p-accent);
      stroke-width: 2.2;
      stroke-linecap: round;
      opacity: 0;
    }

    #theme-tangly .tangly-galaxy-pulse {
      position: absolute;
      left: 50%;
      top: 50%;
      width: clamp(190px, 22vw, 310px);
      height: clamp(190px, 22vw, 310px);
      border-radius: 9999px;
      border: 1.5px solid var(--p-accent-border);
      background: radial-gradient(
        circle,
        var(--p-accent-soft) 0%,
        transparent 68%
      );
      pointer-events: none;
      transform: translate3d(-50%, -50%, 0) scale(0.4);
      opacity: 0;
      z-index: 1;
    }

    #theme-tangly .tangly-galaxy-core {
      position: absolute;
      left: 50%;
      top: 50%;
      width: clamp(128px, 14vw, 198px);
      height: clamp(128px, 14vw, 198px);
      border-radius: 9999px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: var(--p-accent);
      color: var(--p-accent-contrast);
      border: 3px solid var(--p-surface);
      box-shadow: 0 26px 72px rgba(0, 0, 0, 0.24);
      transform: translate3d(-50%, -50%, 0) scale(0.3);
      opacity: 0;
      pointer-events: none;
      z-index: 3;
    }

    #theme-tangly .tangly-galaxy-core-label {
      font-family: var(--tangly-serif);
      font-size: clamp(2.6rem, 4.4vw, 4.2rem);
      font-weight: 700;
      line-height: 1;
      letter-spacing: -0.03em;
    }

    #theme-tangly .tangly-galaxy-core-sub {
      font-family: var(--tangly-mono);
      font-size: clamp(0.62rem, 0.85vw, 0.78rem);
      opacity: 0.88;
      margin-top: 0.35rem;
      letter-spacing: 0.1em;
      white-space: nowrap;
    }

    #theme-tangly .tangly-galaxy-node {
      position: absolute;
      z-index: 5;
      transform: translate3d(-50%, -50%, 0);
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      border-radius: 9999px;
      border: 1px solid var(--p-line-strong);
      background: var(--p-surface);
      padding: 0.58rem 1.15rem;
      color: var(--p-text);
      white-space: nowrap;
      cursor: pointer;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.09);
      transition:
        border-color 180ms var(--ease-out),
        background-color 180ms var(--ease-out),
        color 180ms var(--ease-out);
    }

    #theme-tangly .tangly-galaxy-node:hover {
      border-color: var(--p-accent);
    }

    #theme-tangly .tangly-galaxy-node.is-selected {
      border-color: var(--p-accent);
      background: var(--p-accent);
      color: var(--p-accent-contrast);
    }

    #theme-tangly .tangly-galaxy-node-dot {
      width: 0.46rem;
      height: 0.46rem;
      border-radius: 9999px;
      background: var(--p-progress-end);
      flex-shrink: 0;
    }

    #theme-tangly .tangly-galaxy-node.is-selected .tangly-galaxy-node-dot {
      background: var(--p-accent-contrast);
    }

    #theme-tangly .tangly-galaxy-node-name {
      font-size: 0.92rem;
      font-weight: 700;
    }

    #theme-tangly .tangly-galaxy-node-tag {
      font-size: 0.66rem;
      letter-spacing: 0.14em;
      opacity: 0.62;
    }

    #theme-tangly .tangly-division-strip {
      max-width: 56rem;
      margin: 0 auto;
      border-top: 1px solid var(--p-line-strong);
      border-bottom: 1px solid var(--p-line);
      padding: 1.25rem 0;
    }

    #theme-tangly .tangly-division-human {
      border-top: 1px solid var(--p-line);
      padding-top: 1rem;
    }

    @media (min-width: 640px) {
      #theme-tangly .tangly-division-human {
        border-top: 0;
        padding-top: 0;
        border-left: 1px solid var(--p-line);
        padding-left: 1.5rem;
      }
    }

    /* 镜头 3：你只掌舵 + 4 步全宽流水线 */
    #theme-tangly .tangly-cinema-s3 {
      position: relative;
      padding: clamp(3.5rem, 8vh, 6rem) 0 clamp(4.5rem, 10vh, 7.5rem);
    }

    #theme-tangly .tangly-pipeline-rail {
      display: none;
    }

    @media (min-width: 1024px) {
      #theme-tangly .tangly-pipeline-rail {
        display: block;
        position: absolute;
        top: -1.15rem;
        left: 0;
        right: 0;
        height: 2px;
        background: var(--p-line);
        border-radius: 9999px;
        overflow: hidden;
      }

      #theme-tangly .tangly-pipeline-fill {
        width: 100%;
        height: 100%;
        background: linear-gradient(
          90deg,
          var(--p-accent) 0%,
          var(--p-progress-end) 100%
        );
        transform-origin: left center;
        transform: scaleX(0);
      }
    }

    #theme-tangly .tangly-pipeline-card {
      border: 1px solid var(--p-line);
      border-radius: 1rem;
      background: linear-gradient(
        180deg,
        var(--p-surface) 0%,
        var(--p-card-end) 100%
      );
      padding: 1.6rem 1.45rem;
      color: var(--p-text);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.05);
    }

    @media (max-width: 767px) {
      #theme-tangly .tangly-chaos-chip {
        padding: 0.42rem 0.78rem;
        border-radius: 0.75rem;
      }

      #theme-tangly .tangly-galaxy-stage {
        aspect-ratio: 4 / 3.4;
        min-height: 300px;
      }

      #theme-tangly .tangly-galaxy-core {
        width: 108px;
        height: 108px;
      }

      #theme-tangly .tangly-galaxy-core-label {
        font-size: 2.1rem;
      }

      #theme-tangly .tangly-galaxy-node {
        padding: 0.34rem 0.68rem;
        gap: 0.34rem;
      }

      #theme-tangly .tangly-galaxy-node-name {
        font-size: 0.74rem;
      }

      #theme-tangly .tangly-galaxy-node-tag {
        display: none;
      }
    }

    /* 跑马灯滚动驱动位移层 */
    #theme-tangly .tangly-kinetic-scroll-layer {
      display: block;
    }

    /* 非对称 Bento 个人品牌名片墙 */
    #theme-tangly .tangly-p-bento {
      position: relative;
      padding-top: clamp(4rem, 8vh, 6rem);
      padding-bottom: clamp(4rem, 8vh, 6rem);
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-bento-card {
      position: relative;
      display: flex;
      flex-direction: column;
      border: 1px solid var(--p-line);
      border-radius: 1rem;
      background: linear-gradient(
        180deg,
        var(--p-surface) 0%,
        var(--p-card-end) 100%
      );
      padding: 1.5rem;
    }

    #theme-tangly .tangly-bento-card:hover {
      border-color: var(--p-accent-border);
      background-color: var(--p-surface-elevated);
    }

    #theme-tangly .tangly-bento-card > :not(.tangly-spot-glow) {
      position: relative;
      z-index: 2;
    }

    #theme-tangly .tangly-bento-label {
      font-family: var(--tangly-mono);
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--p-accent-text);
    }

    #theme-tangly .tangly-bento-title {
      color: var(--p-text);
    }

    #theme-tangly .tangly-bento-tag {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--p-line);
      border-radius: 9999px;
      background: var(--p-tag-bg);
      padding: 0.24rem 0.65rem;
      font-family: var(--tangly-mono);
      font-size: 0.72rem;
      color: var(--p-text);
    }

    #theme-tangly .tangly-now-row {
      padding: 0.78rem 0;
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-now-row:last-child {
      border-bottom: 0;
      padding-bottom: 0;
    }

    #theme-tangly .tangly-now-stage {
      display: inline-flex;
      align-items: center;
      border-radius: 9999px;
      border: 1px solid var(--p-accent-border);
      background: var(--p-accent-soft);
      padding: 0.12rem 0.52rem;
      font-family: var(--tangly-mono);
      font-size: 0.66rem;
      color: var(--p-accent-text);
      white-space: nowrap;
    }

    #theme-tangly .tangly-matrix-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      border: 1px solid var(--p-line);
      border-radius: 0.75rem;
      background: var(--p-tag-bg);
      padding: 0.9rem 1rem;
      transition:
        border-color 180ms var(--ease-out),
        background-color 180ms var(--ease-out),
        transform 180ms var(--ease-out);
    }

    #theme-tangly .tangly-matrix-link:hover {
      border-color: var(--p-accent-border);
      background: var(--p-accent-soft);
      transform: translate3d(0, -2px, 0);
    }

    #theme-tangly .tangly-bento-divider {
      border-top: 1px solid var(--p-line);
    }

    /* 第 3 屏：我在想的问题 + 滚动文字点亮 */
    #theme-tangly .tangly-p-questions {
      position: relative;
      padding-top: clamp(4.25rem, 9vh, 6.5rem);
      padding-bottom: clamp(4.25rem, 9vh, 6.5rem);
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-scrub-text {
      color: var(--p-text);
      opacity: 0.28;
    }

    #theme-tangly .tangly-q-card {
      position: relative;
      border: 1px solid var(--p-line);
      border-radius: 1rem;
      background: linear-gradient(
        180deg,
        var(--p-surface) 0%,
        var(--p-card-end) 100%
      );
      padding: clamp(1.5rem, 2.6vw, 2rem);
    }

    #theme-tangly .tangly-q-card:hover {
      border-color: var(--p-accent-border);
      background-color: var(--p-surface-elevated);
    }

    #theme-tangly .tangly-q-title {
      position: relative;
      z-index: 2;
      font-family: var(--tangly-serif);
      font-size: clamp(1.25rem, 1.75vw, 1.5rem);
      line-height: 1.4;
      letter-spacing: -0.015em;
      font-weight: 700;
      color: var(--p-text);
    }

    #theme-tangly .tangly-q-num {
      position: relative;
      z-index: 2;
      font-family: var(--tangly-mono);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: var(--p-accent-text);
      font-variant-numeric: tabular-nums;
    }

    #theme-tangly .tangly-q-note {
      position: relative;
      z-index: 2;
    }

    /* 第 4 屏：实验进行中（编辑画报风「图上文下」卡片 + 左对齐与右侧渐隐） */
    #theme-tangly .tangly-p-lab {
      position: relative;
      padding-top: clamp(4.25rem, 9vh, 6.75rem);
      padding-bottom: clamp(4.25rem, 9vh, 6.75rem);
      border-bottom: 1px solid var(--p-line);
      overflow: hidden;
    }

    #theme-tangly .tangly-lab-nav-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2.65rem;
      height: 2.65rem;
      border-radius: 9999px;
      border: 1px solid var(--p-line-strong);
      background: var(--p-surface);
      color: var(--p-text);
      font-size: 1rem;
      cursor: pointer;
      transition:
        border-color 180ms var(--ease-out),
        background-color 180ms var(--ease-out),
        transform 140ms var(--ease-out);
    }

    #theme-tangly .tangly-lab-nav-btn:hover {
      border-color: var(--p-accent);
      background: var(--p-accent-soft);
      transform: scale(1.05);
    }

    #theme-tangly .tangly-lab-nav-btn:active {
      transform: scale(0.92);
      transition-duration: 90ms;
    }

    #theme-tangly .tangly-lab-rail-wrap {
      position: relative;
    }

    #theme-tangly .tangly-lab-track {
      display: flex;
      gap: 1.4rem;
      overflow-x: auto;
      scroll-snap-type: x proximity;
      scroll-padding-left: max(
        clamp(1.25rem, 4vw, 2.5rem),
        calc((100% - 78rem) / 2 + clamp(1.25rem, 4vw, 2.5rem))
      );
      padding: 0.6rem clamp(1.25rem, 4vw, 3.5rem) 1.15rem
        max(
          clamp(1.25rem, 4vw, 2.5rem),
          calc((100% - 78rem) / 2 + clamp(1.25rem, 4vw, 2.5rem))
        );
      scrollbar-width: none;
    }

    #theme-tangly .tangly-lab-track::-webkit-scrollbar {
      display: none;
    }

    #theme-tangly .tangly-lab-fade-right {
      display: none;
    }

    @media (min-width: 768px) {
      #theme-tangly .tangly-lab-fade-right {
        display: block;
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        width: clamp(2.5rem, 7.5vw, 7rem);
        pointer-events: none;
        z-index: 4;
        background: linear-gradient(
          to left,
          var(--p-bg) 0%,
          transparent 100%
        );
      }
    }

    #theme-tangly .tangly-lab-progress {
      margin-top: 1.1rem;
      height: 2px;
      width: 100%;
      max-width: 24rem;
      background: var(--p-line);
      border-radius: 9999px;
      overflow: hidden;
    }

    #theme-tangly .tangly-lab-progress-bar {
      width: 100%;
      height: 100%;
      background: var(--p-accent);
      transform-origin: left center;
      transform: scaleX(0.2);
    }

    #theme-tangly .tangly-exp-card {
      position: relative;
      flex: 0 0 clamp(276px, 28vw, 360px);
      scroll-snap-align: start;
      border-radius: 1.05rem;
      border: 1px solid var(--p-line);
      background: var(--p-surface);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.045);
      transition:
        border-color 220ms var(--ease-out),
        transform 280ms var(--ease-out),
        background-color 220ms var(--ease-out);
    }

    #theme-tangly .tangly-exp-card:hover {
      border-color: var(--p-accent-border);
      transform: translate3d(0, -4px, 0);
    }

    #theme-tangly .tangly-exp-media {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 10;
      overflow: hidden;
      border-bottom: 1px solid var(--p-line);
      flex-shrink: 0;
    }

    #theme-tangly .tangly-exp-watermark {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 4.5rem;
      font-weight: 700;
      letter-spacing: -0.04em;
      color: var(--p-accent-text);
      opacity: 0.14;
      pointer-events: none;
      z-index: 0;
    }

    #theme-tangly .tangly-exp-media img {
      position: relative;
      z-index: 1;
      transition: transform 620ms var(--ease-out);
    }

    #theme-tangly .tangly-exp-card:hover .tangly-exp-media img {
      transform: scale(1.06);
    }

    #theme-tangly .tangly-exp-badge {
      position: absolute;
      top: 0.8rem;
      left: 0.8rem;
      z-index: 2;
      display: inline-flex;
      align-items: center;
      padding: 0.22rem 0.62rem;
      border-radius: 9999px;
      background: var(--p-surface);
      border: 1px solid var(--p-line-strong);
      font-family: var(--tangly-mono);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: var(--p-accent-text);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }

    #theme-tangly .tangly-exp-content {
      position: relative;
      z-index: 2;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 1.25rem 1.35rem 1.15rem;
      background: var(--p-surface);
    }

    #theme-tangly .tangly-exp-meta {
      color: var(--p-muted);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    #theme-tangly .tangly-exp-title {
      color: var(--p-text);
      transition: color 180ms var(--ease-out);
    }

    #theme-tangly .tangly-exp-card:hover .tangly-exp-title {
      color: var(--p-accent-text);
    }

    #theme-tangly .tangly-exp-summary {
      color: var(--p-muted);
    }

    #theme-tangly .tangly-exp-foot {
      border-top: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-exp-arrow {
      display: inline-block;
      transition: transform 220ms var(--ease-out);
    }

    #theme-tangly .tangly-exp-card:hover .tangly-exp-arrow {
      transform: translate3d(5px, 0, 0);
    }

    /* 第 5 屏：最近的思考 */
    #theme-tangly .tangly-p-writing {
      padding-top: clamp(4.25rem, 9vh, 6.5rem);
      padding-bottom: clamp(4.25rem, 9vh, 6.5rem);
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-row {
      position: relative;
      display: block;
      padding: 1.55rem 0;
      border-top: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-row:last-child {
      border-bottom: 1px solid var(--p-line);
    }

    #theme-tangly .tangly-w-row::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: -1px;
      height: 1px;
      background: var(--p-accent);
      transform: scaleX(0);
      transform-origin: left center;
      transition: transform 340ms var(--ease-out);
      pointer-events: none;
    }

    #theme-tangly .tangly-w-row:hover::after,
    #theme-tangly .tangly-w-row:focus-visible::after {
      transform: scaleX(1);
    }

    #theme-tangly .tangly-w-body {
      transition: transform 280ms var(--ease-out);
    }

    #theme-tangly .tangly-w-row:hover .tangly-w-body {
      transform: translate3d(8px, 0, 0);
    }

    #theme-tangly .tangly-w-title {
      font-family: var(--tangly-serif);
      font-size: clamp(1.3rem, 2.3vw, 1.95rem);
      line-height: 1.3;
      font-weight: 700;
      color: var(--p-text);
      transition: color 200ms var(--ease-out);
    }

    #theme-tangly .tangly-w-row:hover .tangly-w-title {
      color: var(--p-accent-text);
    }

    #theme-tangly .tangly-w-arrow {
      display: inline-block;
      transition:
        transform 260ms var(--ease-out),
        color 200ms var(--ease-out);
    }

    #theme-tangly .tangly-w-row:hover .tangly-w-arrow {
      transform: translate3d(6px, -6px, 0);
      color: var(--p-accent-text);
    }

    #theme-tangly .tangly-w-summary {
      color: var(--p-muted);
      font-size: 0.94rem;
      line-height: 1.68;
      margin-top: 0.5rem;
    }

    /* 社交直连与一键复制邮箱胶囊 */
    #theme-tangly .tangly-connect-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      border: 1px solid var(--p-line-strong);
      border-radius: 9999px;
      background: var(--p-surface);
      padding: 0.48rem 0.95rem;
      font-family: var(--tangly-mono);
      font-size: 0.78rem;
      color: var(--p-text);
      cursor: pointer;
      transition:
        border-color 180ms var(--ease-out),
        background-color 180ms var(--ease-out),
        color 180ms var(--ease-out),
        transform 140ms var(--ease-out);
    }

    #theme-tangly .tangly-connect-pill:hover {
      border-color: var(--p-accent);
      background: var(--p-accent-soft);
      transform: translate3d(0, -1px, 0);
    }

    #theme-tangly .tangly-connect-pill:active {
      transform: scale(0.95);
      transition-duration: 90ms;
    }

    #theme-tangly .tangly-connect-pill.is-copied {
      border-color: rgba(16, 185, 129, 0.55);
      background: rgba(16, 185, 129, 0.14);
      color: #047857;
    }

    #theme-tangly[data-palette='graphite'] .tangly-connect-pill.is-copied,
    #theme-tangly[data-palette='forest'] .tangly-connect-pill.is-copied {
      color: #a7f3d0;
    }

    /* 第 6 屏：收尾舞台聚光幕启 */
    #theme-tangly .tangly-p-outro {
      position: relative;
      padding-top: clamp(4.75rem, 10vh, 7.5rem);
      padding-bottom: clamp(4.25rem, 8vh, 5.75rem);
      overflow: hidden;
    }

    #theme-tangly .tangly-p-outro-glow {
      position: absolute;
      left: 50%;
      bottom: -30%;
      transform: translate3d(-50%, 10%, 0) scale(0.75);
      opacity: 0.35;
      width: min(980px, 100vw);
      height: 520px;
      border-radius: 9999px;
      background: radial-gradient(
        ellipse 64% 58% at 50% 60%,
        var(--p-outro-warm) 0%,
        var(--p-outro-cool) 42%,
        transparent 72%
      );
      pointer-events: none;
      z-index: 0;
    }

    #theme-tangly .tangly-p-outro-title {
      font-family: var(--tangly-serif);
      font-size: clamp(2.1rem, 5.5vw, 4.5rem);
      line-height: 1.08;
      letter-spacing: -0.028em;
      font-weight: 700;
      color: var(--p-text);
      text-wrap: balance;
    }

    #theme-tangly .tangly-p-past-line {
      border-top: 1px solid var(--p-line);
      background: var(--p-band-bg);
      color: var(--p-muted);
      font-family: var(--tangly-mono);
      font-size: 0.78rem;
    }

    #theme-tangly .tangly-p-past-line a {
      color: var(--p-text);
      text-decoration: underline;
      text-decoration-color: var(--p-line-strong);
      text-underline-offset: 4px;
      transition:
        color 180ms var(--ease-out),
        text-decoration-color 180ms var(--ease-out);
    }

    #theme-tangly .tangly-p-past-line a:hover {
      color: var(--p-accent-text);
      text-decoration-color: var(--p-accent);
    }

    #theme-tangly .tangly-w-skeleton {
      height: 1.35rem;
      border-radius: 0.375rem;
      background: var(--p-line);
    }

    /* 尊重减少动效偏好与 TANGLY_MOTION_LEVEL='off' */
    #theme-tangly .tangly-poster[data-motion='off'] * {
      animation: none !important;
      transition: none !important;
    }

    #theme-tangly .tangly-poster[data-motion='off'] .tangly-scrub-text,
    #theme-tangly .tangly-poster[data-motion='off'] .tangly-p-outro-glow {
      opacity: 1 !important;
      transform: none !important;
    }

    @media (prefers-reduced-motion: reduce) {
      #theme-tangly .tangly-orb,
      #theme-tangly .tangly-p-kicker-dot,
      #theme-tangly .tangly-kinetic-track,
      #theme-tangly .tangly-p-btn-primary::after,
      #theme-tangly .tangly-p-hero-title .tangly-reveal-line,
      #theme-tangly .tangly-p-hero-kicker-anim,
      #theme-tangly .tangly-p-hero-intro,
      #theme-tangly .tangly-p-hero-actions,
      #theme-tangly .tangly-live-card,
      #theme-tangly .tangly-hero-proof {
        animation: none !important;
      }

      #theme-tangly .tangly-kinetic-track {
        width: auto;
        flex-wrap: wrap;
        justify-content: center;
      }

      #theme-tangly .tangly-kinetic-dup {
        display: none;
      }

      #theme-tangly .tangly-scrub-text,
      #theme-tangly .tangly-p-outro-glow {
        opacity: 1 !important;
        transform: none !important;
      }
    }
  `}</style>
)

export default PosterStyle
