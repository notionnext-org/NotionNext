/* eslint-disable react/no-unknown-property */
import { themeConsoleStyle } from '@/lib/themeConsoleStyle'
import CONFIG from './config'

/**
 * Editorial 主题全局样式（严格遵循 NotionNext 原生浅/深双模机制）
 * - 浅色模式（默认）：暖纸白编辑刊物风
 * - 深色模式（.dark）：碳黑电影杂志风（1:1 延续 tangly1024.com）
 */
const Style = () => {
  return (
    <style jsx global>{`
      ${themeConsoleStyle('editorial', CONFIG)}

      /* 浅色模式（暖纸白现代刊物） */
      #theme-editorial {
        --ed-bg: var(--editorial-console-bg);
        --ed-surface: var(--editorial-console-card);
        --ed-surface-alt: #efede7;
        --ed-card: var(--editorial-console-card);
        --ed-text: var(--editorial-console-text);
        --ed-muted: var(--editorial-console-text-secondary);
        --ed-subtle: #88857d;
        --ed-line: rgba(20, 20, 20, 0.1);
        --ed-line-strong: rgba(20, 20, 20, 0.22);
        --ed-accent: var(--editorial-console-primary);
        --ed-accent-soft: color-mix(in srgb, var(--ed-accent) 10%, transparent);
        --ed-accent-glow: color-mix(in srgb, var(--ed-accent) 18%, transparent);
        --ed-btn-fg: #ffffff;
        --ed-serif: 'Noto Serif SC', 'Songti SC', 'STSong', Georgia, serif;
        --ed-mono:
          ui-monospace, 'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas,
          monospace;
        --ed-sans:
          -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
          'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', sans-serif;

        background-color: var(--ed-bg);
        color: var(--ed-text);
        font-family: var(--ed-sans);
        -webkit-font-smoothing: antialiased;
      }

      /* 深色模式（碳黑电影杂志，1:1 延续主站 tangly1024.com） */
      .dark #theme-editorial {
        --ed-bg: var(--editorial-console-bg);
        --ed-surface: var(--editorial-console-card);
        --ed-surface-alt: #0b0c10;
        --ed-card: var(--editorial-console-card);
        --ed-text: var(--editorial-console-text);
        --ed-muted: var(--editorial-console-text-secondary);
        --ed-subtle: #69665f;
        --ed-line: rgba(255, 255, 255, 0.09);
        --ed-line-strong: rgba(255, 255, 255, 0.18);
        --ed-accent: var(--editorial-console-primary);
        --ed-accent-soft: color-mix(in srgb, var(--ed-accent) 12%, transparent);
        --ed-accent-glow: color-mix(in srgb, var(--ed-accent) 24%, transparent);
        --ed-btn-fg: #07070a;
      }

      .dark body {
        background-color: #07070a;
      }

      /* 滚动条 */
      html::-webkit-scrollbar {
        width: 10px;
      }

      html::-webkit-scrollbar-track {
        background: transparent;
      }

      html::-webkit-scrollbar-thumb {
        background: rgba(140, 136, 128, 0.35);
        border-radius: 9999px;
      }

      /* 排版基础 */
      #theme-editorial .ed-serif {
        font-family: var(--ed-serif);
      }

      #theme-editorial .ed-mono {
        font-family: var(--ed-mono);
        font-variant-numeric: tabular-nums;
      }

      #theme-editorial .ed-muted {
        color: var(--ed-muted);
      }

      #theme-editorial .ed-subtle {
        color: var(--ed-subtle);
      }

      #theme-editorial .ed-container {
        margin-left: auto;
        margin-right: auto;
        width: 100%;
        max-width: 85rem;
        padding-left: clamp(1.25rem, 3.5vw, 2.5rem);
        padding-right: clamp(1.25rem, 3.5vw, 2.5rem);
      }

      /* 顶部粘性毛玻璃导航栏 */
      #theme-editorial .ed-header {
        position: sticky;
        top: var(--tangly-matrix-bar-offset, 0px);
        z-index: 40;
        background: color-mix(in srgb, var(--ed-bg) 85%, transparent);
        backdrop-filter: saturate(140%) blur(14px);
        -webkit-backdrop-filter: saturate(140%) blur(14px);
        border-bottom: 1px solid var(--ed-line);
      }

      #theme-editorial .ed-nav-link {
        color: var(--ed-muted);
        transition: color 0.18s ease;
      }

      #theme-editorial .ed-nav-link:hover,
      #theme-editorial .ed-nav-link.is-active {
        color: var(--ed-text);
      }

      /* 胶囊按钮与图标按钮：不声明 display，由 Tailwind 响应式类精确控制 */
      #theme-editorial .ed-pill-link {
        border: 1px solid var(--ed-line);
        border-radius: 9999px;
        padding: 0.32rem 0.85rem;
        font-family: var(--ed-mono);
        font-size: 0.72rem;
        font-weight: 500;
        color: var(--ed-muted);
        background: var(--ed-surface);
        white-space: nowrap;
        transition: border-color 0.18s ease, color 0.18s ease;
      }

      #theme-editorial .ed-pill-link:hover {
        border-color: var(--ed-line-strong);
        color: var(--ed-text);
      }

      #theme-editorial .ed-pill-dot {
        width: 0.4rem;
        height: 0.4rem;
        border-radius: 9999px;
        background: var(--ed-accent);
        box-shadow: 0 0 8px var(--ed-accent-glow);
        flex-shrink: 0;
      }

      #theme-editorial .ed-icon-btn {
        height: 2.15rem;
        width: 2.15rem;
        border: 1px solid var(--ed-line);
        border-radius: 0.5rem;
        color: var(--ed-muted);
        background: var(--ed-surface);
        cursor: pointer;
        transition: border-color 0.18s ease, color 0.18s ease;
      }

      #theme-editorial .ed-icon-btn:hover {
        border-color: var(--ed-line-strong);
        color: var(--ed-text);
      }

      /* 阅读进度条 */
      #theme-editorial .ed-progress-wrap {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 2px;
        z-index: 60;
        pointer-events: none;
        background: transparent;
      }

      #theme-editorial .ed-progress-bar {
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, var(--ed-accent) 0%, #ffb347 100%);
        transform-origin: left center;
        transition: transform 0.08s linear;
      }

      /* 节标题 Kicker */
      #theme-editorial .ed-kicker {
        font-family: var(--ed-mono);
        font-size: 0.7rem;
        font-weight: 600;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--ed-muted);
      }

      #theme-editorial .ed-kicker-dot {
        width: 0.38rem;
        height: 0.38rem;
        border-radius: 9999px;
        background: var(--ed-accent);
        flex-shrink: 0;
      }

      /* 克制杂志卡片 */
      #theme-editorial .ed-surface-card {
        border: 1px solid var(--ed-line);
        border-radius: 0.875rem;
        background: var(--ed-surface);
        transition: border-color 0.22s ease, transform 0.22s ease;
      }

      #theme-editorial .ed-surface-card:hover {
        border-color: var(--ed-line-strong);
        transform: translateY(-2px);
      }

      /* 同材质导语 / 公告面板（浅色为暖纸白微纹面板，深色为碳黑微光面板） */
      #theme-editorial .ed-hero-panel {
        position: relative;
        overflow: hidden;
        border-radius: 0.875rem;
        border: 1px solid var(--ed-line);
        background-color: var(--ed-surface);
        background-image:
          radial-gradient(circle at 88% 12%, var(--ed-accent-soft), transparent 52%),
          radial-gradient(rgba(140, 136, 128, 0.1) 1px, transparent 1px);
        background-size: 100% 100%, 18px 18px;
      }

      /* 图片轻量缩放 */
      #theme-editorial .ed-media-img {
        transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      }

      #theme-editorial .group:hover .ed-media-img {
        transform: scale(1.03);
      }

      /* 主按钮与次按钮 */
      #theme-editorial .ed-btn-primary {
        min-height: 2.35rem;
        padding: 0 1.25rem;
        border-radius: 9999px;
        background: var(--ed-accent);
        color: var(--ed-btn-fg);
        font-size: 0.85rem;
        font-weight: 700;
        transition: opacity 0.18s ease, transform 0.18s ease;
      }

      #theme-editorial .ed-btn-primary:hover {
        opacity: 0.92;
        transform: translateY(-1px);
      }

      #theme-editorial .ed-btn-secondary {
        min-height: 2.25rem;
        padding: 0 1rem;
        border-radius: 9999px;
        border: 1px solid var(--ed-line);
        background: var(--ed-surface);
        color: var(--ed-text);
        font-size: 0.8rem;
        font-weight: 500;
        transition: border-color 0.18s ease, color 0.18s ease;
      }

      #theme-editorial .ed-btn-secondary:hover {
        border-color: var(--ed-line-strong);
        color: var(--ed-accent);
      }

      /* 低调标签芯片 */
      #theme-editorial .ed-tag-chip {
        border: 1px solid var(--ed-line);
        border-radius: 9999px;
        background: transparent;
        color: var(--ed-muted);
        padding: 0.18rem 0.65rem;
        font-family: var(--ed-mono);
        font-size: 0.72rem;
        white-space: nowrap;
        transition: border-color 0.16s ease, color 0.16s ease;
      }

      #theme-editorial .ed-tag-chip:hover,
      #theme-editorial .ed-tag-chip.is-active {
        border-color: var(--ed-accent);
        color: var(--ed-accent);
      }

      /* 交替章节底色 */
      #theme-editorial .ed-band-alt {
        background-color: var(--ed-surface-alt);
      }

      /* Notion 正文阅读系统（全面重塑 notion-render，浅/深双模浑然一体） */
      #theme-editorial #article-wrapper .notion {
        color: var(--ed-text);
        font-size: 1.02rem;
        line-height: 1.85;
      }

      #theme-editorial #article-wrapper .notion-text {
        padding: 0.22rem 0 !important;
        margin: 0.42rem 0 !important;
        color: var(--ed-text);
        line-height: 1.85;
      }

      #theme-editorial #article-wrapper .notion b,
      #theme-editorial #article-wrapper .notion strong {
        font-weight: 650;
        color: var(--ed-text);
      }

      #theme-editorial #article-wrapper .notion-h {
        font-family: var(--ed-serif);
        color: var(--ed-text);
        font-weight: 700;
        letter-spacing: -0.02em;
        scroll-margin-top: 5.5rem;
      }

      #theme-editorial #article-wrapper .notion-h1 {
        font-size: clamp(1.6rem, 2.5vw, 2rem);
        line-height: 1.3;
        margin-top: 2.5rem;
        margin-bottom: 0.9rem;
      }

      #theme-editorial #article-wrapper .notion-h2 {
        font-size: clamp(1.35rem, 2vw, 1.65rem);
        line-height: 1.35;
        margin-top: 2.35rem;
        margin-bottom: 0.85rem;
        padding-bottom: 0.45rem;
        border-bottom: 1px solid var(--ed-line);
      }

      #theme-editorial #article-wrapper .notion-h3 {
        font-size: 1.16rem;
        line-height: 1.45;
        margin-top: 1.75rem;
        margin-bottom: 0.55rem;
      }

      #theme-editorial #article-wrapper .notion-h:first-child {
        margin-top: 0;
      }

      #theme-editorial #article-wrapper .notion-link {
        color: var(--ed-accent) !important;
        border-bottom: 1px solid color-mix(in srgb, var(--ed-accent) 42%, transparent) !important;
        opacity: 1 !important;
        transition: border-color 0.16s ease;
      }

      #theme-editorial #article-wrapper .notion-link:hover {
        border-bottom-color: var(--ed-accent) !important;
      }

      /* 书签与外链卡片：圆角细边 + 同材质表面，替换惨白粗框 */
      #theme-editorial #article-wrapper .notion-bookmark,
      #theme-editorial #article-wrapper .notion-external-block {
        margin: 1.15rem 0 !important;
        border: 1px solid var(--ed-line) !important;
        border-radius: 0.875rem !important;
        background: var(--ed-surface) !important;
        color: var(--ed-text) !important;
        overflow: hidden;
        transition: border-color 0.2s ease, transform 0.2s ease;
      }

      #theme-editorial #article-wrapper .notion-bookmark:hover,
      #theme-editorial #article-wrapper .notion-external-block:hover {
        border-color: var(--ed-line-strong) !important;
        transform: translateY(-1px);
      }

      #theme-editorial #article-wrapper .notion-bookmark > div:first-child {
        padding: 1rem 1.25rem !important;
        color: var(--ed-text) !important;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 0.28rem;
      }

      #theme-editorial #article-wrapper .notion-bookmark-title,
      #theme-editorial #article-wrapper .notion-external-title {
        font-family: var(--ed-serif);
        font-size: 0.96rem !important;
        font-weight: 600;
        line-height: 1.45 !important;
        color: var(--ed-text) !important;
        min-height: auto !important;
        margin-bottom: 0 !important;
        transition: color 0.18s ease;
      }

      #theme-editorial #article-wrapper .notion-bookmark:hover .notion-bookmark-title,
      #theme-editorial #article-wrapper .notion-external-block:hover .notion-external-title {
        color: var(--ed-accent) !important;
      }

      #theme-editorial #article-wrapper .notion-bookmark-description,
      #theme-editorial #article-wrapper .notion-external-subtitle {
        font-size: 0.82rem !important;
        line-height: 1.55 !important;
        color: var(--ed-muted) !important;
        opacity: 1 !important;
        height: auto !important;
        max-height: 2.65rem;
      }

      #theme-editorial #article-wrapper .notion-bookmark-link {
        margin-top: 0.28rem !important;
        width: auto !important;
        max-width: 100%;
        align-items: center;
        gap: 0.45rem;
      }

      #theme-editorial #article-wrapper .notion-bookmark-link > img {
        width: 14px !important;
        height: 14px !important;
        min-width: 14px !important;
        border-radius: 3px;
        margin-right: 0 !important;
      }

      #theme-editorial #article-wrapper .notion-bookmark-link > div {
        font-family: var(--ed-mono);
        font-size: 0.72rem !important;
        color: var(--ed-subtle) !important;
      }

      #theme-editorial #article-wrapper .notion-bookmark-image {
        flex: 0 0 32% !important;
        min-width: 144px;
        max-width: 230px;
        border-left: 1px solid var(--ed-line);
        background: var(--ed-surface-alt);
      }

      /* 原生表格：圆角框 + 柔感表头 + 极细边框 + 自适应换行 */
      #theme-editorial #article-wrapper .notion-simple-table {
        display: block !important;
        width: 100% !important;
        overflow-x: auto !important;
        margin: 1.25rem 0 !important;
        border: 1px solid var(--ed-line) !important;
        border-radius: 0.75rem !important;
        background: var(--ed-surface) !important;
        white-space: normal !important;
        font-size: 0.88rem;
      }

      #theme-editorial #article-wrapper .notion-simple-table > tbody {
        display: table !important;
        width: 100% !important;
        border-collapse: collapse;
      }

      #theme-editorial #article-wrapper .notion-simple-table td {
        border: 0 !important;
        border-bottom: 1px solid var(--ed-line) !important;
        border-right: 1px solid var(--ed-line) !important;
        padding: 0.72rem 0.95rem !important;
        vertical-align: top;
        color: var(--ed-text) !important;
        line-height: 1.6;
        white-space: normal !important;
      }

      #theme-editorial #article-wrapper .notion-simple-table td:last-child {
        border-right: 0 !important;
      }

      #theme-editorial #article-wrapper .notion-simple-table tr:last-child td {
        border-bottom: 0 !important;
      }

      #theme-editorial #article-wrapper .notion-simple-table-header,
      #theme-editorial #article-wrapper .notion-simple-table tr:first-child td,
      #theme-editorial #article-wrapper .notion-simple-table tr.notion-simple-table-header td,
      #theme-editorial #article-wrapper .notion-simple-table tr:first-child td.notion-simple-table-header {
        background: var(--ed-surface-alt) !important;
        color: var(--ed-muted) !important;
        font-family: var(--ed-mono);
        font-size: 0.78rem;
        font-weight: 600;
        letter-spacing: 0.03em;
        white-space: nowrap !important;
      }

      #theme-editorial #article-wrapper .notion-simple-table tr:not(:first-child):hover td {
        background: color-mix(in srgb, var(--ed-surface-alt) 55%, transparent);
      }

      #theme-editorial #article-wrapper .notion-simple-table-cell {
        padding: 0 !important;
      }

      /* 行内代码与代码块 */
      #theme-editorial #article-wrapper .notion-inline-code {
        font-family: var(--ed-mono) !important;
        font-size: 0.84em !important;
        color: var(--ed-accent) !important;
        background: var(--ed-accent-soft) !important;
        border: 1px solid color-mix(in srgb, var(--ed-accent) 22%, transparent);
        border-radius: 0.375rem !important;
        padding: 0.14em 0.42em !important;
        font-weight: 500;
      }

      #theme-editorial #article-wrapper .notion-code {
        border-radius: 0.875rem !important;
        border: 1px solid var(--ed-line) !important;
        background: var(--ed-surface) !important;
        margin: 1.25rem 0 !important;
        padding: 1.35rem 1.25rem !important;
        font-family: var(--ed-mono) !important;
        font-size: 0.86rem !important;
        line-height: 1.7;
      }

      /* 引用、提示框、列表、分割线、折叠块与图片图注 */
      #theme-editorial #article-wrapper .notion-quote,
      .dark #theme-editorial #article-wrapper .notion-quote {
        margin: 1.25rem 0 !important;
        padding: 0.95rem 1.25rem !important;
        border: 0 !important;
        border-left: 3px solid var(--ed-accent) !important;
        border-radius: 0 0.75rem 0.75rem 0 !important;
        background: var(--ed-surface) !important;
        color: var(--ed-text) !important;
        font-size: 1rem;
        line-height: 1.8;
      }

      #theme-editorial #article-wrapper .notion-callout,
      .dark #theme-editorial #article-wrapper .notion-callout {
        margin: 1.25rem 0 !important;
        padding: 1rem 1.2rem !important;
        border: 1px solid var(--ed-line) !important;
        border-radius: 0.875rem !important;
        background: var(--ed-surface) !important;
        color: var(--ed-text) !important;
      }

      #theme-editorial #article-wrapper .notion-callout .notion-callout-text,
      #theme-editorial #article-wrapper .notion-callout .notion-text,
      .dark #theme-editorial #article-wrapper .notion-callout .notion-callout-text,
      .dark #theme-editorial #article-wrapper .notion-callout .notion-text {
        color: var(--ed-text) !important;
      }

      #theme-editorial #article-wrapper .notion-list {
        margin: 0.75rem 0 !important;
        padding-inline-start: 1.45rem !important;
      }

      #theme-editorial #article-wrapper .notion-list li {
        padding: 0.25rem 0 !important;
        color: var(--ed-text);
        line-height: 1.8;
      }

      #theme-editorial #article-wrapper .notion-list li::marker {
        color: var(--ed-accent);
      }

      #theme-editorial #article-wrapper .notion-hr {
        border: 0 !important;
        border-top: 1px solid var(--ed-line) !important;
        margin: 2rem 0 !important;
      }

      #theme-editorial #article-wrapper .notion-toggle {
        margin: 0.75rem 0;
        padding: 0.6rem 0.95rem;
        border: 1px solid var(--ed-line);
        border-radius: 0.75rem;
        background: var(--ed-surface);
      }

      #theme-editorial #article-wrapper .notion-asset-wrapper {
        margin: 1.5rem 0 !important;
      }

      #theme-editorial #article-wrapper .notion-asset-wrapper img {
        border-radius: 0.75rem;
        border: 1px solid var(--ed-line);
      }

      #theme-editorial #article-wrapper .notion-asset-caption {
        margin-top: 0.6rem;
        text-align: center;
        font-family: var(--ed-mono);
        font-size: 0.78rem;
        color: var(--ed-muted);
      }

      #theme-editorial .ed-cta-panel .notion,
      #theme-editorial .ed-cta-panel .notion-text {
        color: var(--ed-text) !important;
      }

      #theme-editorial .ed-cta-panel a {
        color: var(--ed-accent) !important;
      }

      /* 页脚 */
      #theme-editorial .ed-footer {
        background-color: var(--ed-surface-alt);
        color: var(--ed-muted);
        border-top: 1px solid var(--ed-line);
      }

      #theme-editorial .ed-footer a {
        color: var(--ed-muted);
        transition: color 0.16s ease;
      }

      #theme-editorial .ed-footer a:hover {
        color: var(--ed-text);
      }

      @media (prefers-reduced-motion: reduce) {
        #theme-editorial .ed-surface-card,
        #theme-editorial .ed-media-img,
        #theme-editorial .ed-progress-bar {
          transition: none !important;
        }
        #theme-editorial .ed-surface-card:hover,
        #theme-editorial .group:hover .ed-media-img {
          transform: none !important;
        }
      }
    `}</style>
  )
}

export { Style }
