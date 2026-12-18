import CONFIG from './config'
import { themeConsoleStyle } from '@/lib/themeConsoleStyle'

/**
 * Endspace Theme - Global Styles (JSX)
 * Light Industrial / Endfield-inspired aesthetic
 */

export const Style = () => {
  return (
    <style jsx global>{`
      /* ============================================
         CSS Custom Properties - Light Industrial Theme
         ============================================ */
      :root {
        /* Ethereal Whites & Grays */
        --endspace-bg-base-light: #fafafa;
        --endspace-bg-base-dark: #09090b;
        --endspace-bg-primary-light: #ffffff;
        --endspace-bg-primary-dark: #18181b;
        --endspace-bg-base: #fafafa;
        --endspace-bg-primary: #ffffff;
        --endspace-bg-secondary: #f4f4f5;
        --endspace-bg-tertiary: #e4e4e7;

        /* Dark Text (High Contrast) */
        --endspace-text-primary-light: #18181b;
        --endspace-text-primary-dark: #f4f4f5;
        --endspace-text-secondary-light: #52525b;
        --endspace-text-secondary-dark: #d4d4d8;
        --endspace-text-primary: #18181b;
        --endspace-text-secondary: #52525b;
        --endspace-text-muted: #a1a1aa;

        /* Accents (Subtle Industrialism) -> Converted to Yellow Suite */
        --endspace-accent-yellow-light: #FBFB45;
        --endspace-accent-yellow-dark: #fef08a;
        --endspace-accent-yellow: #FBFB45;
        --endspace-accent-yellow-dim-light: rgba(251, 251, 69, 0.15);
        --endspace-accent-yellow-dim-dark: rgba(254, 240, 138, 0.18);
        --endspace-accent-yellow-dim: rgba(251, 251, 69, 0.15);
        --endspace-accent-cyan: #FBFB45; /* OVERRIDE: Cyan usage -> Yellow 500 */
        --endspace-accent-cyan-dim: rgba(251, 251, 69, 0.1); /* OVERRIDE: Cyan dim -> Yellow dim */

        /* Borders & Lines */
        --endspace-border-base-light: #e4e4e7;
        --endspace-border-base-dark: #3f3f46;
        --endspace-border-base: #e4e4e7;
        --endspace-border-active: #FBFB45; /* Active border -> Yellow */
        --endspace-grid-color: rgba(0,0,0,0.03);

        /* Shadows - Enhanced 3D Depth */
        --endspace-shadow-base:
          0 1px 2px rgba(0, 0, 0, 0.04),
          0 2px 4px rgba(0, 0, 0, 0.04),
          0 4px 8px rgba(0, 0, 0, 0.04);
        --endspace-shadow-hover:
          0 4px 8px rgba(0, 0, 0, 0.08),
          0 8px 16px rgba(0, 0, 0, 0.06),
          0 16px 32px rgba(0, 0, 0, 0.04),
          0 0 0 1px var(--endspace-accent-yellow);
      }

      /* ============================================
         Viewport Scaling (Responsive Font Size)
         ============================================ */
      html {
        /* CSS fallback for viewport scaling when JS not loaded */
        /* Desktop: scale based on viewport width relative to 1440px base (larger content) */
        font-size: clamp(14px, calc(16px * (100vw / 1440)), 24px);
      }

      /* Portrait/Mobile orientation: different scaling base */
      @media (orientation: portrait), (max-width: 767px) {
        html {
          font-size: clamp(14px, calc(16px * (100vw / 390)), 20px);
        }
      }

      /* ============================================
         Global Base Styles
         ============================================ */
      .dark #theme-endspace {
        --endspace-bg-base: var(--endspace-bg-base-dark);
        --endspace-bg-primary: var(--endspace-bg-primary-dark);
        --endspace-bg-secondary: #27272a;
        --endspace-bg-tertiary: #3f3f46;
        --endspace-text-primary: var(--endspace-text-primary-dark);
        --endspace-text-secondary: var(--endspace-text-secondary-dark);
        --endspace-text-muted: #a1a1aa;
        --endspace-border-base: var(--endspace-border-base-dark);
        --endspace-accent-yellow: var(--endspace-accent-yellow-dark);
        --endspace-accent-yellow-dim: var(--endspace-accent-yellow-dim-dark);
        --endspace-grid-color: rgba(255, 255, 255, 0.04);
      }

      #theme-endspace {
        --endspace-bg-base: var(--endspace-bg-base-light);
        --endspace-bg-primary: var(--endspace-bg-primary-light);
        --endspace-text-primary: var(--endspace-text-primary-light);
        --endspace-text-secondary: var(--endspace-text-secondary-light);
        --endspace-border-base: var(--endspace-border-base-light);
        --endspace-accent-yellow: var(--endspace-accent-yellow-light);
        --endspace-accent-yellow-dim: var(--endspace-accent-yellow-dim-light);
        --endspace-accent-cyan: var(--endspace-accent-yellow);
        --endspace-accent-cyan-dim: var(--endspace-accent-yellow-dim);
        --endspace-border-active: var(--endspace-accent-yellow);
        background-color: var(--endspace-bg-base);
        color: var(--endspace-text-primary);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        overflow-x: hidden;
      }

      /* Keep the light at the exact hit point even when the trail is idle. */
      @media (any-pointer: fine) and (forced-colors: none) {
        #theme-endspace,
        #theme-endspace * {
          cursor: url('/svg/endspace-cursor.svg') 16 16, auto !important;
        }
      }

      .endspace-cursor-fx {
        position: fixed;
        inset: 0;
        z-index: 2147483646;
        pointer-events: none;
        filter: brightness(0);
      }

      .dark .endspace-cursor-fx {
        filter: brightness(0) drop-shadow(0 0 1px rgb(255 255 255 / 85%));
      }

      /* Technical Grid Background */
      #theme-endspace::before {
        content: '';
        position: fixed;
        inset: 0;
        background-image:
          linear-gradient(var(--endspace-grid-color) 1px, transparent 1px),
          linear-gradient(90deg, var(--endspace-grid-color) 1px, transparent 1px);
        background-size: 40px 40px;
        z-index: -1;
        pointer-events: none;
      }

      /* ============================================
         Typography & Technical Text
         ============================================ */
      .tech-text {
        font-family: 'JetBrains Mono', 'Courier New', monospace;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        font-weight: 500;
      }

      .tech-num {
        font-family: 'Oswald', sans-serif;
        letter-spacing: 1px;
      }

      .endspace-search-highlight {
        color: #a16207;
        background: linear-gradient(90deg, rgba(251, 251, 69, 0.2), rgba(251, 191, 36, 0.35));
        padding: 0 0.25rem;
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }

      .archive-section {
        position: relative;
      }

      .endspace-section-title {
        color: #E8E8EA !important;
        width: 100%;
        gap: 1rem;
        margin-bottom: 1.5rem;
        padding-bottom: 0.75rem;
        border-bottom: 1px solid var(--endspace-border-base) !important;
        justify-content: flex-start;
      }

      #theme-endspace .endspace-section-title,
      #theme-endspace .endspace-section-title * {
        color: #E8E8EA !important;
      }

      .endspace-section-meta {
        color: var(--endspace-text-secondary);
        font-size: 0.9rem;
        font-weight: 500;
        letter-spacing: 0.04em;
        padding-top: 1.35rem;
        white-space: nowrap;
      }

      .endspace-archive-heading {
        position: relative;
        display: flex;
        align-items: flex-end;
        gap: 0.75rem;
        width: 100%;
        margin-bottom: 1.5rem;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid var(--endspace-border-base) !important;
      }

      .endspace-archive-heading-title {
        color: #E8E8EA !important;
        position: relative;
        z-index: 10;
      }

      @media (max-width: 767px) {
        .endspace-section-title {
          align-items: flex-start;
          flex-direction: column;
          gap: 0.25rem;
        }

        .endspace-section-meta {
          padding-top: 0;
        }

        .endspace-archive-heading {
          align-items: flex-start;
          flex-direction: column;
          gap: 0.25rem;
        }
      }

      /* ============================================
         "Float" Container Styles (Glassmorphism -> Solid Block)
         ============================================ */
      .endspace-frame {
        background: var(--endspace-bg-primary); /* Solid background for floating block effect */
        border: 1px solid var(--endspace-border-base);
        position: relative;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow:
           0 10px 30px -10px rgba(0,0,0,0.1),
           0 4px 6px -2px rgba(0,0,0,0.05); /* Enhanced shadow for lift */
        z-index: 10;
      }

      /* Corner Markers (Minimalist L-shape) */
      .endspace-frame::before {
        content: '';
        position: absolute;
        top: -1px; left: -1px;
        width: 0; height: 0;
        border-top: 3px solid var(--endspace-text-primary);
        border-left: 3px solid var(--endspace-text-primary);
        transition: all 0.3s ease;
        opacity: 0;
        z-index: 20;
      }
      .endspace-frame::after {
        content: '';
        position: absolute;
        bottom: -1px; right: -1px;
        width: 0; height: 0;
        border-bottom: 3px solid var(--endspace-text-primary);
        border-right: 3px solid var(--endspace-text-primary);
        transition: all 0.3s ease;
        opacity: 0;
        z-index: 20;
      }

      /* Active State: Heavy Corners appear */
      .endspace-frame:hover {
        border-color: var(--endspace-border-active);
        box-shadow: var(--endspace-shadow-hover);
        transform: translateY(-2px);
      }
      .endspace-frame:hover::before, .endspace-frame:hover::after {
        opacity: 1;
        width: 16px; height: 16px;
      }

      /* ============================================
         Card Styles - Enhanced 3D Depth
         ============================================ */
      .endspace-card {
        background: var(--endspace-bg-primary); /* Solid background */
        border: 1px solid var(--endspace-border-base);
        position: relative;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: var(--endspace-shadow-base);
      }

      .endspace-card:hover {
        border-color: var(--endspace-border-active);
        box-shadow:
          0 20px 25px -5px rgba(0, 0, 0, 0.1),
          0 10px 10px -5px rgba(0, 0, 0, 0.04),
          0 0 0 1px var(--endspace-accent-yellow); /* Glow border */
        transform: translateY(-4px) scale(1.01);
        z-index: 20;
      }

      /* ============================================
         Notion Content Overrides (Light Mode)
         ============================================ */
      #notion-article {
        color: var(--endspace-text-primary);
        font-size: 1.05rem;
        line-height: 1.75;
      }

      #theme-endspace #article-wrapper,
      #theme-endspace #notion-article,
      #theme-endspace #notion-article .notion,
      #theme-endspace #notion-article .notion-text,
      #theme-endspace #notion-article .notion-blank,
      #theme-endspace #notion-article .notion-h,
      #theme-endspace #notion-article .notion-header,
      #theme-endspace #notion-article .notion-sub_header,
      #theme-endspace #notion-article .notion-sub_sub_header,
      #theme-endspace #notion-article .notion-page,
      #theme-endspace #notion-article .notion-list,
      #theme-endspace #notion-article .notion-list-disc,
      #theme-endspace #notion-article .notion-list-numbered,
      #theme-endspace #notion-article .notion-toggle,
      #theme-endspace #notion-article .notion-quote,
      #theme-endspace #notion-article .notion-callout,
      #theme-endspace #notion-article .notion-bookmark,
      #theme-endspace #notion-article .notion-bookmark-title,
      #theme-endspace #notion-article .notion-collection,
      #theme-endspace #notion-article .notion-collection-row,
      #theme-endspace #notion-article .notion-property,
      #theme-endspace #notion-article .notion-property-text,
      #theme-endspace #notion-article .notion-property-title,
      #theme-endspace #notion-article .notion-simple-table,
      #theme-endspace #notion-article .notion-table,
      #theme-endspace #notion-article .notion-code,
      #theme-endspace #notion-article .notion-equation {
        color: var(--endspace-text-primary) !important;
      }

      #theme-endspace #notion-article p,
      #theme-endspace #notion-article li,
      #theme-endspace #notion-article span,
      #theme-endspace #notion-article figcaption,
      #theme-endspace #notion-article .notion-text,
      #theme-endspace #notion-article .notion-list,
      #theme-endspace #notion-article .notion-list-disc,
      #theme-endspace #notion-article .notion-list-numbered,
      #theme-endspace #notion-article .notion-toggle,
      #theme-endspace #notion-article .notion-bookmark-description,
      #theme-endspace #notion-article .notion-bookmark-link,
      #theme-endspace #notion-article .notion-collection-row-body,
      #theme-endspace #notion-article .notion-simple-table-cell {
        color: var(--endspace-text-secondary) !important;
      }

      #theme-endspace #notion-article h1,
      #theme-endspace #notion-article h2,
      #theme-endspace #notion-article h3,
      #theme-endspace #notion-article h4,
      #theme-endspace #notion-article h5,
      #theme-endspace #notion-article h6,
      #theme-endspace #notion-article strong,
      #theme-endspace #notion-article .notion-bookmark-title {
        color: var(--endspace-text-primary) !important;
      }

      /* Headers - NieR: Automata Style Dynamic Shadow */
      /* Requirement: Misaligned when not hovered, Merged when hovered */
      #notion-article h1, #notion-article h2, #notion-article h3 {
        color: var(--endspace-text-primary);
        font-weight: 800;
        margin-top: 2.5em;
        margin-bottom: 1em;
        position: relative;
        padding-left: 1rem;
        letter-spacing: 0.02em; /* Slightly wider spacing for the 'digital' look */
        transition: all 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94); /* Snappy tech transition */

        /* Default: Distinctly Misaligned / Interlaced Layers */
        /* Layer 1: Cyan Ghost (Top Left) */
        /* Layer 2: Red/Dark Ghost (Bottom Right) */
        text-shadow:
          -4px -2px 0 rgba(6, 182, 212, 0.5),
          4px 2px 0 rgba(255, 50, 50, 0.3);

        /* Subtle opacity drop to emphasize the 'hologram' feel when idle */
        opacity: 0.85;
      }

      /* Hover: Merge / Snap to focus */
      #notion-article h1:hover, #notion-article h2:hover, #notion-article h3:hover {
        /* Shadows merge into the text */
        text-shadow:
          0 0 0 rgba(6, 182, 212, 0),
          0 0 0 rgba(255, 50, 50, 0);
        opacity: 1;
        transform: translateX(2px); /* Slight physical shift on 'lock-on' */
      }

      #notion-article h1::before,
      #notion-article h2::before,
      #notion-article h3::before {
        content: '';
        position: absolute;
        left: 0; top: 0.2em; bottom: 0.2em;
        width: 6px;
        background: var(--endspace-accent-yellow);
        box-shadow: 2px 2px 0px rgba(0, 0, 0, 0.2);
        transition: all 0.3s ease;
      }

      /* Bar also reacts to hover */
      #notion-article h1:hover::before,
      #notion-article h2:hover::before,
      #notion-article h3:hover::before {
        background: var(--endspace-text-primary);
        width: 8px;
        box-shadow: none;
      }

      /* Quotes */
      #notion-article blockquote {
        background: var(--endspace-bg-secondary);
        border-left: 3px solid var(--endspace-text-primary);
        color: var(--endspace-text-secondary);
        padding: 1.2rem 1.5rem;
        margin: 2rem 0;
        font-style: italic;
      }

      /* Lists */
      #notion-article ul li, #notion-article ol li {
        margin-bottom: 0.5em;
        color: var(--endspace-text-secondary);
      }
      #notion-article ul li::marker {
        color: var(--endspace-accent-cyan);
        font-weight: bold;
      }

      /* Links in Content */
      #notion-article a {
        color: var(--endspace-text-primary);
        text-decoration: none;
        border-bottom: 2px solid var(--endspace-accent-cyan-dim);
        transition: all 0.2s;
        font-weight: 600;
      }
      #notion-article a:hover {
        background: var(--endspace-accent-cyan-dim);
        border-bottom-color: var(--endspace-accent-cyan);
      }

      /* Code Blocks */
      #notion-article pre {
        background: #18181b !important;
        border: 1px solid rgba(0,0,0,0.1);
        border-radius: 4px !important;
        box-shadow: var(--endspace-shadow-base);
      }

      /* ============================================
         Buttons (Cut Corner Aesthetic)
         ============================================ */
      .endspace-btn {
        background: transparent;
        border: 2px solid var(--endspace-border-active);
        color: var(--endspace-text-primary);
        padding: 0.6rem 1.5rem;
        font-family: 'JetBrains Mono', monospace;
        font-weight: 700;
        text-transform: uppercase;
        font-size: 0.85em;
        cursor: pointer;
        position: relative;
        overflow: hidden;
        transition: all 0.2s;
      }

      .endspace-btn:hover {
        background: var(--endspace-border-active);
        color: white;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      }

      .endspace-button-primary {
        background: var(--endspace-border-active);
        border: none;
        color: white;
        padding: 0.75rem 1.5rem;
        font-family: 'JetBrains Mono', monospace;
        font-weight: 700;
        text-transform: uppercase;
        font-size: 0.85em;
        cursor: pointer;
        transition: all 0.2s;
      }

      .endspace-button-primary:hover {
        background: #2563eb;
        transform: translateY(-1px);
      }

      /* ============================================
         Tech Decorations Utilities (Minimalist)
         ============================================ */
      .scan-line {
        width: 100%;
        height: 1px;
        background: var(--endspace-border-base);
        margin: 1rem 0;
      }

      /* Spectrum bar decoration */
      .spectrum-bar {
        height: 2px;
        background: linear-gradient(90deg,
          var(--endspace-accent-cyan) 0%,
          var(--endspace-accent-yellow) 50%,
          var(--endspace-accent-cyan) 100%
        );
      }

      /* Loading Animation (Spinner) */
      @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      .loading-radar {
        width: 24px; height: 24px;
        border: 2px solid var(--endspace-border-base);
        border-top-color: var(--endspace-text-primary);
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      /* Tech corner decoration */
      .tech-corner {
        position: relative;
      }
      .tech-corner::before {
        content: '';
        position: absolute;
        top: 0; left: 0;
        width: 8px; height: 8px;
        border-top: 2px solid var(--endspace-accent-cyan);
        border-left: 2px solid var(--endspace-accent-cyan);
      }
      .tech-corner::after {
        content: '';
        position: absolute;
        bottom: 0; right: 0;
        width: 8px; height: 8px;
        border-bottom: 2px solid var(--endspace-accent-cyan);
        border-right: 2px solid var(--endspace-accent-cyan);
      }

      /* ============================================
         Mobile Responsive Styles
         ============================================ */

      /* Safe area support for notched devices */
      .safe-area-bottom {
        padding-bottom: env(safe-area-inset-bottom);
      }
      .safe-area-top {
        padding-top: env(safe-area-inset-top);
      }

      /* Mobile-specific adjustments */
      @media (max-width: 767px) {
        /* Smaller grid on mobile */
        #theme-endspace::before {
          background-size: 30px 30px;
        }

        /* Reduce padding on mobile */
        .endspace-frame {
          padding: 1rem !important;
        }

        /* Smaller technical text */
        .tech-text {
          font-size: 0.75rem;
          letter-spacing: 0.3px;
        }

        /* Ensure minimum touch targets */
        button, a, [role="button"] {
          min-height: 44px;
        }

        /* Notion content adjustments */
        #notion-article {
          font-size: 1.1rem;
          line-height: 1.75;
        }

        #notion-article p {
          margin-bottom: 1.25em;
        }
      }

      /* ============================================
         Player Styles
         ============================================ */
      .endspace-player-full {
        color: var(--endspace-text-primary);
      }

      .endspace-label {
        display: block;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      .endspace-label > span {
        display: inline-block;
        position: relative;
        vertical-align: top;
      }

      .endspace-label [aria-hidden] {
        display: none;
      }

      @keyframes endspace-marquee {
        0%, 16% { transform: translateX(0); }
        100% { transform: translateX(calc(-100% - 28px)); }
      }

      @media (prefers-reduced-motion: no-preference) {
        .endspace-label[data-scroll] {
          text-overflow: clip;
          mask-image: linear-gradient(to right, black calc(100% - 12px), transparent);
        }

        .endspace-label[data-scroll] > span {
          animation: endspace-marquee var(--scroll-time) linear infinite;
        }

        .endspace-label[data-scroll] [aria-hidden] {
          display: block;
          position: absolute;
          top: 0;
          left: calc(100% + 28px);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .endspace-label > span {
          display: inline;
        }
      }

      /* Both states share the same rows. Only the sidebar width changes. */
      .endspace-dock {
        --disc-size: 2.75rem;
        --dock-icon-size: clamp(16px, 1.175rem, 20px);
        container-type: inline-size;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: 1fr;
        margin-inline: 0.75rem;
        height: 3.5rem;
        border: 1px solid var(--endspace-border-base);
        border-radius: 1.75rem;
        background: var(--endspace-bg-primary);
        box-shadow: 0 1px 3px rgb(0 0 0 / 5%);
        transition: border-radius 250ms ease;
      }

      .endspace-dock[data-music='true'] {
        height: 7rem;
        grid-template-rows: 4rem 1px minmax(0, 1fr);
      }

      .endspace-dock[data-expanded='true'] {
        border-radius: 1.25rem;
      }

      /* Keep each row readable until the listener interacts with that track. */
      .endspace-dock button:not(:hover, :focus-visible) .endspace-label[data-scroll] {
        mask-image: none;
        text-overflow: ellipsis;
      }

      .endspace-dock button:not(:hover, :focus-visible) .endspace-label[data-scroll] > span {
        display: inline;
        animation: none;
      }

      .endspace-dock button:not(:hover, :focus-visible) .endspace-label [aria-hidden] {
        display: none;
      }

      /* Keep the compact rows intact where mobile touch styles overlap the sidebar. */
      .endspace-compact > button,
      .endspace-compact-details button,
      .endspace-dock .endspace-social a {
        min-height: 0;
      }

      .endspace-dock-divider {
        margin-inline: 0.875rem;
        background: var(--endspace-border-base);
      }

      .endspace-compact {
        display: flex;
        align-items: center;
        padding-inline: calc(0.375rem - 1px);
        gap: 0.5rem;
      }

      .endspace-dock[data-expanded='true'] .endspace-compact {
        padding-inline: 0.5rem 0.625rem;
      }

      .endspace-player-mini {
        position: relative;
        display: block;
        flex: none;
        width: var(--disc-size);
        border-radius: 50%;
      }

      .endspace-compact-details {
        display: flex;
        flex: 1;
        min-width: 0;
        align-items: center;
        gap: 0.5rem;
      }

      .endspace-track-button {
        position: relative;
        display: block;
        width: 100%;
        text-align: left;
        border-radius: 0.25rem;
      }

      .endspace-track-button .endspace-label {
        line-height: 1.22;
      }

      .endspace-track-button .endspace-label:first-child {
        letter-spacing: -0.01em;
      }

      .endspace-track-button .endspace-label:last-child {
        margin-right: 1.4rem;
      }

      .endspace-track-button svg {
        position: absolute;
        right: 0;
        bottom: -1px;
        width: 1.05rem;
        height: 1.05rem;
        color: var(--endspace-text-secondary);
        transition: color 150ms;
      }

      .endspace-track-button:is(:hover, :focus-visible, [aria-expanded='true']) svg {
        color: var(--endspace-text-primary);
      }

      .endspace-compact-timeline {
        position: relative;
        margin-bottom: -0.3rem;
      }

      .endspace-compact-timeline .endspace-seek {
        display: block;
        height: 1.1rem;
        width: 100%;
        background-size: 100% 3px;
        --thumb-scale: 0;
      }

      .endspace-compact-timeline .endspace-seek:enabled:is(:hover, :focus-visible, :active) {
        --thumb-scale: 0.8;
      }

      .endspace-compact-timeline .endspace-seek::-webkit-slider-thumb {
        transform: scale(var(--thumb-scale));
        transition: transform 150ms;
      }

      .endspace-compact-timeline .endspace-seek::-moz-range-thumb {
        transform: scale(var(--thumb-scale));
        transition: transform 150ms;
      }

      .endspace-compact-timeline > span {
        position: absolute;
        bottom: 100%;
        left: 50%;
        transform: translateX(-50%);
        padding: 2px 6px;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        border-radius: 4px;
        background: var(--endspace-text-primary);
        color: var(--endspace-bg-primary);
        opacity: 0;
        pointer-events: none;
        transition: opacity 120ms;
      }

      .endspace-compact-timeline:is(:hover, :focus-within) > span {
        opacity: 1;
      }

      .endspace-skip {
        position: relative;
        display: grid;
        color: var(--endspace-text-secondary);
      }

      /* Match the cover height without reducing either button's hit area. */
      .endspace-skip::before {
        content: '';
        position: absolute;
        inset: 0;
        margin-block: auto;
        height: var(--disc-size);
        background: var(--endspace-bg-secondary);
        border-radius: 0.75rem;
        pointer-events: none;
        transition: background-color 150ms;
      }

      .endspace-skip button,
      .endspace-queue .endspace-mode {
        display: grid;
        place-items: center;
        border-radius: 0.5rem;
        transition: background-color 150ms, color 150ms;
      }

      .endspace-skip button {
        position: relative;
        width: 1.8rem;
        height: max(24px, 1.5rem);
      }

      .endspace-skip svg {
        width: clamp(11px, 0.75rem, 14px);
        height: clamp(11px, 0.75rem, 14px);
      }

      .endspace-skip button:first-child svg { margin-top: 3px; }
      .endspace-skip button:last-child svg { margin-bottom: 3px; }

      .endspace-skip button:is(:hover, :focus-visible) {
        color: var(--endspace-text-primary);
      }

      .endspace-skip:has(button:is(:hover, :focus-visible))::before,
      .endspace-queue .endspace-mode:hover {
        background: var(--endspace-bg-tertiary);
      }

      .endspace-queue .endspace-mode {
        margin: -0.35rem -0.25rem -0.35rem 0.45rem;
        width: 1.9rem;
        height: 2rem;
      }

      .endspace-dock .endspace-social {
        flex-wrap: nowrap;
        justify-content: safe center;
        overflow-x: auto;
        scrollbar-width: none;
        padding-inline: 0.5rem;
      }

      .endspace-dock .endspace-social a {
        flex: 1 0 1.85rem;
        width: auto;
        height: 2.125rem;
        border-radius: 0.65rem;
      }

      @container (max-width: 11rem) {
        .endspace-compact-details,
        .endspace-dock .endspace-social {
          visibility: hidden;
        }
      }

      .endspace-cover {
        display: grid;
        place-items: center;
        flex: none;
        width: 3rem;
        aspect-ratio: 1;
        overflow: hidden;
        border-radius: 0.5rem;
        background: var(--endspace-bg-tertiary);
        outline: 1px solid rgb(0 0 0 / 10%);
        outline-offset: -1px;
        animation-duration: 12s;
      }

      .endspace-player-mini .endspace-cover {
        width: 100%;
        border-radius: 50%;
      }

      .endspace-seek {
        appearance: none;
        height: 2rem;
        background: linear-gradient(to right,
          var(--endspace-text-primary) var(--played),
          var(--endspace-bg-tertiary) var(--played)
        ) center / 100% 3px no-repeat;
        cursor: pointer;
        accent-color: var(--endspace-text-primary);
      }

      .endspace-seek:disabled {
        cursor: default;
        opacity: 0.45;
      }

      .endspace-seek::-webkit-slider-thumb {
        appearance: none;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: var(--endspace-text-primary);
        box-shadow: 0 0 0 2px var(--endspace-bg-primary);
      }

      .endspace-seek::-moz-range-thumb {
        width: 10px;
        height: 10px;
        border: 0;
        border-radius: 50%;
        background: var(--endspace-text-primary);
        box-shadow: 0 0 0 2px var(--endspace-bg-primary);
      }

      .endspace-transport {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        justify-items: center;
        align-items: center;
      }

      .endspace-transport button {
        display: grid;
        place-items: center;
        width: min(100%, max(40px, 2.5rem));
        aspect-ratio: 1;
        border-radius: 50%;
        transition: background-color 150ms, color 150ms, transform 150ms;
      }

      .endspace-transport button:first-child,
      .endspace-transport button:last-child {
        color: var(--endspace-text-secondary);
      }

      .endspace-transport button:hover,
      .endspace-transport button[aria-expanded='true'],
      .endspace-queue button:hover {
        background: var(--endspace-bg-secondary);
        color: var(--endspace-text-primary);
      }

      .endspace-transport .endspace-play,
      .endspace-queue button[aria-current] {
        background: var(--endspace-text-primary);
        color: var(--endspace-bg-primary);
      }

      .endspace-transport .endspace-play:hover {
        background: var(--endspace-text-secondary);
        color: var(--endspace-bg-primary);
      }

      .endspace-player-full :focus-visible,
      .endspace-player-mini:focus-visible,
      .endspace-social :focus-visible {
        outline: 2px solid var(--endspace-text-secondary);
        outline-offset: 1px;
      }

      .endspace-queue-list {
        scrollbar-width: thin;
        scrollbar-color: var(--endspace-text-muted) transparent;
      }

      .endspace-queue-list button {
        transition: background-color 140ms, color 140ms, transform 140ms;
      }

      .endspace-player-full button:active {
        transform: scale(0.96);
      }

      .endspace-queue {
        z-index: 1;
        background: var(--endspace-bg-primary);
        border: 1px solid var(--endspace-border-base);
        border-radius: 0.75rem;
      }

      .endspace-queue.absolute {
        border-radius: 1rem;
        box-shadow:
          0 2px 5px rgb(0 0 0 / 5%),
          0 0 0 0.5rem var(--endspace-bg-base),
          0 10px 28px rgb(0 0 0 / 12%);
      }

      .endspace-dock .endspace-queue-list button {
        border-radius: 0.65rem;
      }

      .endspace-social a {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        color: var(--endspace-text-secondary);
        cursor: pointer;
        transition: background-color 150ms, color 150ms;
      }

      .endspace-social svg {
        width: 18px;
        height: 18px;
        stroke-width: 1.8;
      }

      .endspace-social a:hover {
        background: var(--endspace-bg-secondary);
        color: var(--endspace-text-primary);
      }

      @media (min-width: 720px) {
        .endspace-dock .endspace-social svg {
          width: var(--dock-icon-size);
          height: var(--dock-icon-size);
        }
      }

      @media (pointer: coarse) {
        .endspace-transport button {
          min-height: 44px;
          width: min(100%, 44px);
        }
      }

      /* ============================================
         Scan Line & HUD Animations
         ============================================ */

      /* Horizontal Scan Line */
      @keyframes ef-scan-horizontal {
        0% { transform: translateY(-100%); opacity: 0; }
        10% { opacity: 1; }
        90% { opacity: 1; }
        100% { transform: translateY(100vh); opacity: 0; }
      }

      .ef-scan-line {
        position: absolute;
        left: 0;
        width: 100%;
        height: 2px;
        background: linear-gradient(90deg,
          transparent,
          var(--endspace-accent-cyan) 20%,
          var(--endspace-accent-cyan) 80%,
          transparent
        );
        animation: ef-scan-horizontal 4s linear infinite;
        pointer-events: none;
        opacity: 0.5;
      }

      /* Vertical Scan Line */
      @keyframes ef-scan-vertical {
        0% { transform: translateX(-100%); opacity: 0; }
        10% { opacity: 0.8; }
        90% { opacity: 0.8; }
        100% { transform: translateX(100vw); opacity: 0; }
      }

      .ef-scan-line-v {
        position: absolute;
        top: 0;
        width: 1px;
        height: 100%;
        background: linear-gradient(180deg,
          transparent,
          var(--endspace-accent-cyan) 30%,
          var(--endspace-accent-cyan) 70%,
          transparent
        );
        animation: ef-scan-vertical 6s linear infinite;
        pointer-events: none;
        opacity: 0.3;
      }

      /* Pulse Glow Animation */
      @keyframes ef-pulse-glow {
        0%, 100% {
          box-shadow: 0 0 5px rgba(59, 130, 246, 0.3);
        }
        50% {
          box-shadow: 0 0 15px rgba(59, 130, 246, 0.6), 0 0 30px rgba(59, 130, 246, 0.3);
        }
      }

      .ef-pulse-glow {
        animation: ef-pulse-glow 3s ease-in-out infinite;
      }

      /* ============================================
         Endfield Button Styles
         ============================================ */

      /* Button with Left Highlight Bar */
      .ef-button {
        position: relative;
        background: var(--endspace-bg-primary);
        border: 1px solid var(--endspace-border-base);
        padding: 0.75rem 1.5rem 0.75rem 2rem;
        font-family: 'JetBrains Mono', monospace;
        font-weight: 600;
        text-transform: uppercase;
        font-size: 0.85em;
        cursor: pointer;
        overflow: hidden;
        transition: all 0.2s ease;
      }

      .ef-button::before {
        content: '';
        position: absolute;
        left: 0.5rem;
        top: 50%;
        transform: translateY(-50%);
        width: 3px;
        height: 55%;
        background-color: var(--endspace-accent-yellow);
        transition: all 0.2s ease;
      }

      .ef-button:hover {
        background: var(--endspace-border-active);
        color: white;
        border-color: var(--endspace-border-active);
      }

      .ef-button:hover::before {
        height: 70%;
        background-color: #FBFB45;
      }

      /* ============================================
         Card Enhancement Styles
         ============================================ */

      /* Enhanced Card with texture */
      .ef-card {
        position: relative;
        background: var(--endspace-bg-primary);
        border: 1px solid var(--endspace-border-base);
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      }

      .ef-card:hover {
        border-color: var(--endspace-accent-yellow);
        box-shadow: 0 8px 32px rgba(59, 130, 246, 0.15);
        transform: translateY(-2px);
      }

      /* Index Number Badge - Industrial Style */
      .ef-index-badge {
        position: absolute;
        top: -1px;
        left: -1px;
        padding: 0.25rem 0.5rem;
        background: var(--endspace-accent-yellow);
        color: #000;
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.5px;
      }

      /* ============================================
         HUD Corner Decorations
         ============================================ */

      .ef-hud-corners {
        position: relative;
      }

      /* Top Left HUD */
      .ef-hud-tl::before {
        content: '';
        position: fixed;
        top: 1rem;
        left: 1rem;
        width: 3rem;
        height: 3rem;
        border-top: 2px solid rgba(6, 182, 212, 0.4);
        border-left: 2px solid rgba(6, 182, 212, 0.4);
        pointer-events: none;
        z-index: 50;
      }

      /* Bottom Right HUD */
      .ef-hud-br::after {
        content: '';
        position: fixed;
        bottom: 1rem;
        right: 1rem;
        width: 3rem;
        height: 3rem;
        border-bottom: 2px solid rgba(6, 182, 212, 0.4);
        border-right: 2px solid rgba(6, 182, 212, 0.4);
        pointer-events: none;
        z-index: 50;
      }

      /* ============================================
         Glowing Border Animation
         ============================================ */

      @keyframes ef-border-glow {
        0%, 100% {
          border-color: var(--endspace-border-base);
          box-shadow: none;
        }
        50% {
          border-color: var(--endspace-accent-cyan);
          box-shadow: 0 0 10px rgba(6, 182, 212, 0.3);
        }
      }

      .ef-glow-border:hover {
        animation: ef-border-glow 2s ease-in-out infinite;
      }

      /* ============================================
         NieR: Automata Style Title (Reusable)
         ============================================ */
      .nier-title {
        position: relative;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-shadow:
          2px 2px 0 rgba(98, 240, 245, 0.35),
          4px 4px 0 rgba(98, 240, 245, 0.18),
          6px 6px 10px rgba(0, 0, 0, 0.15);
      }

      /* ============================================
         3D Button Effects
         ============================================ */
      .endspace-btn-3d {
        position: relative;
        background: var(--endspace-bg-primary);
        border: 2px solid var(--endspace-accent-yellow);
        color: var(--endspace-text-primary);
        padding: 0.75rem 1.5rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow:
          0 4px 0 rgba(98, 240, 245, 0.6),
          0 6px 12px rgba(0, 0, 0, 0.15);
      }

      .endspace-btn-3d:hover {
        transform: translateY(-2px);
        box-shadow:
          0 6px 0 rgba(98, 240, 245, 0.7),
          0 10px 20px rgba(0, 0, 0, 0.2);
      }

      .endspace-btn-3d:active {
        transform: translateY(2px);
        box-shadow:
          0 2px 0 rgba(98, 240, 245, 0.5),
          0 3px 6px rgba(0, 0, 0, 0.1);
      }

      /* ============================================
         Sidebar & Navigation 3D Depth
         ============================================ */
      .endspace-sidebar-3d {
        box-shadow:
          4px 0 8px rgba(0, 0, 0, 0.05),
          8px 0 16px rgba(0, 0, 0, 0.03);
      }

      /* ============================================
         NieR: Automata Style Navigation Transition
         ============================================ */
      /* ============================================
         NieR: Automata Style Navigation Transition
         ============================================ */
      .nier-nav-item {
        position: relative;
        overflow: hidden;
        transition: color 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        z-index: 1;
        /* Default Text Color */
        color: var(--endspace-text-muted);
        border-radius: 1px; /* Rounded corners as seen in screenshot */
        margin-bottom: 2px; /* Slight spacing between items */
      }

      /* Sliding Background Layer */
      .nier-nav-item::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 0%;
        height: 100%;
        background: var(--endspace-bg-tertiary);
        transition: width 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        z-index: -1;
      }

      /* Active / Hover State Text Color */
      .nier-nav-item:hover, .nier-nav-item.active {
        color: var(--endspace-text-primary) !important;
      }

      .endspace-notion-menu-image {
        display: inline-block;
        width: 1.25rem;
        height: 1.25rem;
        object-fit: contain;
        opacity: 0.68;
        filter: grayscale(1) brightness(0.45);
        transition: filter 0.2s ease, opacity 0.2s ease;
      }

      .endspace-notion-menu-image-monochrome {
        filter: grayscale(1) brightness(0.45);
      }

      .endspace-notion-menu-image.is-active,
      .nier-nav-item:hover .endspace-notion-menu-image {
        filter: brightness(0) saturate(100%) !important;
        opacity: 1 !important;
      }

      .endspace-notion-menu-class-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.25rem;
        height: 1.25rem;
        color: #666;
        font-size: 1rem;
        line-height: 1;
        flex: 0 0 auto;
        transition: color 0.2s ease, opacity 0.2s ease;
      }

      .endspace-notion-menu-class-icon.is-active,
      .nier-nav-item:hover .endspace-notion-menu-class-icon {
        color: #000;
        opacity: 1;
      }

      .endspace-notion-menu-svg-icon {
        width: 1.25rem;
        height: 1.25rem;
        color: #666;
        fill: none;
        stroke: currentColor;
        flex: 0 0 auto;
        transition: color 0.2s ease, opacity 0.2s ease;
      }

      .endspace-notion-menu-svg-icon.is-active,
      .nier-nav-item:hover .endspace-notion-menu-svg-icon {
        color: #000;
        opacity: 1;
      }

      .endspace-menu-icon-wrap svg.icon {
        width: 1.25rem;
        height: 1.25rem;
        color: #666;
        fill: currentColor;
      }

      .endspace-notion-menu-dot {
        display: inline-flex;
        width: 0.55rem;
        height: 0.55rem;
        border-radius: 9999px;
        background: #666;
        flex: 0 0 auto;
        transition: background-color 0.2s ease;
      }

      .endspace-notion-menu-dot.is-active,
      .nier-nav-item:hover .endspace-notion-menu-dot {
        background: #000;
      }

      .endspace-notion-menu-emoji {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.5rem;
        font-size: 1.15rem;
        line-height: 1;
        filter: grayscale(1);
        opacity: 0.68;
        transition: filter 0.2s ease, opacity 0.2s ease;
      }

      .endspace-notion-menu-emoji.is-active,
      .nier-nav-item:hover .endspace-notion-menu-emoji {
        filter: none;
        opacity: 1;
      }

      /* Hover State: Slide to full width */
      .nier-nav-item:hover::before {
        width: 100%;
      }

      /* Active State: Always full width with Distinct Color */
      .nier-nav-item.active::before {
        width: 100%;
        background: var(--endspace-bg-secondary);
      }

      /* Target the icon specifically if needed to ensure color fill */
      .nier-nav-item svg, .nier-nav-item .icon-container {
        transition: color 0.3s ease;
        z-index: 2;
      }

      #theme-endspace .endspace-menu-icon-wrap,
      #theme-endspace .endspace-menu-icon-wrap i,
      #theme-endspace .endspace-menu-icon-wrap svg {
        color: var(--endspace-text-secondary);
        fill: none;
        stroke: currentColor;
        transition: color 0.2s ease;
      }

      #theme-endspace .nier-nav-item.active .endspace-menu-icon-wrap,
      #theme-endspace .nier-nav-item:hover .endspace-menu-icon-wrap,
      #theme-endspace .nier-nav-item.active .endspace-menu-icon-wrap i,
      #theme-endspace .nier-nav-item:hover .endspace-menu-icon-wrap i,
      #theme-endspace .nier-nav-item.active .endspace-menu-icon-wrap svg,
      #theme-endspace .nier-nav-item:hover .endspace-menu-icon-wrap svg {
        color: var(--endspace-text-primary) !important;
      }

      /* Removed specific active override to keep consistent grey background */

      /* Also update the base hover/active shared rule to use this darker grey */

      /* ============================================
         Endfield Category Button Styles
         ============================================ */
      /* ============================================
         Endfield Unified Button Styles
         ============================================ */
      /* ============================================
         Endfield Unified Button Styles (High Priority)
         ============================================ */
      .ef-btn {
        display: inline-flex !important;
        align-items: center;
        gap: 0.75rem; /* Space between indicator and text */
        padding: 0.5rem 1rem 0.5rem 0.75rem;
        background-color: #3F3F46 !important; /* Normal: Dark Grey matching screenshot */
        border-radius: 1px;
        cursor: pointer;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        width: fit-content;
        min-width: min-content;
        border: 1px solid transparent;
        text-decoration: none !important; /* Remove default link underline */
        position: relative;
        z-index: 10;
      }

      .ef-btn:hover {
        background-color: #27272A !important; /* Hover: Darker Grey */
        border-radius: 3px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        transform: translateY(-1px);
      }

      /* Indicator Element */
      .ef-btn-indicator {
        display: block;
        width: 4px;
        height: 18px;
        background-color: #FBFB45; /* Yellow */
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%); /* Rectangle */
      }

      .ef-btn:hover .ef-btn-indicator {
        width: 12px;
        height: 12px;
        background-color: #FBFB45;
        clip-path: polygon(0 0, 100% 50%, 0 100%); /* Triangle */
      }

      /* Text Styles */
      .ef-btn-text {
        color: #e4e4e7 !important;
        font-weight: 600;
        font-size: 0.95rem;
        letter-spacing: 0.05em;
        white-space: nowrap;
        transition: color 0.3s ease;
      }

      .ef-btn:hover .ef-btn-text {
        color: #ffffff !important;
      }

      .archive-filter-btn:hover {
        background-color: #FBFB46 !important;
        border-color: #FBFB46;
        box-shadow: var(--endspace-shadow-hover);
      }

      .archive-filter-btn:hover .ef-btn-indicator {
        background-color: #000;
      }

      .archive-filter-btn:hover .ef-btn-text {
        color: #000 !important;
      }

      ${themeConsoleStyle('endspace', CONFIG)}
  `}</style>
  )
}
