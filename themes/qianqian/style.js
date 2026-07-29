/* eslint-disable react/no-unknown-property */

/**
 * 此处样式只对当前主题生效
 * 此处不支持tailwindCSS的 @apply 语法
 * @returns
 */
const Style = () => {
  return (
    <style jsx global>{`
      /* Hallmark · pre-emit critique: P4 H4 E4 S5 R5 V4 */
      /* Hallmark · genre: editorial · macrostructure: Index-First · design-system: DESIGN.md · designed-as-app · nav: existing editorial index · footer: Ft5 */
      :root {
        --l-ink: var(--color-ink);
        --l-carbon: var(--color-carbon);
        --l-graphite: var(--color-graphite);
        --l-smoke: var(--color-smoke);
        --l-bone: var(--color-bone);
        --l-paper: var(--color-paper);
        --l-white: var(--color-white);
        --l-line: rgba(239, 238, 233, 0.18);
        --l-line-dark: rgba(8, 8, 8, 0.2);
        --l-sans: var(--font-display);
        --l-mono: var(--font-outlier);
        --dewx-primary: #111111;
        --dewx-primary-dark: #000000;
        --dewx-secondary: #8f8f8b;
        --dewx-accent: #d8d7d1;
        --dewx-text: #111111;
        --dewx-text-light: #4f4f4c;
        --dewx-text-muted: #777773;
        --dewx-bg: #efeee9;
        --dewx-bg-muted: #dfded8;
        --dewx-bg-card: #f5f4ef;
        --dewx-border: #c3c2bc;
        --dewx-border-light: #d9d8d2;
        --dewx-shadow: rgba(0, 0, 0, 0.08);
        --dewx-shadow-card: 0 20px 50px -28px rgba(0, 0, 0, 0.4);
        --dewx-shadow-hover: rgba(0, 0, 0, 0.18);
        --dewx-gradient-1: linear-gradient(135deg, #171717 0%, #000 100%);
        --dewx-gradient-2: linear-gradient(135deg, #d5d4ce 0%, #8f8f8b 100%);
        --dewx-gradient-3: linear-gradient(135deg, #f1f0eb 0%, #d7d6d0 100%);
        --dewx-gradient-bg: linear-gradient(135deg, #efeee9 0%, #d9d8d2 100%);
        --qianqian-primary: #111111 !important;
        --qianqian-primary-dark: #000000 !important;
        --qianqian-secondary: #d5d4ce !important;
        --qianqian-accent: #8f8f8b !important;
        --qianqian-neutral: #efeee9 !important;
      }

      .dark {
        --dewx-text: #efeee9;
        --dewx-text-light: #b8b7b1;
        --dewx-text-muted: #858580;
        --dewx-bg: #090909;
        --dewx-bg-muted: #171717;
        --dewx-bg-card: #202020;
        --dewx-border: #383838;
        --dewx-border-light: #484848;
        --dewx-shadow-card: 0 18px 48px -20px rgba(6, 17, 16, 0.8);
        --qianqian-primary: #efeee9 !important;
        --qianqian-primary-dark: #ffffff !important;
        --qianqian-secondary: #333333 !important;
        --qianqian-accent: #a7a7a2 !important;
        --qianqian-neutral: #111111 !important;
      }

      // 底色 - 现代化杂志风格
      body {
        background: var(--dewx-gradient-bg) !important;
        color: var(--dewx-text) !important;
        font-family:
          -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
          'Hiragino Sans GB', 'Microsoft YaHei', sans-serif !important;
        transition:
          background-color var(--dur-short) var(--ease-out),
          color var(--dur-short) var(--ease-out);
      }
      .dark body {
        background: linear-gradient(
          135deg,
          #0b1615 0%,
          #19312e 100%
        ) !important;
        color: var(--dewx-text) !important;
      }

      html {
        scroll-behavior: smooth !important;
        overflow-x: clip !important;
      }
      body {
        overflow-x: clip !important;
      }

      #theme-qianqian .bg-primary,
      #theme-proxio .bg-primary {
        --tw-bg-opacity: 1;
        background-color: var(--dewx-primary) !important;
      }

      /* 现代化按钮样式 */
      .btn,
      button,
      [role='button'] {
        background: var(--dewx-gradient-1) !important;
        color: #fdfbf7 !important;
        border: none !important;
        border-radius: 8px !important;
        padding: 12px 24px !important;
        font-weight: 600 !important;
        transition:
          background-color var(--dur-short) var(--ease-out),
          color var(--dur-short) var(--ease-out),
          transform var(--dur-micro) var(--ease-out),
          box-shadow var(--dur-short) var(--ease-out) !important;
        box-shadow: 0 2px 8px var(--dewx-shadow) !important;
        position: relative !important;
        overflow: hidden !important;
      }

      .btn:hover,
      button:hover,
      [role='button']:hover {
        transform: translateY(-2px) !important;
        box-shadow: 0 8px 24px var(--dewx-shadow-hover) !important;
        background: linear-gradient(
          135deg,
          #274a45 0%,
          #3f6f68 100%
        ) !important;
      }

      /* 现代化卡片样式 - 参考dewx.top */
      .card,
      .shadow-card {
        background-color: var(--dewx-bg-card) !important;
        border: 1px solid var(--dewx-border) !important;
        border-radius: 12px !important;
        padding: 24px !important;
        transition:
          border-color var(--dur-short) var(--ease-out),
          transform var(--dur-short) var(--ease-out),
          box-shadow var(--dur-short) var(--ease-out) !important;
        box-shadow: var(--dewx-shadow-card) !important;
        position: relative !important;
        overflow: hidden !important;
      }

      .card:hover,
      .shadow-card:hover {
        transform: translateY(-4px) !important;
        box-shadow: 0 20px 40px -12px rgba(0, 0, 0, 0.15) !important;
        border-color: var(--dewx-primary) !important;
      }

      /* 千浅风格 - 渐入动效 */
      .fx-fade-rise {
        opacity: 0 !important;
        transform: translateY(20px) !important;
        transition:
          opacity 0.6s ease-out,
          transform 0.6s ease-out !important;
      }

      .fx-fade-rise.in-view {
        opacity: 1 !important;
        transform: translateY(0) !important;
      }

      /* 千浅风格 - 区域布局 */
      .section-padding {
        padding: 80px 0 !important;
      }

      .section-muted {
        background-color: var(--qianqian-bg-muted) !important;
      }

      /* 千浅风格 - 网格布局 */
      .card-grid {
        display: grid !important;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)) !important;
        gap: 24px !important;
        margin: 32px 0 !important;
      }

      /* 现代化链接样式 */
      #theme-qianqian #main-wrapper a,
      #theme-proxio #main-wrapper a {
        color: var(--dewx-primary) !important;
        text-decoration: none !important;
        transition: color var(--dur-short) var(--ease-out) !important;
      }

      #theme-qianqian #main-wrapper a:hover,
      #theme-proxio #main-wrapper a:hover {
        color: var(--dewx-primary-dark) !important;
        text-decoration: underline !important;
      }

      #theme-qianqian .ud-header a,
      #theme-qianqian .ud-header button,
      #theme-proxio .ud-header a,
      #theme-proxio .ud-header button {
        color: inherit !important;
        text-decoration: none !important;
      }

      #theme-qianqian .nav-dropdown-trigger {
        color: #1f2937 !important;
      }

      #theme-qianqian .nav-dropdown-trigger svg {
        color: #1f2937 !important;
      }

      .dark #theme-qianqian .nav-dropdown-trigger {
        color: #e5e7eb !important;
      }

      .dark #theme-qianqian .nav-dropdown-trigger svg {
        color: #e5e7eb !important;
      }

      #theme-qianqian .ud-header a:hover,
      #theme-qianqian .ud-header button:hover,
      #theme-proxio .ud-header a:hover,
      #theme-proxio .ud-header button:hover {
        text-decoration: none !important;
      }

      #theme-qianqian .qianqian-nav-button {
        color: var(--dewx-text) !important;
      }

      :is(.dark #theme-qianqian .qianqian-nav-button) {
        color: var(--dewx-text) !important;
      }

      .no-scrollbar {
        scrollbar-width: none;
        -ms-overflow-style: none;
      }

      .no-scrollbar::-webkit-scrollbar {
        display: none;
      }

      .custom-scrollbar::-webkit-scrollbar {
        width: 6px;
        height: 6px;
      }

      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: rgba(79, 70, 229, 0.35);
        border-radius: 999px;
      }

      .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
      }

      /* 多级悬浮菜单 */
      .menus_item_child {
        display: none;
        opacity: 0;
        pointer-events: none;
        transform: translateY(8px);
        transition:
          opacity 0.2s ease,
          transform 0.2s ease;
        z-index: 60;
      }

      .menus_item_child.is-open {
        display: block;
        opacity: 1;
        pointer-events: auto;
        transform: translateY(0);
      }

      .submenu-item:hover > .menus_item_child {
        display: block;
        opacity: 1;
        pointer-events: auto;
        transform: translateY(0);
      }

      /* 右侧浮动 Dock */
      .qianqian-floating-dock {
        position: fixed;
        right: 24px;
        top: 45%;
        transform: translateY(-50%);
        z-index: 60;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 12px;
      }

      .qianqian-floating-dock .dock-btn {
        width: 48px;
        height: 48px;
        border-radius: 16px;
        border: 1px solid rgba(255, 255, 255, 0.4);
        background: rgba(255, 255, 255, 0.7);
        backdrop-filter: blur(20px) saturate(180%);
        -webkit-backdrop-filter: blur(20px) saturate(180%);
        color: var(--dewx-text);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 10px 30px rgba(47, 92, 86, 0.15);
        transition:
          transform 0.2s ease,
          box-shadow 0.2s ease;
        position: relative;
      }

      .qianqian-floating-dock .dock-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 16px 32px rgba(47, 92, 86, 0.25);
      }

      .qianqian-floating-dock .dock-panel {
        position: absolute;
        right: 64px;
        top: 0;
        opacity: 0;
        pointer-events: none;
        transform: translateX(8px);
        transition:
          opacity 0.2s ease,
          transform 0.2s ease;
        padding: 12px;
        border-radius: 16px;
        background: rgba(255, 255, 255, 0.85);
        border: 1px solid rgba(255, 255, 255, 0.6);
        backdrop-filter: blur(20px) saturate(180%);
        -webkit-backdrop-filter: blur(20px) saturate(180%);
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 140px;
      }

      .qianqian-floating-dock .dock-panel.is-open {
        opacity: 1;
        pointer-events: auto;
        transform: translateX(0);
      }

      .qianqian-floating-dock .dock-panel-btn {
        border-radius: 12px;
        padding: 8px 12px;
        font-size: 0.875rem;
        background: rgba(47, 92, 86, 0.08);
        color: var(--dewx-text);
        transition:
          background-color var(--dur-short) var(--ease-out),
          color var(--dur-short) var(--ease-out);
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .qianqian-floating-dock .dock-panel-icon {
        width: 20px;
        height: 20px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .qianqian-floating-dock .dock-icon-rotate {
        animation: dock-spin 0.6s ease;
      }

      @keyframes dock-spin {
        0% {
          transform: rotate(-90deg);
        }
        100% {
          transform: rotate(0deg);
        }
      }

      .qianqian-floating-dock .dock-btn-progress .dock-progress {
        position: absolute;
        inset: 6px;
        width: 36px;
        height: 36px;
        transform: rotate(-90deg);
      }

      .qianqian-floating-dock .dock-progress-track {
        fill: none;
        stroke: rgba(255, 255, 255, 0.18);
        stroke-width: 2;
      }

      .qianqian-floating-dock .dock-progress-indicator {
        fill: none;
        stroke: #f0efe9;
        stroke-width: 2.5;
        stroke-linecap: round;
        transition: stroke-dashoffset 0.2s ease;
      }

      .qianqian-floating-dock .dock-panel-btn:hover {
        background: rgba(255, 255, 255, 0.14);
      }

      .dark .qianqian-floating-dock .dock-btn {
        background: rgba(17, 24, 39, 0.7);
        border-color: rgba(255, 255, 255, 0.12);
        color: #e5e7eb;
      }

      .dark .qianqian-floating-dock .dock-panel {
        background: rgba(15, 23, 42, 0.75);
        border-color: rgba(255, 255, 255, 0.12);
      }

      .dark .qianqian-floating-dock .dock-panel-btn {
        background: rgba(148, 163, 184, 0.18);
        color: #e2e8f0;
      }

      .dark .qianqian-floating-dock .dock-progress-track {
        stroke: rgba(148, 163, 184, 0.3);
      }

      .dark .qianqian-floating-dock .dock-progress-indicator {
        stroke: #f0efe9;
      }

      @media (max-width: 768px) {
        .qianqian-floating-dock {
          top: auto;
          bottom: 24px;
          right: 16px;
          transform: none;
          flex-direction: row;
          align-items: center;
        }

        .qianqian-floating-dock .dock-panel {
          right: 0;
          bottom: 60px;
          top: auto;
        }
      }
      @media (min-width: 540px) {
        #theme-proxio .container,
        #theme-qianqian .container {
          max-width: 540px;
        }
      }
      @media (min-width: 720px) {
        #theme-proxio .container,
        #theme-qianqian .container {
          max-width: 720px;
        }
      }

      @media (min-width: 960px) {
        #theme-proxio .container,
        #theme-qianqian .container {
          max-width: 960px;
        }
      }
      @media (min-width: 1140px) {
        #theme-proxio .container,
        #theme-qianqian .container {
          max-width: 1140px;
        }
      }

      @media (min-width: 1536px) {
        #theme-proxio .container,
        #theme-qianqian .container {
          max-width: 1140px;
        }
      }

      #theme-proxio .container,
      #theme-qianqian .container {
        width: 100%;
        margin-right: auto;
        margin-left: auto;
        padding-right: 16px;
        padding-left: 16px;
      }

      .dark\:bg-dark:is(.dark *) {
        background-color: black !important;
      }

      :is(.dark #theme-proxio .sticky) {
        background-color: rgba(15, 31, 30, 0.88);
        box-shadow: inset 0 -1px 0 0 rgba(227, 237, 233, 0.08);
      }

      #theme-proxio .sticky {
        position: fixed;
        z-index: 20;
        background-color: rgba(248, 244, 236, 0.88);
        -webkit-backdrop-filter: blur(5px);
        backdrop-filter: blur(5px);
        box-shadow: inset 0 -1px 0 0 rgba(47, 92, 86, 0.12);
      }

      #theme-proxio .sticky .navbar-logo {
        padding-top: 0.5rem;
        padding-bottom: 0.5rem;
      }

      #theme-proxio .sticky #navbarToggler span {
        --tw-bg-opacity: 1;
        background-color: rgba(43, 57, 52, var(--tw-bg-opacity));
      }

      :is(.dark #theme-proxio .sticky #navbarToggler span) {
        --tw-bg-opacity: 1;
        background-color: rgba(227, 237, 233, var(--tw-bg-opacity));
      }

      #theme-proxio .sticky #navbarCollapse li > a {
        --tw-text-opacity: 1;
        color: rgba(43, 57, 52, var(--tw-text-opacity));
      }

      #theme-proxio .sticky #navbarCollapse li > a:hover {
        --tw-text-opacity: 1;
        color: rgba(47, 92, 86, var(--tw-text-opacity));
        opacity: 1;
      }

      #theme-proxio .sticky #navbarCollapse li > button {
        --tw-text-opacity: 1;
        color: rgba(43, 57, 52, var(--tw-text-opacity));
      }

      :is(.dark #theme-proxio .sticky #navbarCollapse li > a) {
        --tw-text-opacity: 1;
        color: rgba(227, 237, 233, var(--tw-text-opacity));
      }

      :is(.dark #theme-proxio .sticky #navbarCollapse li > a:hover) {
        --tw-text-opacity: 1;
        color: rgba(149, 204, 193, var(--tw-text-opacity));
      }

      :is(.dark #theme-proxio .sticky #navbarCollapse li > button) {
        --tw-text-opacity: 1;
        color: rgba(227, 237, 233, var(--tw-text-opacity));
      }

      #navbarCollapse li .ud-menu-scroll.active {
        opacity: 0.7;
      }

      #theme-proxio .sticky #navbarCollapse li .ud-menu-scroll.active {
        --tw-text-opacity: 1;
        color: rgba(47, 92, 86, var(--tw-text-opacity));
        opacity: 1;
      }

      #theme-proxio .sticky .loginBtn {
        --tw-text-opacity: 1;
        color: rgba(43, 57, 52, var(--tw-text-opacity));
      }

      #theme-proxio .sticky .loginBtn:hover {
        --tw-text-opacity: 1;
        color: rgba(47, 92, 86, var(--tw-text-opacity));
        opacity: 1;
      }

      :is(.dark #theme-proxio .sticky .loginBtn) {
        --tw-text-opacity: 1;
        color: rgba(227, 237, 233, var(--tw-text-opacity));
      }

      :is(.dark #theme-proxio .sticky .loginBtn:hover) {
        --tw-text-opacity: 1;
        color: rgba(149, 204, 193, var(--tw-text-opacity));
      }

      #theme-proxio .sticky .signUpBtn {
        background: var(--dewx-gradient-1);
        --tw-text-opacity: 1;
        color: rgba(253, 251, 247, var(--tw-text-opacity));
      }

      #theme-proxio .sticky .signUpBtn:hover {
        background: linear-gradient(135deg, #274a45 0%, #3f6f68 100%);
        --tw-text-opacity: 1;
        color: rgba(253, 251, 247, var(--tw-text-opacity));
      }

      #theme-proxio .sticky #themeSwitcher ~ span {
        --tw-text-opacity: 1;
        color: rgba(43, 57, 52, var(--tw-text-opacity));
      }

      :is(.dark #theme-proxio .sticky #themeSwitcher ~ span) {
        --tw-text-opacity: 1;
        color: rgba(227, 237, 233, var(--tw-text-opacity));
      }

      .navbarTogglerActive > span:nth-child(1) {
        top: 7px;
        --tw-rotate: 45deg;
        transform: translate(var(--tw-translate-x), var(--tw-translate-y))
          rotate(var(--tw-rotate)) skewX(var(--tw-skew-x))
          skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x))
          scaleY(var(--tw-scale-y));
      }

      .navbarTogglerActive > span:nth-child(2) {
        opacity: 0;
      }

      .navbarTogglerActive > span:nth-child(3) {
        top: -8px;
        --tw-rotate: 135deg;
        transform: translate(var(--tw-translate-x), var(--tw-translate-y))
          rotate(var(--tw-rotate)) skewX(var(--tw-skew-x))
          skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x))
          scaleY(var(--tw-scale-y));
      }

      .text-body-color {
        --tw-text-opacity: 1;
        color: rgb(99 115 129 / var(--tw-text-opacity));
      }

      .text-body-secondary {
        --tw-text-opacity: 1;
        color: rgb(136 153 168 / var(--tw-text-opacity));
      }

      .common-carousel .swiper-button-next:after,
      .common-carousel .swiper-button-prev:after {
        display: none;
      }

      .common-carousel .swiper-button-next,
      .common-carousel .swiper-button-prev {
        position: static !important;
        margin: 0px;
        height: 3rem;
        width: 3rem;
        border-radius: 0.5rem;
        --tw-bg-opacity: 1;
        background-color: rgba(251, 248, 241, var(--tw-bg-opacity));
        --tw-text-opacity: 1;
        color: rgba(43, 57, 52, var(--tw-text-opacity));
        --tw-shadow: 0px 12px 24px 0px rgba(47, 92, 86, 0.12);
        --tw-shadow-colored: 0px 12px 24px 0px var(--tw-shadow-color);
        box-shadow:
          var(--tw-ring-offset-shadow, 0 0 #0000),
          var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow);
        transition-duration: 200ms;
        transition-timing-function: cubic-bezier(0, 0, 0.2, 1);
      }

      .common-carousel .swiper-button-next:hover,
      .common-carousel .swiper-button-prev:hover {
        --tw-bg-opacity: 1;
        background-color: rgba(47, 92, 86, var(--tw-bg-opacity));
        --tw-text-opacity: 1;
        color: rgba(253, 251, 247, var(--tw-text-opacity));
        --tw-shadow: 0 0 #0000;
        --tw-shadow-colored: 0 0 #0000;
        box-shadow:
          var(--tw-ring-offset-shadow, 0 0 #0000),
          var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow);
      }

      :is(.dark .common-carousel .swiper-button-next),
      :is(.dark .common-carousel .swiper-button-prev) {
        --tw-bg-opacity: 1;
        background-color: rgba(31, 52, 49, var(--tw-bg-opacity));
        --tw-text-opacity: 1;
        color: rgba(227, 237, 233, var(--tw-text-opacity));
      }

      /* L noir scroll feedback: every theme-level progress affordance is grayscale. */
      html:has(#theme-qianqian) {
        scrollbar-color: #b9b8b2 #090909;
      }
      ::-webkit-scrollbar {
        width: 8px;
      }
      ::-webkit-scrollbar-track {
        background: #090909;
        border-radius: 0;
      }
      ::-webkit-scrollbar-thumb {
        border: 2px solid #090909;
        border-radius: 0;
        background: #b9b8b2;
        transition: background-color var(--dur-short) var(--ease-out);
      }
      ::-webkit-scrollbar-thumb:hover {
        background: #f0efe9;
      }

      /* 现代化卡片阴影系统 - 参考dewx.top */
      .shadow-modern {
        box-shadow: 0 14px 36px -20px rgba(47, 92, 86, 0.35);
      }
      .shadow-modern-lg {
        box-shadow: 0 22px 48px -18px rgba(47, 92, 86, 0.25);
      }
      .shadow-modern-xl {
        box-shadow: 0 28px 60px -18px rgba(47, 92, 86, 0.28);
      }

      /* 文本截断样式 */
      .line-clamp-1 {
        overflow: hidden;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 1;
      }
      .line-clamp-2 {
        overflow: hidden;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }
      .line-clamp-3 {
        overflow: hidden;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 3;
      }

      /* 现代化渐变背景 */
      .bg-gradient-modern {
        background: var(--dewx-gradient-1);
      }
      .bg-gradient-modern-blue {
        background: var(--dewx-gradient-2);
      }
      .bg-gradient-modern-purple {
        background: var(--dewx-gradient-3);
      }
      .bg-gradient-magazine {
        background: var(--dewx-gradient-bg);
      }

      /* 玻璃态效果 */
      .glass-effect {
        background: rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.2);
      }
      .glass-effect-dark {
        background: rgba(0, 0, 0, 0.1);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      /* 现代化动画 */
      .hover-lift {
        transition:
          transform 0.3s ease,
          box-shadow 0.3s ease;
      }
      .hover-lift:hover {
        transform: translateY(-4px);
        box-shadow:
          0 20px 25px -5px rgba(0, 0, 0, 0.1),
          0 10px 10px -5px rgba(0, 0, 0, 0.04);
      }

      /* 3D悬浮效果 */
      .hover-3d {
        transform-style: preserve-3d;
        transition: transform 0.3s ease;
      }
      .hover-3d:hover {
        transform: perspective(1000px) rotateX(5deg) rotateY(5deg) scale(1.02);
      }

      /* 现代化发光效果 */
      .glow-effect {
        transition: box-shadow 0.3s ease;
      }
      .glow-effect:hover {
        box-shadow:
          0 0 20px rgba(47, 92, 86, 0.25),
          0 0 40px rgba(184, 106, 91, 0.18);
      }

      /* 现代化边框动画 */
      .border-animate {
        position: relative;
        overflow: hidden;
      }
      .border-animate::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(
          90deg,
          transparent,
          rgba(184, 106, 91, 0.35),
          transparent
        );
        transform: translateX(-100%);
        transition: transform var(--dur-long) var(--ease-out);
      }
      .border-animate:hover::before {
        transform: translateX(100%);
      }

      /* 现代化渐变文字 */
      .gradient-text {
        background: linear-gradient(
          135deg,
          var(--dewx-primary),
          var(--dewx-secondary)
        );
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
      }

      /* 现代化脉冲动画 */
      .pulse-animation {
        animation: pulse-glow 2s ease-in-out infinite;
      }
      @keyframes pulse-glow {
        0%,
        100% {
          box-shadow: 0 0 20px rgba(47, 92, 86, 0.25);
        }
        50% {
          box-shadow: 0 0 30px rgba(184, 106, 91, 0.35);
        }
      }

      /* 加载动画 */
      @keyframes shimmer {
        0% {
          background-position: -468px 0;
        }
        100% {
          background-position: 468px 0;
        }
      }
      .shimmer {
        animation: shimmer 1.5s ease-in-out infinite;
        background: linear-gradient(
          to right,
          #f6f7f8 8%,
          #edeef1 18%,
          #f6f7f8 33%
        );
        background-size: 800px 104px;
      }

      /* 千浅特效样式增强 */
      .fx-fade-rise {
        opacity: 0;
        transform: translateY(30px);
        transition:
          opacity var(--dur-long) var(--ease-out),
          transform var(--dur-long) var(--ease-out);
      }
      .fx-fade-rise.in-view {
        opacity: 1;
        transform: translateY(0);
      }

      /* 现代化按钮样式 */
      .btn-modern {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 12px 24px;
        font-weight: 600;
        text-decoration: none;
        border-radius: 12px;
        transition:
          color var(--dur-short) var(--ease-out),
          transform var(--dur-micro) var(--ease-out);
        overflow: hidden;
      }
      .btn-modern::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(
          90deg,
          transparent,
          rgba(255, 255, 255, 0.2),
          transparent
        );
        transform: translateX(-100%);
        transition: transform var(--dur-long) var(--ease-out);
      }
      .btn-modern:hover::before {
        transform: translateX(100%);
      }

      /* 响应式字体 */
      @media (max-width: 640px) {
        .text-responsive-xl {
          font-size: 1.5rem;
          line-height: 2rem;
        }
      }
      @media (min-width: 641px) {
        .text-responsive-xl {
          font-size: 2.25rem;
          line-height: 2.5rem;
        }
      }
      @media (min-width: 1024px) {
        .text-responsive-xl {
          font-size: 3rem;
          line-height: 1;
        }
      }

      /* 趣味组件 - 返回顶部按钮样式 */
      .cd-top {
        display: inline-block;
        height: 40px;
        width: 40px;
        position: fixed;
        bottom: 40px;
        right: 20px;
        border-radius: 50%;
        background-color: var(--qianqian-primary);
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
        overflow: hidden;
        text-indent: 100%;
        white-space: nowrap;
        transition:
          background-color var(--dur-short) var(--ease-out),
          transform var(--dur-micro) var(--ease-out);
        z-index: 1000;
      }

      .cd-top::before {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 0;
        height: 0;
        border-left: 8px solid transparent;
        border-right: 8px solid transparent;
        border-bottom: 12px solid white;
      }

      .cd-top:hover {
        background-color: var(--qianqian-accent);
        transform: scale(1.1);
      }

      /* cd-top 可见状态 */
      .cd-is-visible {
        visibility: visible;
        opacity: 1;
      }

      #live2d-widget {
        padding: 18px 12px 0;
        border-radius: 32px 32px 12px 12px;
        border: 1px solid rgba(47, 92, 86, 0.25);
        background: linear-gradient(
          180deg,
          rgba(251, 248, 241, 0.96),
          rgba(220, 236, 229, 0.9)
        );
        box-shadow: 0 26px 48px -20px rgba(47, 92, 86, 0.35);
        overflow: visible;
      }

      .dark #live2d-widget {
        background: linear-gradient(
          180deg,
          rgba(24, 42, 40, 0.92),
          rgba(33, 59, 55, 0.85)
        );
        border-color: rgba(149, 204, 193, 0.35);
        box-shadow: 0 20px 40px -18px rgba(10, 24, 22, 0.65);
      }

      #live2d-widget::before {
        content: '';
        position: absolute;
        inset: 8px 10px 12px;
        background:
          radial-gradient(
            circle at 20% 10%,
            rgba(214, 232, 226, 0.85),
            transparent 60%
          ),
          radial-gradient(
            circle at 80% 15%,
            rgba(196, 221, 212, 0.7),
            transparent 55%
          );
        border-radius: 26px;
        pointer-events: none;
        opacity: 0.8;
        z-index: 1;
      }

      #live2d-widget.pet-greeting {
        animation: pet-greeting-bounce 1.1s ease;
      }

      @keyframes pet-greeting-bounce {
        0% {
          transform: translateY(0) scale(1);
        }
        20% {
          transform: translateY(-8px) scale(1.03);
        }
        48% {
          transform: translateY(0) scale(0.98);
        }
        76% {
          transform: translateY(-4px) scale(1.02);
        }
        100% {
          transform: translateY(0) scale(1);
        }
      }

      /* cd-top 淡出效果 */
      .cd-fade-out {
        opacity: 0.8;
      }

      /* faa-float 浮动动画 */
      .faa-float {
        animation: float 2s ease-in-out infinite;
      }

      @keyframes float {
        0%,
        100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(-10px);
        }
      }

      /* animated 动画类 */
      .animated {
        animation-duration: 1s;
        animation-fill-mode: both;
      }

      /* Live2D画布样式 */
      #live2d {
        position: relative;
        z-index: 2;
        transition: opacity 0.3s ease;
      }

      #live2d:hover {
        opacity: 0.8;
      }

      /* ================================================================
           L NOIR — theme-wide dossier system
           ================================================================ */
      body {
        background: var(--l-paper) !important;
        color: var(--l-ink) !important;
        font-family: var(--l-sans) !important;
      }

      #theme-qianqian {
        position: relative;
        overflow: clip;
        background: var(--l-paper) !important;
        color: var(--l-ink);
      }

      #theme-qianqian::before {
        content: '';
        position: fixed;
        inset: 0;
        z-index: 99999;
        pointer-events: none;
        opacity: 0.045;
        background-image:
          repeating-radial-gradient(
            circle at 29% 21%,
            rgba(0, 0, 0, 0.26) 0 0.45px,
            transparent 0.8px 3px
          ),
          repeating-linear-gradient(
            94deg,
            transparent 0 7px,
            rgba(0, 0, 0, 0.07) 8px,
            transparent 9px 14px
          );
        mix-blend-mode: multiply;
      }

      #theme-qianqian a {
        color: inherit;
      }
      #theme-qianqian :where(h1, h2, h3, h4, h5, h6) {
        min-width: 0;
        overflow-wrap: anywhere;
        font-style: normal;
      }
      #theme-qianqian :where(a, button, [role='button']):focus-visible {
        outline: 2px solid var(--color-focus) !important;
        outline-offset: 3px;
      }
      #theme-qianqian :where(button, [role='button']):active {
        transform: translateY(1px);
      }
      #theme-qianqian :where(button, [role='button']):disabled {
        cursor: not-allowed !important;
        opacity: 0.55;
        filter: grayscale(1);
      }
      #theme-qianqian ::selection {
        background: var(--l-ink);
        color: var(--l-white);
      }
      #theme-qianqian :where(.l-section, #team, #about) {
        scroll-margin-top: 64px;
      }

      #theme-qianqian .l-header {
        position: sticky;
        top: 0;
        z-index: 1000;
        display: grid;
        grid-template-columns: minmax(190px, 1fr) auto minmax(190px, 1fr);
        align-items: center;
        height: 64px;
        padding: 0 clamp(18px, 4vw, 64px);
        border-bottom: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(8, 8, 8, 0.96);
        color: var(--l-paper);
        transition:
          background 0.25s ease,
          backdrop-filter 0.25s ease;
      }
      #theme-qianqian .l-header.is-scrolled {
        background: rgba(8, 8, 8, 0.84);
        backdrop-filter: blur(16px);
      }
      #theme-qianqian .l-scroll-progress {
        position: absolute;
        right: 0;
        bottom: -1px;
        left: 0;
        height: 1px;
        background: var(--l-paper);
        transform: scaleX(0);
        transform-origin: left;
        will-change: transform;
      }
      #theme-qianqian .l-header-brand {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        width: max-content;
      }
      #theme-qianqian .l-header-mark {
        font:
          italic 700 35px/0.8 Georgia,
          serif;
      }
      #theme-qianqian .l-header-brand > span:last-child {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      #theme-qianqian .l-header-brand b {
        font-size: 13px;
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-header-brand small {
        color: rgba(255, 255, 255, 0.42);
        font: 7px/1 var(--l-mono);
        letter-spacing: 0.18em;
      }
      #theme-qianqian .l-header-nav {
        justify-self: center;
        filter: grayscale(1);
      }
      #theme-qianqian .l-header-nav > div,
      #theme-qianqian .l-header-nav nav {
        position: static !important;
        width: auto !important;
        max-width: none !important;
        min-height: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        overflow: visible !important;
      }
      #theme-qianqian .l-header-nav ul {
        margin: 0 !important;
        gap: clamp(20px, 3vw, 44px);
      }
      #theme-qianqian .l-header-nav a {
        color: rgba(255, 255, 255, 0.68) !important;
        font: 10px/1 var(--l-mono) !important;
        letter-spacing: 0.13em;
        text-transform: uppercase;
      }
      #theme-qianqian .l-header-nav a:hover {
        color: #fff !important;
      }
      #theme-qianqian .l-header-nav li > a,
      #theme-qianqian .l-header-nav li > button {
        min-height: 44px !important;
        margin: 0 !important;
        padding: 8px 0 !important;
        border: 0 !important;
        border-radius: 0 !important;
        background: transparent !important;
        color: rgba(255, 255, 255, 0.68) !important;
        box-shadow: none !important;
        font: 10px/1 var(--l-mono) !important;
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-header-nav .menus_item_child {
        padding: 12px !important;
        border: 1px solid var(--l-line) !important;
        border-radius: 0 !important;
        background: rgba(8, 8, 8, 0.97) !important;
      }
      #theme-qianqian .l-header-tools {
        display: flex;
        justify-self: end;
        align-items: center;
        gap: 18px;
      }
      #theme-qianqian .l-header-tools button {
        width: auto !important;
        height: auto !important;
        min-width: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 0 !important;
        background: transparent !important;
        color: rgba(255, 255, 255, 0.52) !important;
        box-shadow: none !important;
        font: 9px/1 var(--l-mono) !important;
        letter-spacing: 0.14em;
      }
      #theme-qianqian .l-header-tools button:hover {
        color: #fff !important;
        transform: none !important;
      }
      #theme-qianqian .l-menu-trigger {
        display: none !important;
      }
      #theme-qianqian [data-ai-dock] button {
        border: 1px solid rgba(255, 255, 255, 0.28) !important;
        border-radius: 0 !important;
        background: rgba(8, 8, 8, 0.9) !important;
        color: var(--l-paper) !important;
        box-shadow: 8px 8px 0 rgba(0, 0, 0, 0.16) !important;
      }
      #theme-qianqian [data-ai-dock] button:hover {
        transform: translate(-2px, -2px) !important;
        background: var(--l-paper) !important;
        color: var(--l-ink) !important;
      }
      #theme-qianqian [data-ai-dock] button i {
        color: currentColor !important;
      }

      #theme-qianqian .l-section {
        position: relative;
        z-index: 2;
        width: min(100% - 40px, 1440px);
        margin: 0 auto;
        padding: clamp(84px, 11vw, 160px) clamp(18px, 4vw, 64px);
        border-inline: 1px solid var(--l-line-dark);
        background: var(--l-paper);
      }
      #theme-qianqian .l-section + .l-section {
        border-top: 1px solid var(--l-line-dark);
      }
      #theme-qianqian .l-ticker {
        position: relative;
        z-index: 3;
        width: min(100% - 40px, 1440px);
        margin: 0 auto;
        overflow: hidden;
        border-inline: 1px solid var(--l-line-dark);
        border-bottom: 1px solid var(--l-line-dark);
        background: var(--l-paper);
      }
      #theme-qianqian .l-ticker::before,
      #theme-qianqian .l-ticker::after {
        content: '';
        position: absolute;
        z-index: 2;
        top: 0;
        bottom: 0;
        width: min(10vw, 120px);
        pointer-events: none;
      }
      #theme-qianqian .l-ticker::before {
        left: 0;
        background: linear-gradient(90deg, var(--l-paper), transparent);
      }
      #theme-qianqian .l-ticker::after {
        right: 0;
        background: linear-gradient(-90deg, var(--l-paper), transparent);
      }
      #theme-qianqian .l-ticker-track {
        display: flex;
        width: max-content;
        animation: l-ticker-run 46s linear infinite;
        will-change: transform;
      }
      #theme-qianqian .l-ticker-group {
        display: flex;
        flex-shrink: 0;
      }
      #theme-qianqian .l-ticker-group > span {
        display: inline-flex;
        align-items: center;
        gap: 28px;
        min-height: 76px;
        padding: 0 clamp(30px, 4vw, 70px);
        border-right: 1px solid var(--l-line-dark);
        color: var(--l-ink);
        font: 650 clamp(0.85rem, 1.25vw, 1.05rem) / 1 var(--l-sans);
        letter-spacing: 0.03em;
        white-space: nowrap;
      }
      #theme-qianqian .l-ticker-group i {
        color: var(--l-smoke);
        font: 8px/1 var(--l-mono);
        font-style: normal;
      }
      #theme-qianqian .l-ticker:hover .l-ticker-track,
      #theme-qianqian .l-ticker:focus-within .l-ticker-track {
        animation-play-state: paused;
      }
      #theme-qianqian .l-section-head {
        display: grid;
        grid-template-columns: minmax(0, 1.65fr) minmax(240px, 0.55fr);
        gap: clamp(28px, 5vw, 88px);
        align-items: start;
        margin-bottom: clamp(52px, 8vw, 104px);
      }
      #theme-qianqian .l-section-head > div {
        display: none;
      }
      #theme-qianqian .l-section-head span {
        color: var(--l-smoke);
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.2em;
      }
      #theme-qianqian .l-section-head > div p {
        margin: 10px 0 0;
        font: 600 11px/1.4 var(--l-mono);
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }
      #theme-qianqian .l-section-head h2 {
        margin: 0;
        min-width: 0;
        overflow-wrap: anywhere;
        font-size: var(--text-display);
        font-weight: 700;
        font-style: normal;
        line-height: 1.02;
        letter-spacing: -0.045em;
      }
      #theme-qianqian .l-section-head > p {
        margin: 0;
        color: var(--l-smoke);
        font: var(--text-base) / 1.75 var(--font-body);
      }

      #theme-qianqian .l-case-list {
        border-top: 2px solid var(--l-ink);
      }
      #theme-qianqian .l-case-row {
        display: grid;
        grid-template-columns:
          54px minmax(170px, 0.9fr) minmax(180px, 0.9fr)
          minmax(260px, 1.5fr) 24px;
        gap: 24px;
        align-items: baseline;
        padding: 28px 0;
        border-bottom: 1px solid var(--l-line-dark);
        transition: background-color var(--dur-short) var(--ease-out);
      }
      #theme-qianqian .l-case-row:hover {
        background: rgba(8, 8, 8, 0.045);
      }
      #theme-qianqian .l-case-row > span {
        color: var(--l-smoke);
        font: 10px/1 var(--l-mono);
      }
      #theme-qianqian .l-case-row h3 {
        margin: 0;
        font-size: 19px;
        font-weight: 650;
      }
      #theme-qianqian .l-case-row b {
        font: 500 11px/1.5 var(--l-mono);
      }
      #theme-qianqian .l-case-row p {
        margin: 0;
        color: #595955;
        font-size: 14px;
        line-height: 1.75;
      }
      #theme-qianqian .l-case-row i {
        font-style: normal;
      }

      #theme-qianqian .l-profile {
        background: var(--l-carbon);
        color: var(--l-paper);
      }
      #theme-qianqian .l-profile .l-section-head > div {
        border-color: var(--l-paper);
      }
      #theme-qianqian .l-profile .l-section-head > p,
      #theme-qianqian .l-profile .l-section-head span {
        color: rgba(255, 255, 255, 0.42);
      }
      #theme-qianqian .l-profile-grid {
        display: grid;
        grid-template-columns: minmax(280px, 0.8fr) minmax(380px, 1.2fr);
        gap: clamp(40px, 8vw, 120px);
      }
      #theme-qianqian .l-profile-photo {
        position: relative;
        min-height: 570px;
        margin: 0;
        overflow: hidden;
        background: #202020;
      }
      #theme-qianqian .l-profile-photo img {
        object-fit: cover;
        filter: grayscale(1) contrast(1.18);
      }
      #theme-qianqian .l-anonymous-subject {
        position: absolute;
        inset: 0;
        overflow: hidden;
        background:
          linear-gradient(
            90deg,
            rgba(255, 255, 255, 0.06) 1px,
            transparent 1px
          ),
          linear-gradient(
            rgba(255, 255, 255, 0.06) 1px,
            transparent 1px
          ),
          radial-gradient(circle at 60% 35%, #292929, #080808 68%);
        background-size: 64px 64px, 64px 64px, auto;
      }
      #theme-qianqian .l-anonymous-mark {
        position: absolute;
        top: 44%;
        left: 50%;
        color: rgba(255, 255, 255, 0.9);
        font:
          italic 700 clamp(13rem, 28vw, 26rem) / 0.7 Georgia,
          serif;
        letter-spacing: -0.12em;
        transform: translate(-50%, -50%);
        text-shadow: 0 0 80px rgba(255, 255, 255, 0.16);
      }
      #theme-qianqian .l-anonymous-code {
        position: absolute;
        z-index: 2;
        right: 22px;
        bottom: 62px;
        left: 22px;
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 10px;
        align-items: end;
        padding-top: 12px;
        border-top: 1px solid rgba(255, 255, 255, 0.32);
        font-family: var(--l-mono);
      }
      #theme-qianqian .l-anonymous-code span,
      #theme-qianqian .l-anonymous-code small {
        color: rgba(255, 255, 255, 0.4);
        font-size: 8px;
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-anonymous-code b {
        grid-row: 1 / 3;
        grid-column: 2;
        font-size: 24px;
        letter-spacing: 0.08em;
      }
      #theme-qianqian .l-anonymous-scan {
        position: absolute;
        z-index: 3;
        top: 0;
        right: 0;
        left: 0;
        height: 1px;
        background: rgba(255, 255, 255, 0.52);
        box-shadow: 0 0 24px rgba(255, 255, 255, 0.55);
        animation: l-scan 5s ease-in-out infinite;
      }
      #theme-qianqian .l-profile-photo::after {
        content: '';
        position: absolute;
        inset: 0;
        box-shadow: inset 0 0 90px rgba(0, 0, 0, 0.75);
      }
      #theme-qianqian .l-profile-photo figcaption {
        position: absolute;
        z-index: 2;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        justify-content: space-between;
        padding: 14px;
        background: rgba(0, 0, 0, 0.82);
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-profile-copy > p {
        margin: 0;
        color: rgba(255, 255, 255, 0.72);
        font-size: clamp(1.25rem, 2.4vw, 2.15rem);
        line-height: 1.58;
        letter-spacing: -0.02em;
      }
      #theme-qianqian .l-profile-facts {
        margin-top: 58px;
        border-top: 1px solid var(--l-line);
      }
      #theme-qianqian .l-profile-facts > div {
        display: grid;
        grid-template-columns: 42px minmax(140px, 0.8fr) 1.2fr;
        gap: 20px;
        padding: 19px 0;
        border-bottom: 1px solid var(--l-line);
      }
      #theme-qianqian .l-profile-facts span {
        color: rgba(255, 255, 255, 0.3);
        font: 9px/1.5 var(--l-mono);
      }
      #theme-qianqian .l-profile-facts b {
        font-size: 13px;
      }
      #theme-qianqian .l-profile-facts p {
        margin: 0;
        color: rgba(255, 255, 255, 0.5);
        font: 10px/1.5 var(--l-mono);
      }
      #theme-qianqian .l-text-link {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        margin-top: 36px;
        padding-bottom: 6px;
        border-bottom: 1px solid currentColor;
        font: 11px/1 var(--l-mono);
        letter-spacing: 0.12em;
      }

      #theme-qianqian .l-metrics {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        margin-bottom: clamp(72px, 10vw, 136px);
        border-top: 2px solid var(--l-ink);
        border-bottom: 1px solid var(--l-line-dark);
      }
      #theme-qianqian .l-metric {
        min-height: 190px;
        padding: 24px 22px;
        border-right: 1px solid var(--l-line-dark);
      }
      #theme-qianqian .l-metric:last-child {
        border-right: 0;
      }
      #theme-qianqian .l-metric strong {
        display: block;
        font: 500 clamp(3.2rem, 6vw, 6.8rem) / 0.9 var(--l-sans);
        letter-spacing: -0.08em;
      }
      #theme-qianqian .l-metric > span {
        display: block;
        margin-top: 24px;
        font-size: 13px;
        font-weight: 700;
      }
      #theme-qianqian .l-metric small {
        display: block;
        margin-top: 7px;
        color: var(--l-smoke);
        font: 9px/1.5 var(--l-mono);
        letter-spacing: 0.08em;
      }
      #theme-qianqian .l-case-explorer {
        display: grid;
        grid-template-columns: minmax(250px, 0.54fr) minmax(0, 1.46fr);
        border-top: 2px solid var(--l-ink);
        border-bottom: 1px solid var(--l-line-dark);
      }
      #theme-qianqian .l-case-tabs {
        border-right: 1px solid var(--l-line-dark);
      }
      #theme-qianqian .l-case-tabs button {
        display: grid !important;
        grid-template-columns: 32px 1fr 18px;
        gap: 12px;
        align-items: center;
        width: 100%;
        min-height: 112px;
        padding: 20px 18px !important;
        border: 0 !important;
        border-bottom: 1px solid var(--l-line-dark) !important;
        border-radius: 0 !important;
        background: transparent !important;
        color: var(--l-ink) !important;
        box-shadow: none !important;
        text-align: left;
        transition:
          background-color var(--dur-short) var(--ease-out),
          color var(--dur-short) var(--ease-out) !important;
      }
      #theme-qianqian .l-case-tabs button:last-child {
        border-bottom: 0 !important;
      }
      #theme-qianqian .l-case-tabs button:hover,
      #theme-qianqian .l-case-tabs button.is-active {
        transform: none !important;
        background: var(--l-ink) !important;
        color: var(--l-paper) !important;
      }
      #theme-qianqian .l-case-tabs button > span,
      #theme-qianqian .l-case-tabs button small {
        color: var(--l-smoke);
        font: 9px/1.4 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-case-tabs button b {
        display: block;
        margin-top: 8px;
        font-size: 15px;
        white-space: nowrap;
      }
      #theme-qianqian .l-case-tabs button i {
        font-style: normal;
      }
      #theme-qianqian .l-case-panel {
        min-width: 0;
        animation: l-case-reveal var(--dur-short) var(--ease-out) both;
      }
      #theme-qianqian .l-case-visual {
        position: relative;
        min-height: 470px;
        margin: 0;
        overflow: hidden;
        background: #181818;
      }
      #theme-qianqian .l-case-visual img {
        object-fit: cover;
        object-position: center;
        filter: grayscale(1) contrast(1.12) brightness(0.72);
        transition: transform 0.8s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #theme-qianqian .l-network-visual {
        position: absolute;
        inset: 0;
        overflow: hidden;
        background:
          repeating-linear-gradient(
            90deg,
            transparent 0 79px,
            rgba(255, 255, 255, 0.08) 80px
          ),
          repeating-linear-gradient(
            0deg,
            transparent 0 79px,
            rgba(255, 255, 255, 0.08) 80px
          ),
          radial-gradient(circle at 50% 50%, #303030, #090909 70%);
        color: var(--l-paper);
      }
      #theme-qianqian .l-network-visual::before,
      #theme-qianqian .l-network-visual::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 50%;
        width: min(54vw, 620px);
        aspect-ratio: 1;
        border: 1px solid rgba(255, 255, 255, 0.18);
        border-radius: 50%;
        transform: translate(-50%, -50%);
      }
      #theme-qianqian .l-network-visual::after {
        width: min(34vw, 380px);
        border-style: dashed;
      }
      #theme-qianqian .l-network-core {
        position: absolute;
        z-index: 2;
        top: 50%;
        left: 50%;
        display: grid;
        place-content: center;
        width: 180px;
        aspect-ratio: 1;
        border: 1px solid rgba(255, 255, 255, 0.48);
        background: rgba(5, 5, 5, 0.86);
        text-align: center;
        transform: translate(-50%, -50%) rotate(45deg);
      }
      #theme-qianqian .l-network-core > * {
        transform: rotate(-45deg);
      }
      #theme-qianqian .l-network-core strong {
        font-size: 24px;
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-network-core small {
        margin-top: 8px;
        color: rgba(255, 255, 255, 0.42);
        font: 7px/1 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-network-visual > span {
        position: absolute;
        z-index: 3;
        padding: 9px 12px;
        border: 1px solid rgba(255, 255, 255, 0.32);
        background: #0b0b0b;
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.08em;
        transform: translate(-50%, -50%);
      }
      #theme-qianqian .l-network-visual > span:nth-of-type(1) {
        top: 21%;
        left: 28%;
      }
      #theme-qianqian .l-network-visual > span:nth-of-type(2) {
        top: 28%;
        left: 76%;
      }
      #theme-qianqian .l-network-visual > span:nth-of-type(3) {
        top: 77%;
        left: 72%;
      }
      #theme-qianqian .l-network-visual > span:nth-of-type(4) {
        top: 73%;
        left: 24%;
      }
      #theme-qianqian .l-case-panel:hover .l-case-visual img {
        transform: scale(1.035);
      }
      #theme-qianqian .l-case-visual::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, transparent 48%, rgba(0, 0, 0, 0.8));
        pointer-events: none;
      }
      #theme-qianqian .l-case-visual figcaption {
        position: absolute;
        z-index: 2;
        right: 0;
        bottom: 0;
        left: 0;
        display: flex;
        justify-content: space-between;
        padding: 20px 24px;
        color: #fff;
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-case-detail {
        padding: clamp(28px, 5vw, 66px);
      }
      #theme-qianqian .l-case-titleline {
        display: grid;
        grid-template-columns: 55px 1fr;
        align-items: start;
      }
      #theme-qianqian .l-case-titleline > span {
        padding-top: 10px;
        color: var(--l-smoke);
        font: 9px/1 var(--l-mono);
      }
      #theme-qianqian .l-case-titleline h3 {
        margin: 0;
        font-size: clamp(2.3rem, 5vw, 5rem);
        font-weight: 550;
        line-height: 0.94;
        letter-spacing: -0.06em;
      }
      #theme-qianqian .l-case-lead {
        max-width: 750px;
        margin: 30px 0 0 55px;
        color: #50504c;
        font-size: clamp(1.02rem, 1.65vw, 1.35rem);
        line-height: 1.65;
      }
      #theme-qianqian .l-case-facts {
        display: flex;
        flex-wrap: wrap;
        gap: 0;
        margin: 34px 0 44px 55px;
      }
      #theme-qianqian .l-case-facts span {
        padding: 10px 14px;
        border: 1px solid var(--l-ink);
        font: 10px/1 var(--l-mono);
      }
      #theme-qianqian .l-case-facts span + span {
        border-left: 0;
      }
      #theme-qianqian .l-case-detail dl {
        margin: 0;
        border-top: 1px solid var(--l-line-dark);
      }
      #theme-qianqian .l-case-detail dl > div {
        display: grid;
        grid-template-columns: 150px 1fr;
        gap: 24px;
        padding: 22px 0;
        border-bottom: 1px solid var(--l-line-dark);
      }
      #theme-qianqian .l-case-detail dt {
        color: var(--l-smoke);
        font: 9px/1.5 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-case-detail dd {
        margin: 0;
        color: #4e4e4a;
        font-size: 14px;
        line-height: 1.8;
      }
      #theme-qianqian .l-case-detail > a {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        gap: 20px;
        margin-top: 32px;
        padding-bottom: 6px;
        border-bottom: 1px solid currentColor;
        color: var(--l-ink) !important;
        font: 10px/1 var(--l-mono);
        letter-spacing: 0.12em;
      }

      #theme-qianqian .l-profile-sticky {
        align-self: start;
        position: sticky;
        top: 96px;
      }
      #theme-qianqian .l-profile-note {
        margin: 16px 0 0;
        color: rgba(255, 255, 255, 0.34);
        font: 9px/1.6 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-profile-copy blockquote {
        margin: 54px 0;
        padding: 24px 0 24px 30px;
        border-left: 2px solid var(--l-paper);
        color: rgba(255, 255, 255, 0.5);
        font-size: 15px;
        line-height: 1.9;
      }
      #theme-qianqian .l-capability-index {
        border-top: 1px solid var(--l-line);
      }
      #theme-qianqian .l-capability-index > div {
        display: grid;
        grid-template-columns: 42px minmax(145px, 0.7fr) 1.3fr;
        gap: 20px;
        padding: 20px 0;
        border-bottom: 1px solid var(--l-line);
      }
      #theme-qianqian .l-capability-index span,
      #theme-qianqian .l-subsection-label {
        color: rgba(255, 255, 255, 0.3);
        font: 9px/1.5 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-capability-index b {
        font-size: 13px;
      }
      #theme-qianqian .l-capability-index p {
        margin: 0;
        color: rgba(255, 255, 255, 0.48);
        font: 10px/1.7 var(--l-mono);
      }
      #theme-qianqian .l-timeline {
        margin-top: 88px;
      }
      #theme-qianqian .l-subsection-label {
        padding-bottom: 14px;
        border-bottom: 2px solid var(--l-paper);
      }
      #theme-qianqian .l-timeline-row {
        display: grid;
        grid-template-columns: 86px minmax(150px, 0.7fr) 1.3fr;
        gap: 20px;
        padding: 24px 0;
        border-bottom: 1px solid var(--l-line);
      }
      #theme-qianqian .l-timeline-row time {
        color: rgba(255, 255, 255, 0.35);
        font: 10px/1.6 var(--l-mono);
      }
      #theme-qianqian .l-timeline-row b {
        font-size: 14px;
      }
      #theme-qianqian .l-timeline-row p {
        margin: 0;
        color: rgba(255, 255, 255, 0.5);
        font-size: 13px;
        line-height: 1.8;
      }
      #theme-qianqian .l-work-loop {
        display: grid;
        grid-template-columns: minmax(260px, 0.72fr) minmax(0, 1.28fr);
        gap: clamp(48px, 8vw, 120px);
        margin-top: clamp(100px, 12vw, 180px);
        padding-top: 38px;
        border-top: 2px solid var(--l-paper);
      }
      #theme-qianqian .l-work-loop-intro > span {
        color: rgba(255, 255, 255, 0.35);
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-work-loop-intro h3 {
        margin: 28px 0 0;
        font-size: clamp(2rem, 4vw, 4.6rem);
        font-weight: 500;
        line-height: 1;
        letter-spacing: -0.055em;
      }
      #theme-qianqian .l-work-loop-steps {
        border-top: 1px solid var(--l-line);
      }
      #theme-qianqian .l-work-loop-steps > div {
        display: grid;
        grid-template-columns: 42px 130px 1fr;
        gap: 18px;
        padding: 22px 0;
        border-bottom: 1px solid var(--l-line);
      }
      #theme-qianqian .l-work-loop-steps span {
        color: rgba(255, 255, 255, 0.3);
        font: 9px/1.6 var(--l-mono);
      }
      #theme-qianqian .l-work-loop-steps b {
        font-size: 13px;
      }
      #theme-qianqian .l-work-loop-steps p {
        margin: 0;
        color: rgba(255, 255, 255, 0.5);
        font-size: 13px;
        line-height: 1.75;
      }
      @keyframes l-case-reveal {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }

      #theme-qianqian .l-writing-list {
        border-top: 2px solid var(--l-ink);
      }
      #theme-qianqian .l-file-card {
        position: relative;
        display: grid;
        grid-template-columns: 70px minmax(300px, 1fr) minmax(230px, 0.54fr);
        min-height: 310px;
        border-bottom: 1px solid var(--l-line-dark);
      }
      #theme-qianqian .l-file-card:nth-child(even) {
        grid-template-columns: minmax(230px, 0.54fr) 70px minmax(300px, 1fr);
      }
      #theme-qianqian .l-file-card:nth-child(even) .l-file-image {
        grid-column: 1;
        grid-row: 1;
      }
      #theme-qianqian .l-file-card:nth-child(even) .l-file-number {
        grid-column: 2;
        grid-row: 1;
      }
      #theme-qianqian .l-file-card:nth-child(even) .l-file-main {
        grid-column: 3;
        grid-row: 1;
        padding-right: 0;
        padding-left: clamp(24px, 4vw, 58px);
      }
      #theme-qianqian .l-file-number {
        padding-top: 28px;
        color: var(--l-smoke);
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.1em;
        writing-mode: vertical-rl;
      }
      #theme-qianqian .l-file-main {
        display: flex;
        flex-direction: column;
        padding: 28px clamp(24px, 4vw, 58px) 28px 0;
      }
      #theme-qianqian .l-file-meta {
        display: flex;
        gap: 26px;
        color: var(--l-smoke);
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.12em;
      }
      #theme-qianqian .l-file-title h3 {
        max-width: 760px;
        margin: 28px 0 18px;
        font-size: clamp(1.65rem, 3vw, 3.4rem);
        font-weight: 520;
        line-height: 1.08;
        letter-spacing: -0.04em;
        transition: letter-spacing 0.25s ease;
      }
      #theme-qianqian .l-file-title,
      #theme-qianqian .l-file-title h3 {
        color: var(--l-ink) !important;
      }
      #theme-qianqian .l-file-title:hover h3 {
        letter-spacing: -0.02em;
      }
      #theme-qianqian .l-file-main > p {
        max-width: 660px;
        margin: 0;
        color: #5d5d58;
        font-size: 14px;
        line-height: 1.78;
      }
      #theme-qianqian .l-file-footer {
        display: flex;
        gap: 24px;
        align-items: center;
        margin-top: auto;
        padding-top: 26px;
      }
      #theme-qianqian .l-file-footer > a,
      #theme-qianqian .l-file-footer > button {
        display: inline-flex !important;
        align-items: center;
        min-height: 44px;
        padding: 0 !important;
        border: 0 !important;
        border-bottom: 1px solid currentColor !important;
        border-radius: 0 !important;
        background: transparent !important;
        color: var(--l-ink) !important;
        box-shadow: none !important;
        font: 9px/1 var(--l-mono) !important;
        letter-spacing: 0.1em;
      }
      #theme-qianqian .l-file-footer > button:hover {
        transform: none !important;
      }
      #theme-qianqian .l-file-tags {
        display: flex;
        gap: 10px;
        margin-left: auto;
        color: var(--l-smoke);
        font: 9px/1 var(--l-mono);
      }
      #theme-qianqian .l-file-image {
        position: relative;
        overflow: hidden;
        background: #1b1b1b;
        height: clamp(310px, 24vw, 340px);
        min-height: 0;
      }
      #theme-qianqian .l-file-image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        filter: grayscale(1) contrast(1.12);
        transition:
          filter 0.35s ease,
          transform 0.55s ease;
      }
      #theme-qianqian .l-file-image:hover img {
        filter: grayscale(1) contrast(1.3);
        transform: scale(1.025);
      }
      #theme-qianqian .l-file-image > span {
        position: absolute;
        right: 12px;
        bottom: 12px;
        padding: 6px 8px;
        background: rgba(0, 0, 0, 0.76);
        color: #fff;
        font: 8px/1 var(--l-mono);
        letter-spacing: 0.14em;
      }
      #theme-qianqian .l-file-comments {
        grid-column: 2 / -1;
        padding: 32px;
        border-top: 1px dashed var(--l-line-dark);
      }

      #theme-qianqian .l-contact {
        position: relative;
        z-index: 2;
        display: grid;
        grid-template-columns: minmax(0, 1.45fr) minmax(260px, 0.55fr);
        gap: clamp(36px, 8vw, 120px);
        width: min(100% - 40px, 1440px);
        margin: 0 auto;
        padding: clamp(64px, 9vw, 112px) clamp(18px, 4vw, 64px);
        border: 1px solid var(--l-line-dark);
        border-top-width: 2px;
        background: var(--l-paper);
      }
      #theme-qianqian .l-contact-copy > p {
        margin: 0 0 var(--space-lg);
        color: var(--l-smoke);
        font: var(--text-xs) / 1.4 var(--l-mono);
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }
      #theme-qianqian .l-contact h2 {
        max-width: 15ch;
        margin: 0;
        overflow-wrap: anywhere;
        font-size: var(--text-display);
        font-weight: 700;
        font-style: normal;
        line-height: 1.02;
        letter-spacing: -0.045em;
      }
      #theme-qianqian .l-contact-action {
        align-self: end;
      }
      #theme-qianqian .l-contact-action > p {
        margin: 0;
        color: var(--l-smoke);
        font: var(--text-base) / 1.7 var(--font-body);
      }
      #theme-qianqian .l-contact-action > a {
        display: inline-flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-xl);
        min-height: 44px;
        margin-top: var(--space-xl);
        padding: 0 0 var(--space-xs);
        border-bottom: 1px solid currentColor;
        color: var(--l-ink) !important;
        font: 700 var(--text-sm) / 1 var(--font-body);
        white-space: nowrap;
        transition: opacity var(--dur-short) var(--ease-out);
      }
      #theme-qianqian .l-contact-action > a:hover {
        opacity: 0.58;
      }
      #theme-qianqian .l-contact-action > a:focus-visible {
        outline: 2px solid var(--color-focus);
        outline-offset: 4px;
      }

      #theme-qianqian #main-wrapper .l-file-title,
      #theme-qianqian #main-wrapper .l-file-title h3,
      #theme-qianqian #main-wrapper .l-file-footer > a,
      #theme-qianqian #main-wrapper .l-case-detail > a,
      #theme-qianqian #main-wrapper .l-contact-action > a,
      #theme-qianqian #main-wrapper .l-text-link {
        color: var(--l-ink) !important;
      }

      #theme-qianqian .l-page-banner {
        position: relative;
        padding: clamp(100px, 15vw, 190px) max(24px, calc((100vw - 1120px) / 2))
          70px;
        border-bottom: 1px solid var(--l-line-dark);
        background: var(--l-carbon);
        color: var(--l-paper);
      }
      #theme-qianqian .l-page-banner > div {
        display: flex;
        justify-content: space-between;
        color: rgba(255, 255, 255, 0.38);
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.16em;
      }
      #theme-qianqian .l-page-banner h1 {
        max-width: 1000px;
        margin: 54px 0 20px;
        font-size: clamp(2.8rem, 7vw, 7.4rem);
        font-weight: 500;
        line-height: 0.98;
        letter-spacing: -0.07em;
      }
      #theme-qianqian .l-page-banner p {
        max-width: 720px;
        margin: 0;
        color: rgba(255, 255, 255, 0.52);
        line-height: 1.8;
      }
      #theme-qianqian #container-inner {
        max-width: 980px !important;
        padding-block: clamp(44px, 7vw, 96px) !important;
      }
      #theme-qianqian #article-wrapper {
        padding: clamp(22px, 4vw, 52px);
        border: 1px solid var(--l-line-dark);
        background: #f6f5f0;
        box-shadow: 18px 18px 0 rgba(8, 8, 8, 0.06);
      }
      #theme-qianqian .notion {
        color: var(--l-ink) !important;
      }
      #theme-qianqian .notion-title,
      #theme-qianqian .notion-h1,
      #theme-qianqian .notion-h2,
      #theme-qianqian .notion-h3 {
        color: var(--l-ink) !important;
        letter-spacing: -0.035em;
      }
      #theme-qianqian .notion-quote {
        border-left: 2px solid var(--l-ink) !important;
        color: #4e4e4a;
        font-family: Georgia, serif;
        font-style: italic;
      }

      #theme-qianqian .l-footer {
        position: relative;
        z-index: 2;
        display: grid;
        grid-template-columns: 0.65fr 1.2fr 0.8fr;
        gap: clamp(32px, 7vw, 100px);
        padding: clamp(70px, 10vw, 140px) clamp(24px, 6vw, 96px) 28px;
        background: #050505;
        color: var(--l-paper);
      }
      #theme-qianqian .l-footer-mark {
        color: #fff;
        font:
          italic 700 clamp(9rem, 20vw, 20rem) / 0.68 Georgia,
          serif;
      }
      #theme-qianqian .l-footer-copy > span {
        color: rgba(255, 255, 255, 0.38);
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.2em;
      }
      #theme-qianqian .l-footer-copy h2 {
        margin: 34px 0 18px;
        font-size: clamp(2.5rem, 5vw, 5.5rem);
        font-weight: 500;
        line-height: 0.98;
        letter-spacing: -0.06em;
      }
      #theme-qianqian .l-footer-copy p {
        color: rgba(255, 255, 255, 0.5);
        line-height: 1.8;
      }
      #theme-qianqian .l-footer-copy > a {
        display: inline-block;
        margin-top: 24px;
        border-bottom: 1px solid currentColor;
        font: 10px/1.8 var(--l-mono);
      }
      #theme-qianqian .l-footer-links {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 24px;
      }
      #theme-qianqian .l-footer-links > div {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      #theme-qianqian .l-footer-links b {
        margin-bottom: 10px;
        color: rgba(255, 255, 255, 0.35);
        font: 9px/1 var(--l-mono);
        letter-spacing: 0.15em;
      }
      #theme-qianqian .l-footer-links a {
        font-size: 13px;
        color: rgba(255, 255, 255, 0.72);
      }
      #theme-qianqian .l-footer-bottom {
        grid-column: 1 / -1;
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        margin-top: 80px;
        padding-top: 22px;
        border-top: 1px solid var(--l-line);
        color: rgba(255, 255, 255, 0.35);
        font: 8px/1.5 var(--l-mono);
        letter-spacing: 0.1em;
      }
      #theme-qianqian .l-footer-bottom > div {
        justify-self: end;
      }

      #theme-qianqian .qianqian-hero-scene {
        filter: grayscale(1) contrast(1.25);
      }
      #theme-qianqian > canvas,
      #theme-qianqian .fixed.inset-0 canvas {
        filter: grayscale(1);
        opacity: 0.2;
      }
      #theme-qianqian .bg-white,
      #theme-qianqian .bg-gray-1,
      #theme-qianqian section.bg-white,
      #theme-qianqian section.bg-gray-1 {
        background: var(--l-paper) !important;
      }
      #theme-qianqian .text-primary {
        color: var(--l-ink) !important;
      }
      #theme-qianqian .border-gray-200,
      #theme-qianqian .border-gray-100 {
        border-color: var(--l-line-dark) !important;
      }
      #theme-qianqian #posts-wrapper,
      #theme-qianqian #category-list,
      #theme-qianqian #tags-list {
        position: relative;
        z-index: 2;
      }
      #theme-qianqian #category-list h2,
      #theme-qianqian #tags-list a {
        border: 1px solid var(--l-line-dark);
        border-radius: 0 !important;
        background: transparent !important;
      }
      #theme-qianqian #category-list h2:hover,
      #theme-qianqian #tags-list a:hover {
        background: var(--l-ink) !important;
        color: var(--l-paper) !important;
      }

      @media (max-width: 1023px) {
        #theme-qianqian .l-header {
          grid-template-columns: 1fr auto;
          height: 48px;
          padding-inline: 14px;
        }
        #theme-qianqian .l-header-mark {
          font-size: 29px;
        }
        #theme-qianqian .l-header-brand small {
          display: none;
        }
        #theme-qianqian .l-header-nav {
          display: none;
        }
        #theme-qianqian .l-header-tools {
          gap: 14px;
        }
        #theme-qianqian .l-menu-trigger {
          display: block !important;
        }
        #theme-qianqian nav[id*='navbarCollapse'] {
          top: 48px !important;
          background: rgba(8, 8, 8, 0.98) !important;
          color: #fff;
          border-color: rgba(255, 255, 255, 0.12) !important;
        }
        #theme-qianqian .l-section-head {
          grid-template-columns: minmax(0, 1.45fr) minmax(220px, 0.55fr);
        }
        #theme-qianqian .l-case-row {
          grid-template-columns: 38px 1fr 1fr;
        }
        #theme-qianqian .l-case-row p {
          grid-column: 2 / -1;
        }
        #theme-qianqian .l-case-row i {
          display: none;
        }
        #theme-qianqian .l-metrics {
          grid-template-columns: repeat(2, 1fr);
        }
        #theme-qianqian .l-metric:nth-child(2) {
          border-right: 0;
        }
        #theme-qianqian .l-metric:nth-child(-n + 2) {
          border-bottom: 1px solid var(--l-line-dark);
        }
        #theme-qianqian .l-case-explorer {
          grid-template-columns: 220px minmax(0, 1fr);
        }
        #theme-qianqian .l-case-detail dl > div {
          grid-template-columns: 120px 1fr;
        }
        #theme-qianqian .l-work-loop {
          grid-template-columns: 1fr;
        }
        #theme-qianqian .l-file-card {
          grid-template-columns: 52px 1fr 260px;
        }
        #theme-qianqian .l-footer {
          grid-template-columns: 0.5fr 1.5fr;
        }
        #theme-qianqian .l-footer-links {
          grid-column: 2;
        }
      }

      @media (max-width: 767px) {
        #theme-qianqian :where(.l-section, #team, #about) {
          scroll-margin-top: 48px;
        }
        #theme-qianqian .l-section {
          width: calc(100% - 24px);
          padding: 72px 18px;
        }
        #theme-qianqian .l-ticker {
          width: calc(100% - 24px);
        }
        #theme-qianqian .l-ticker-group > span {
          min-height: 60px;
          padding-inline: 26px;
          font-size: 12px;
        }
        #theme-qianqian .l-section-head {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          margin-bottom: 52px;
        }
        #theme-qianqian .l-section-head > div {
          display: none;
        }
        #theme-qianqian .l-section-head h2 {
          font-size: clamp(2.25rem, 11vw, 4rem);
        }
        #theme-qianqian .l-section-head > p {
          margin-top: 24px;
        }
        #theme-qianqian .l-case-row {
          grid-template-columns: 28px 1fr;
          gap: 12px;
          padding: 22px 0;
        }
        #theme-qianqian .l-case-row h3 {
          font-size: 17px;
        }
        #theme-qianqian .l-case-row b,
        #theme-qianqian .l-case-row p {
          grid-column: 2;
        }
        #theme-qianqian .l-metrics {
          grid-template-columns: 1fr 1fr;
          margin-bottom: 76px;
        }
        #theme-qianqian .l-metric {
          min-height: 150px;
          padding: 20px 14px;
        }
        #theme-qianqian .l-metric strong {
          font-size: clamp(2.7rem, 14vw, 4.4rem);
        }
        #theme-qianqian .l-metric > span {
          margin-top: 18px;
          font-size: 12px;
        }
        #theme-qianqian .l-case-explorer {
          display: block;
        }
        #theme-qianqian .l-contact {
          grid-template-columns: minmax(0, 1fr);
          width: calc(100% - 24px);
          padding: 64px 18px;
        }
        #theme-qianqian .l-contact-action {
          margin-top: var(--space-xl);
        }
        #theme-qianqian .l-case-tabs {
          display: flex;
          overflow-x: auto;
          border-right: 0;
          border-bottom: 1px solid var(--l-line-dark);
          scrollbar-width: none;
        }
        #theme-qianqian .l-case-tabs::-webkit-scrollbar {
          display: none;
        }
        #theme-qianqian .l-case-tabs button {
          flex: 0 0 210px;
          min-height: 96px;
          border-right: 1px solid var(--l-line-dark) !important;
          border-bottom: 0 !important;
        }
        #theme-qianqian .l-case-visual {
          min-height: 310px;
        }
        #theme-qianqian .l-network-core {
          width: 124px;
        }
        #theme-qianqian .l-network-core strong {
          font-size: 17px;
        }
        #theme-qianqian .l-network-visual::before {
          width: 360px;
        }
        #theme-qianqian .l-network-visual::after {
          width: 230px;
        }
        #theme-qianqian .l-case-detail {
          padding: 34px 0 10px;
        }
        #theme-qianqian .l-case-titleline {
          grid-template-columns: 38px 1fr;
        }
        #theme-qianqian .l-case-lead,
        #theme-qianqian .l-case-facts {
          margin-left: 38px;
        }
        #theme-qianqian .l-case-facts {
          display: grid;
          grid-template-columns: 1fr;
        }
        #theme-qianqian .l-case-facts span + span {
          border-top: 0;
          border-left: 1px solid var(--l-ink);
        }
        #theme-qianqian .l-case-detail dl > div {
          display: block;
        }
        #theme-qianqian .l-case-detail dd {
          margin-top: 10px;
        }
        #theme-qianqian .l-profile-grid {
          display: block;
        }
        #theme-qianqian .l-profile-sticky {
          position: static;
        }
        #theme-qianqian .l-profile-photo {
          min-height: 440px;
          margin-bottom: 42px;
        }
        #theme-qianqian .l-profile-copy > p {
          font-size: 1.15rem;
        }
        #theme-qianqian .l-profile-facts > div {
          grid-template-columns: 28px 1fr;
        }
        #theme-qianqian .l-profile-facts p {
          grid-column: 2;
        }
        #theme-qianqian .l-capability-index > div,
        #theme-qianqian .l-timeline-row {
          grid-template-columns: 34px 1fr;
        }
        #theme-qianqian .l-capability-index p,
        #theme-qianqian .l-timeline-row p {
          grid-column: 2;
        }
        #theme-qianqian .l-timeline {
          margin-top: 66px;
        }
        #theme-qianqian .l-work-loop {
          display: block;
          margin-top: 100px;
        }
        #theme-qianqian .l-work-loop-steps {
          margin-top: 52px;
        }
        #theme-qianqian .l-work-loop-steps > div {
          grid-template-columns: 32px 92px 1fr;
          gap: 10px;
        }
        #theme-qianqian .l-file-card {
          display: grid;
          grid-template-columns: 32px 1fr;
          padding: 24px 0;
        }
        #theme-qianqian .l-file-card:nth-child(even) {
          grid-template-columns: 32px 1fr;
        }
        #theme-qianqian .l-file-card:nth-child(even) .l-file-number {
          grid-column: 1;
          grid-row: 1 / 3;
        }
        #theme-qianqian .l-file-card:nth-child(even) .l-file-main {
          grid-column: 2;
          grid-row: 1;
          padding: 0;
        }
        #theme-qianqian .l-file-card:nth-child(even) .l-file-image {
          grid-column: 2;
          grid-row: auto;
        }
        #theme-qianqian .l-file-number {
          grid-row: 1 / 3;
          padding-top: 0;
        }
        #theme-qianqian .l-file-main {
          padding: 0;
        }
        #theme-qianqian .l-file-title h3 {
          margin-top: 20px;
          font-size: 1.75rem;
        }
        #theme-qianqian .l-file-image {
          grid-column: 2;
          height: 210px;
          margin-top: 24px;
        }
        #theme-qianqian .l-file-footer {
          flex-wrap: wrap;
        }
        #theme-qianqian .l-file-tags {
          width: 100%;
          margin: 8px 0 0;
        }
        #theme-qianqian .l-file-comments {
          grid-column: 2;
          padding: 20px 0;
        }
        #theme-qianqian .l-page-banner {
          padding: 86px 22px 52px;
        }
        #theme-qianqian .l-page-banner h1 {
          margin-top: 38px;
        }
        #theme-qianqian #article-wrapper {
          padding: 20px;
          box-shadow: 8px 8px 0 rgba(8, 8, 8, 0.06);
        }
        #theme-qianqian .l-footer {
          display: block;
          padding-inline: 24px;
        }
        #theme-qianqian .l-footer-mark {
          font-size: 12rem;
        }
        #theme-qianqian .l-footer-copy {
          margin-top: 42px;
        }
        #theme-qianqian .l-footer-links {
          margin-top: 54px;
        }
        #theme-qianqian .l-footer-bottom {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 22px;
          margin-top: 60px;
        }
        #theme-qianqian .l-footer-bottom > div {
          justify-self: auto;
        }
      }

      @keyframes l-ticker-run {
        to {
          transform: translate3d(-50%, 0, 0);
        }
      }
      @keyframes l-scan {
        0%,
        100% {
          opacity: 0;
          transform: translateY(0);
        }
        18%,
        82% {
          opacity: 0.75;
        }
        50% {
          transform: translateY(570px);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #theme-qianqian *,
        #theme-qianqian *::before,
        #theme-qianqian *::after {
          scroll-behavior: auto !important;
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }
    `}</style>
  )
}

export { Style }
// Cache invalidation trigger - 2025年 9月11日 星期四 12时00分33秒 CST
