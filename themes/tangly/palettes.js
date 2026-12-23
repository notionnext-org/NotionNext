/**
 * Tangly 主题 4 套成熟个人品牌配色预设
 * 默认启用 editorial（纸墨编辑风 · 浅色），支持通过 config 或顶栏圆点实时切换
 */
export const TANGLY_PALETTES = {
  editorial: {
    id: 'editorial',
    label: '纸墨编辑',
    swatch: '#f7f5f0',
    swatchAccent: '#1e3a5f',
    scheme: 'light',
    vars: {
      bg: '#f7f5f0',
      surface: '#ffffff',
      surfaceElevated: '#fcfbf8',
      cardGradientEnd: '#f9f8f4',
      text: '#18181b',
      muted: '#5c584f',
      accent: '#1e3a5f',
      accentHover: '#152b47',
      accentContrast: '#f7f5f0',
      accentText: '#1e3a5f',
      accentSoft: 'rgba(30, 58, 95, 0.08)',
      accentBorder: 'rgba(30, 58, 95, 0.28)',
      line: 'rgba(24, 24, 27, 0.1)',
      lineStrong: 'rgba(24, 24, 27, 0.19)',
      bandBg: '#edeae2',
      btnSecondaryBg: 'rgba(24, 24, 27, 0.04)',
      tagBg: 'rgba(24, 24, 27, 0.04)',
      orbWarm: 'rgba(180, 83, 9, 0.13)',
      orbWarmMid: 'rgba(217, 119, 6, 0.07)',
      orbCool: 'rgba(30, 58, 95, 0.14)',
      orbCoolMid: 'rgba(59, 130, 246, 0.06)',
      vignetteEdge: 'rgba(247, 245, 240, 0.45)',
      spotGlow: 'rgba(30, 58, 95, 0.11)',
      spotGlowMid: 'rgba(180, 83, 9, 0.05)',
      outroWarm: 'rgba(180, 83, 9, 0.14)',
      outroCool: 'rgba(30, 58, 95, 0.14)',
      progressEnd: '#b45309',
      shimmer: 'rgba(255, 255, 255, 0.35)'
    }
  },
  graphite: {
    id: 'graphite',
    label: '石墨钛黑',
    swatch: '#0b0d11',
    swatchAccent: '#5e6ad2',
    scheme: 'dark',
    vars: {
      bg: '#0b0d11',
      surface: '#12151c',
      surfaceElevated: '#181c26',
      cardGradientEnd: '#0f1218',
      text: '#eceef2',
      muted: '#9098a6',
      accent: '#5e6ad2',
      accentHover: '#7580e0',
      accentContrast: '#ffffff',
      accentText: '#9aa4f5',
      accentSoft: 'rgba(94, 106, 210, 0.14)',
      accentBorder: 'rgba(94, 106, 210, 0.42)',
      line: 'rgba(255, 255, 255, 0.09)',
      lineStrong: 'rgba(255, 255, 255, 0.17)',
      bandBg: '#0e1117',
      btnSecondaryBg: 'rgba(255, 255, 255, 0.05)',
      tagBg: 'rgba(255, 255, 255, 0.04)',
      orbWarm: 'rgba(94, 106, 210, 0.32)',
      orbWarmMid: 'rgba(129, 140, 248, 0.13)',
      orbCool: 'rgba(56, 189, 248, 0.22)',
      orbCoolMid: 'rgba(14, 165, 233, 0.09)',
      vignetteEdge: 'rgba(11, 13, 17, 0.56)',
      spotGlow: 'rgba(94, 106, 210, 0.2)',
      spotGlowMid: 'rgba(56, 189, 248, 0.07)',
      outroWarm: 'rgba(94, 106, 210, 0.28)',
      outroCool: 'rgba(56, 189, 248, 0.18)',
      progressEnd: '#38bdf8',
      shimmer: 'rgba(255, 255, 255, 0.38)'
    }
  },
  forest: {
    id: 'forest',
    label: '深松古铜',
    swatch: '#0e1412',
    swatchAccent: '#d4a373',
    scheme: 'dark',
    vars: {
      bg: '#0e1412',
      surface: '#151d19',
      surfaceElevated: '#1c2722',
      cardGradientEnd: '#111815',
      text: '#eef1ee',
      muted: '#96a49c',
      accent: '#d4a373',
      accentHover: '#e0b48a',
      accentContrast: '#0e1412',
      accentText: '#e0b48a',
      accentSoft: 'rgba(212, 163, 115, 0.12)',
      accentBorder: 'rgba(212, 163, 115, 0.38)',
      line: 'rgba(238, 241, 238, 0.1)',
      lineStrong: 'rgba(238, 241, 238, 0.18)',
      bandBg: '#111916',
      btnSecondaryBg: 'rgba(238, 241, 238, 0.05)',
      tagBg: 'rgba(238, 241, 238, 0.04)',
      orbWarm: 'rgba(212, 163, 115, 0.26)',
      orbWarmMid: 'rgba(224, 180, 138, 0.1)',
      orbCool: 'rgba(52, 211, 153, 0.18)',
      orbCoolMid: 'rgba(16, 185, 129, 0.07)',
      vignetteEdge: 'rgba(14, 20, 18, 0.56)',
      spotGlow: 'rgba(212, 163, 115, 0.18)',
      spotGlowMid: 'rgba(52, 211, 153, 0.06)',
      outroWarm: 'rgba(212, 163, 115, 0.26)',
      outroCool: 'rgba(52, 211, 153, 0.16)',
      progressEnd: '#34d399',
      shimmer: 'rgba(255, 255, 255, 0.38)'
    }
  },
  swiss: {
    id: 'swiss',
    label: '极简白',
    swatch: '#fafafa',
    swatchAccent: '#0066dc',
    scheme: 'light',
    vars: {
      bg: '#fafafa',
      surface: '#ffffff',
      surfaceElevated: '#f4f4f5',
      cardGradientEnd: '#f7f7f8',
      text: '#0a0a0a',
      muted: '#5f6368',
      accent: '#0a0a0a',
      accentHover: '#262626',
      accentContrast: '#ffffff',
      accentText: '#0066dc',
      accentSoft: 'rgba(0, 102, 220, 0.08)',
      accentBorder: 'rgba(10, 10, 10, 0.26)',
      line: 'rgba(10, 10, 10, 0.1)',
      lineStrong: 'rgba(10, 10, 10, 0.2)',
      bandBg: '#f1f1f2',
      btnSecondaryBg: 'rgba(10, 10, 10, 0.04)',
      tagBg: 'rgba(10, 10, 10, 0.04)',
      orbWarm: 'rgba(0, 102, 220, 0.1)',
      orbWarmMid: 'rgba(59, 130, 246, 0.05)',
      orbCool: 'rgba(10, 10, 10, 0.06)',
      orbCoolMid: 'rgba(10, 10, 10, 0.03)',
      vignetteEdge: 'rgba(250, 250, 250, 0.45)',
      spotGlow: 'rgba(0, 102, 220, 0.1)',
      spotGlowMid: 'rgba(10, 10, 10, 0.04)',
      outroWarm: 'rgba(0, 102, 220, 0.12)',
      outroCool: 'rgba(10, 10, 10, 0.07)',
      progressEnd: '#0066dc',
      shimmer: 'rgba(255, 255, 255, 0.34)'
    }
  }
}

