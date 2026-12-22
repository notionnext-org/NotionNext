import LazyImage from '@/components/LazyImage'
import { useCallback, useEffect, useRef, useState } from 'react'
import { edConfig } from '../lib/configHelper'
import { resolveCoverPresentation } from '../lib/coverFit'

/**
 * 通用智能封面图组件（editorial 主题）
 * - mode='hero'：文章详情页头图，默认按自然比例完整铺开（方图/竖图自动柔焦底衬装裱限高不霸屏，永不裁字）
 * - mode='card'：首页/列表/侧栏卡片缩略图，容器比例保持齐平，加载后按真实宽高比自动切换 cover / contain+柔焦底衬
 * - 支持 Notion 配置表远程覆盖 EDITORIAL_COVER_FIT_MODE: 'auto' | 'contain' | 'cover'
 */
const SmartCoverImage = ({
  src,
  alt = '',
  mode = 'card',
  aspectClass = '',
  targetRatio = 16 / 9,
  width,
  height,
  priority = false,
  containerClassName = '',
  imgClassName = '',
  tolerance = 1.18,
  style
}) => {
  const wrapRef = useRef(null)
  const [dims, setDims] = useState({ src: null, naturalWidth: 0, naturalHeight: 0 })
  const fitMode = edConfig('EDITORIAL_COVER_FIT_MODE', 'auto')

  const updateDims = useCallback(
    (w, h) => {
      if (w > 0 && h > 0) {
        setDims(prev =>
          prev.src === src && prev.naturalWidth === w && prev.naturalHeight === h
            ? prev
            : { src, naturalWidth: w, naturalHeight: h }
        )
      }
    },
    [src]
  )

  useEffect(() => {
    setDims({ src: null, naturalWidth: 0, naturalHeight: 0 })
    const el = wrapRef.current?.querySelector('img[data-src]')
    if (
      el &&
      !el.classList.contains('lazy-image-placeholder') &&
      el.complete &&
      el.naturalWidth > 0 &&
      el.naturalHeight > 0
    ) {
      updateDims(el.naturalWidth, el.naturalHeight)
    }
  }, [src, updateDims])

  const handleLoad = useCallback(
    payload => {
      if (payload && payload.naturalWidth > 0 && payload.naturalHeight > 0) {
        updateDims(payload.naturalWidth, payload.naturalHeight)
      }
    },
    [updateDims]
  )

  if (!src) return null

  const naturalWidth = dims.src === src ? dims.naturalWidth : 0
  const naturalHeight = dims.src === src ? dims.naturalHeight : 0
  const presentation = resolveCoverPresentation({
    mode,
    naturalWidth,
    naturalHeight,
    targetRatio,
    fitMode,
    tolerance
  })

  if (mode === 'hero') {
    const isCover = presentation.fit === 'cover'
    const isContainBox = presentation.fit === 'contain'

    return (
      <div
        ref={wrapRef}
        className={`relative w-full overflow-hidden rounded-xl ${containerClassName}`}
        style={{
          border: '1px solid var(--ed-line)',
          backgroundColor: 'var(--ed-surface)',
          ...style
        }}>
        {presentation.needsBackdrop && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              aria-hidden='true'
              alt=''
              src={src}
              className='pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl dark:opacity-25'
            />
            <div
              aria-hidden='true'
              className='pointer-events-none absolute inset-0'
              style={{
                backgroundColor:
                  'color-mix(in srgb, var(--ed-surface) 60%, transparent)'
              }}
            />
          </>
        )}

        {isCover ? (
          <div className='aspect-[16/9] max-h-[60vh] w-full overflow-hidden'>
            <LazyImage
              priority={priority}
              alt={alt}
              src={src}
              width={width || 1440}
              height={height || 810}
              onLoad={handleLoad}
              className={`h-full w-full object-cover ${imgClassName}`}
            />
          </div>
        ) : (
          <div className='relative z-10 flex w-full items-center justify-center'>
            <LazyImage
              priority={priority}
              alt={alt}
              src={src}
              width={width || 1440}
              onLoad={handleLoad}
              className={
                isContainBox
                  ? `mx-auto block max-h-[72vh] w-auto max-w-full object-contain ${imgClassName}`
                  : `mx-auto block h-auto max-h-[76vh] w-full object-contain ${imgClassName}`
              }
              style={{ aspectRatio: 'auto' }}
            />
          </div>
        )}
      </div>
    )
  }

  // mode === 'card'
  const useContain = presentation.fit === 'contain'

  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden ${aspectClass} ${containerClassName}`}
      style={{
        backgroundColor: 'var(--ed-surface-alt)',
        ...style
      }}>
      {presentation.needsBackdrop && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            aria-hidden='true'
            alt=''
            src={src}
            className='pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-xl dark:opacity-30'
          />
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0'
            style={{
              backgroundColor:
                'color-mix(in srgb, var(--ed-surface-alt) 48%, transparent)'
            }}
          />
        </>
      )}

      <LazyImage
        priority={priority}
        alt={alt}
        src={src}
        width={width}
        onLoad={handleLoad}
        className={`relative z-10 h-full w-full ${
          useContain ? 'object-contain' : 'object-cover'
        } ${imgClassName}`}
        style={{ aspectRatio: 'auto' }}
      />
    </div>
  )
}

export default SmartCoverImage
