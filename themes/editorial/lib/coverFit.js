/**
 * editorial 主题封面图智能适配决策（纯函数，便于单测与跨场景复用）
 *
 * - mode='hero'（文章详情页头图）：永不裁切主体文字
 *   - fitMode='cover'：显式回退传统满幅裁切
 *   - 否则：方图/4:3/竖图（ratio < 1.45）或强制 contain → 居中完整装裱 + 柔焦底衬
 *     常见横图（ratio >= 1.45，如 16:9、16:10、21:9）或未知尺寸 → natural 自然比例完整铺开
 * - mode='card'（首页头条、标准卡片、次条卡片、侧栏缩略图）：保持队列高度齐平 + 按容差防裁切
 *   - fitMode='cover'：强制满幅裁切
 *   - fitMode='contain'：强制完整显示 + 柔焦底衬
 *   - fitMode='auto'：原图比例与容器比例差值 <= tolerance（默认 1.18，约 ±15%）→ cover；
 *     差值超出容差（竖图、方图、4:3 进 16:9、超宽横幅）→ contain + 柔焦底衬
 */

export const VALID_COVER_FIT_MODES = ['auto', 'contain', 'cover']

export function normalizeCoverFitMode(rawMode) {
  const mode = String(rawMode || '').trim().toLowerCase()
  return VALID_COVER_FIT_MODES.includes(mode) ? mode : 'auto'
}

function getValidRatio(width, height) {
  const w = Number(width)
  const h = Number(height)
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return null
  }
  return w / h
}

export function resolveCoverPresentation({
  mode = 'card',
  naturalWidth = 0,
  naturalHeight = 0,
  targetRatio = 16 / 9,
  fitMode = 'auto',
  tolerance = 1.18,
  heroContainThreshold = 1.45
} = {}) {
  const resolvedMode = normalizeCoverFitMode(fitMode)
  const imgRatio = getValidRatio(naturalWidth, naturalHeight)

  if (mode === 'hero') {
    if (resolvedMode === 'cover') {
      return { fit: 'cover', needsBackdrop: false, aspectRatio: imgRatio }
    }
    if (resolvedMode === 'contain') {
      return { fit: 'contain', needsBackdrop: true, aspectRatio: imgRatio }
    }
    if (imgRatio !== null && imgRatio < heroContainThreshold) {
      return { fit: 'contain', needsBackdrop: true, aspectRatio: imgRatio }
    }
    return { fit: 'natural', needsBackdrop: false, aspectRatio: imgRatio }
  }

  // mode === 'card'
  if (resolvedMode === 'cover') {
    return { fit: 'cover', needsBackdrop: false, aspectRatio: imgRatio }
  }
  if (resolvedMode === 'contain') {
    return { fit: 'contain', needsBackdrop: true, aspectRatio: imgRatio }
  }

  if (imgRatio === null) {
    return { fit: 'cover', needsBackdrop: false, aspectRatio: null }
  }

  const safeTarget =
    Number.isFinite(Number(targetRatio)) && Number(targetRatio) > 0
      ? Number(targetRatio)
      : 16 / 9
  const safeTolerance =
    Number.isFinite(Number(tolerance)) && Number(tolerance) >= 1
      ? Number(tolerance)
      : 1.18
  const ratioDiff = Math.max(imgRatio / safeTarget, safeTarget / imgRatio)

  if (ratioDiff <= safeTolerance) {
    return { fit: 'cover', needsBackdrop: false, aspectRatio: imgRatio }
  }
  return { fit: 'contain', needsBackdrop: true, aspectRatio: imgRatio }
}