export const PALETTE_LIST = Object.values(TANGLY_PALETTES)

export const resolvePaletteId = raw => {
  const key = String(raw || 'editorial').trim().toLowerCase()
  return TANGLY_PALETTES[key] ? key : 'editorial'
}

export const buildPaletteCss = () =>
  PALETTE_LIST.map(p => {
    const v = p.vars
    return `
    #theme-tangly[data-palette='${p.id}'] {
      color-scheme: ${p.scheme};
      --p-bg: ${v.bg};
      --p-surface: ${v.surface};
      --p-surface-elevated: ${v.surfaceElevated};
      --p-card-end: ${v.cardGradientEnd};
      --p-text: ${v.text};
      --p-muted: ${v.muted};
      --p-accent: ${v.accent};
      --p-accent-hover: ${v.accentHover};
      --p-accent-contrast: ${v.accentContrast};
      --p-accent-text: ${v.accentText};
      --p-accent-soft: ${v.accentSoft};
      --p-accent-border: ${v.accentBorder};
      --p-line: ${v.line};
      --p-line-strong: ${v.lineStrong};
      --p-band-bg: ${v.bandBg};
      --p-btn-secondary-bg: ${v.btnSecondaryBg};
      --p-tag-bg: ${v.tagBg};
      --p-orb-warm: ${v.orbWarm};
      --p-orb-warm-mid: ${v.orbWarmMid};
      --p-orb-cool: ${v.orbCool};
      --p-orb-cool-mid: ${v.orbCoolMid};
      --p-vignette-edge: ${v.vignetteEdge};
      --p-spot-glow: ${v.spotGlow};
      --p-spot-glow-mid: ${v.spotGlowMid};
      --p-outro-warm: ${v.outroWarm};
      --p-outro-cool: ${v.outroCool};
      --p-progress-end: ${v.progressEnd};
      --p-shimmer: ${v.shimmer};
      --tangly-console-bg: ${v.bg};
      --tangly-console-card: ${v.surface};
      --tangly-console-text: ${v.text};
      --tangly-console-text-secondary: ${v.muted};
      --tangly-console-border: ${v.line};
      --tangly-accent: ${v.accent};
    }`
  }).join('\n')
