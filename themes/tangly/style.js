import { themeConsoleStyle } from '@/lib/themeConsoleStyle'
import CONFIG from './config'

/**
 * Tangly 主题全局样式（极简编辑风）
 */
const Style = ({ accentOverride = '' }) => (
  <style jsx global>{`
    ${themeConsoleStyle('tangly', CONFIG)}

    #theme-tangly {
      --tangly-accent: ${accentOverride || 'var(--tangly-console-primary)'};
      --tangly-accent-soft: color-mix(
        in srgb,
        var(--tangly-accent) 9%,
        transparent
      );
      --tangly-hairline: var(--tangly-console-border);
      --tangly-container: 67.5rem; /* 1080px */
      --tangly-prose: 45rem; /* 720px */
      background: var(--tangly-console-bg);
      color: var(--tangly-console-text);
      font-family:
        -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
        'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', sans-serif;
      -webkit-font-smoothing: antialiased;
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

    /* 顶栏 */
    #theme-tangly .tangly-header {
      position: sticky;
      top: 0;
      z-index: 30;
      background: color-mix(in srgb, var(--tangly-console-bg) 86%, transparent);
      backdrop-filter: saturate(140%) blur(12px);
      border-bottom: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .tangly-nav-link {
      color: var(--tangly-console-text-secondary);
      transition: color 0.16s ease;
    }

    #theme-tangly .tangly-nav-link:hover {
      color: var(--tangly-console-text);
    }

    #theme-tangly .tangly-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      border: 1px solid var(--tangly-hairline);
      border-radius: 9999px;
      padding: 0.2rem 0.65rem;
      font-size: 0.75rem;
      color: var(--tangly-console-text-secondary);
      white-space: nowrap;
    }

    #theme-tangly .tangly-status-dot {
      width: 0.4rem;
      height: 0.4rem;
      border-radius: 9999px;
      background: var(--tangly-accent);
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
      background: transparent;
      transition:
        border-color 0.16s ease,
        color 0.16s ease;
    }

    #theme-tangly .tangly-icon-btn:hover {
      border-color: var(--tangly-console-text);
      color: var(--tangly-console-text);
    }

    /* 首屏 */
    #theme-tangly .tangly-hero {
      padding-top: clamp(3.5rem, 8vw, 6.5rem);
      padding-bottom: clamp(3rem, 6vw, 5rem);
      border-bottom: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .tangly-hero-title {
      font-size: clamp(2.5rem, 6vw, 4.5rem);
      line-height: 1.08;
      letter-spacing: -0.03em;
      font-weight: 700;
      color: var(--tangly-console-text);
    }

    #theme-tangly .tangly-hero-tagline {
      font-size: clamp(1.25rem, 2.6vw, 1.75rem);
      line-height: 1.45;
      letter-spacing: -0.015em;
      font-weight: 500;
      color: var(--tangly-console-text);
    }

    #theme-tangly .tangly-kicker {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--tangly-accent);
    }

    /* 按钮 */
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
      transition: opacity 0.16s ease;
    }

    .dark #theme-tangly .tangly-btn-primary {
      color: #0a0a0a;
    }

    #theme-tangly .tangly-btn-primary:hover {
      opacity: 0.88;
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
      background: transparent;
      color: var(--tangly-console-text);
      font-size: 0.875rem;
      font-weight: 500;
      transition:
        border-color 0.16s ease,
        background-color 0.16s ease;
    }

    #theme-tangly .tangly-btn-secondary:hover {
      border-color: var(--tangly-console-text);
      background: var(--tangly-console-card);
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
      margin-bottom: 2rem;
    }

    #theme-tangly .tangly-section-index {
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--tangly-accent);
    }

    #theme-tangly .tangly-section-title {
      margin-top: 0.5rem;
      font-size: clamp(1.5rem, 3vw, 2rem);
      line-height: 1.2;
      letter-spacing: -0.02em;
      font-weight: 600;
    }

    /* 卡片：去阴影，仅细边框与留白 */
    #theme-tangly .tangly-card {
      border: 1px solid var(--tangly-hairline);
      border-radius: 0.75rem;
      background: var(--tangly-console-card);
      padding: 1.5rem;
      transition:
        border-color 0.16s ease,
        transform 0.16s ease;
    }

    #theme-tangly .tangly-card:hover {
      border-color: color-mix(
        in srgb,
        var(--tangly-console-text) 35%,
        transparent
      );
      transform: translateY(-1px);
    }

    #theme-tangly .tangly-metric-badge {
      display: inline-flex;
      align-items: center;
      border-radius: 0.375rem;
      background: var(--tangly-accent-soft);
      color: var(--tangly-accent);
      padding: 0.18rem 0.55rem;
      font-size: 0.75rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    /* 文章行 */
    #theme-tangly .tangly-post-row {
      display: block;
      padding: 1.25rem 0;
      border-top: 1px solid var(--tangly-hairline);
      transition: border-color 0.16s ease;
    }

    #theme-tangly .tangly-post-row:last-child {
      border-bottom: 1px solid var(--tangly-hairline);
    }

    #theme-tangly .tangly-post-row:hover .tangly-post-title {
      color: var(--tangly-accent);
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    #theme-tangly .tangly-post-row:hover .tangly-arrow {
      transform: translate(2px, -2px);
      color: var(--tangly-accent);
    }

    #theme-tangly .tangly-arrow {
      display: inline-block;
      transition:
        transform 0.16s ease,
        color 0.16s ease;
    }

    /* 文章详情页 */
    #theme-tangly .tangly-post-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      border-bottom: 1px solid var(--tangly-hairline);
      padding-bottom: 1rem;
      margin-bottom: 2rem;
      font-size: 0.8125rem;
    }

    #theme-tangly .notion {
      color: var(--tangly-console-text);
    }

    /* 社交链接 pill */
    #theme-tangly .tangly-social-link {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      border: 1px solid var(--tangly-hairline);
      border-radius: 0.5rem;
      padding: 0.45rem 0.85rem;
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
  `}</style>
)

export default Style
