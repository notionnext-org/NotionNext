import { siteConfig } from '@/lib/config'
import Head from 'next/head'
import { useCallback, useEffect, useRef, useState } from 'react'

const getTargetImageWidth = (width, maxWidth) => {
  const parsedWidth = Number(width)
  const parsedMaxWidth = Number(maxWidth)

  if (Number.isFinite(parsedWidth) && parsedWidth > 0) {
    return Number.isFinite(parsedMaxWidth) && parsedMaxWidth > 0
      ? Math.min(parsedWidth, parsedMaxWidth)
      : parsedWidth
  }

  return maxWidth
}

/**
 * 图片懒加载
 * @param {*} param0
 * @returns
 */
export default function LazyImage({
  priority,
  id,
  src,
  alt,
  fallbackSrc,
  placeholderSrc,
  className,
  width,
  height,
  title,
  onLoad,
  onClick,
  style,
  loading
}) {
  const maxWidth = siteConfig('IMAGE_COMPRESS_WIDTH')
  const targetImageWidth = getTargetImageWidth(width, maxWidth)
  const defaultPlaceholderSrc = siteConfig('IMG_LAZY_LOAD_PLACEHOLDER')
  const imageRef = useRef(null)
  const adjustedSrc = src
    ? adjustImgSize(src, targetImageWidth) || defaultPlaceholderSrc
    : null
  // 仅当显式传入低清 placeholderSrc 且非 priority 时先渲染占位图；否则直接输出真实 URL 以恢复浏览器原生预加载/懒加载
  const shouldDeferWithPlaceholder = Boolean(!priority && placeholderSrc)
  const [currentSrc, setCurrentSrc] = useState(
    shouldDeferWithPlaceholder
      ? placeholderSrc
      : adjustedSrc || defaultPlaceholderSrc
  )
  const [imageLoaded, setImageLoaded] = useState(Boolean(priority && src))
  const [fallbackActiveSrc, setFallbackActiveSrc] = useState(null)
  const loadedNotifiedRef = useRef(false)
  const erroredUrlsRef = useRef(new Set())

  const notifyImageLoaded = useCallback(() => {
    setImageLoaded(true)
    if (imageRef.current) {
      imageRef.current.classList.remove('lazy-image-placeholder')
    }
    if (!loadedNotifiedRef.current && typeof onLoad === 'function') {
      loadedNotifiedRef.current = true
      onLoad()
    }
  }, [onLoad])

  /**
   * <img> 原生加载完成回调
   */
  const handleImgElementLoad = () => {
    if (!shouldDeferWithPlaceholder || currentSrc === adjustedSrc) {
      notifyImageLoaded()
    }
  }

  const handleImageError = useCallback(() => {
    const current = fallbackActiveSrc || currentSrc
    if (current) {
      erroredUrlsRef.current.add(current)
    }
    const candidates = [fallbackSrc, placeholderSrc, defaultPlaceholderSrc].filter(Boolean)
    const nextFallback = candidates.find(
      url => url !== current && !erroredUrlsRef.current.has(url)
    )
    if (nextFallback) {
      setFallbackActiveSrc(nextFallback)
      if (imageRef.current) {
        imageRef.current.src = nextFallback
      }
    }
    setImageLoaded(true)
    if (imageRef.current) {
      imageRef.current.classList.remove('lazy-image-placeholder')
    }
  }, [currentSrc, defaultPlaceholderSrc, fallbackActiveSrc, fallbackSrc, placeholderSrc])

  const effectiveSrc = fallbackActiveSrc || currentSrc

  useEffect(() => {
    loadedNotifiedRef.current = false
    erroredUrlsRef.current.clear()
    setFallbackActiveSrc(null)
    const adjustedImageSrc = adjustedSrc || defaultPlaceholderSrc
    const imageElement = imageRef.current

    const loadAdjustedImage = () => {
      if (
        !shouldDeferWithPlaceholder &&
        imageElement &&
        imageElement.complete &&
        imageElement.naturalWidth > 0
      ) {
        notifyImageLoaded()
        return
      }
      const img = new Image()
      if ('decoding' in img) {
        img.decoding = 'async'
      }
      img.src = adjustedImageSrc
      img.onload = () => {
        setCurrentSrc(adjustedImageSrc)
        notifyImageLoaded()
      }
      img.onerror = handleImageError
    }

    // 如果是优先级图片，直接确保完成回调并保持与 SSR 一致的 URL
    if (priority) {
      setCurrentSrc(adjustedImageSrc)
      loadAdjustedImage()
      return
    }

    // 检查浏览器是否支持IntersectionObserver
    if (!window.IntersectionObserver) {
      loadAdjustedImage()
      return
    }

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            loadAdjustedImage()
            observer.unobserve(entry.target)
          }
        })
      },
      {
        rootMargin: siteConfig('LAZY_LOAD_THRESHOLD', '200px'),
        threshold: 0.1
      }
    )

    if (imageElement) {
      observer.observe(imageElement)
    }

    return () => {
      if (imageElement) {
        observer.unobserve(imageElement)
      }
    }
  }, [
    adjustedSrc,
    priority,
    defaultPlaceholderSrc,
    shouldDeferWithPlaceholder,
    handleImageError,
    notifyImageLoaded
  ])

  // 动态添加width、height和className属性，仅在它们为有效值时添加
  const imgProps = {
    ref: imageRef,
    src: effectiveSrc,
    'data-src': src, // 存储原始图片地址
    alt: alt || 'Lazy loaded image',
    onLoad: handleImgElementLoad,
    onError: handleImageError,
    className: `${className || ''}${imageLoaded ? '' : ' lazy-image-placeholder'}`,
    style: {
      aspectRatio: width && height ? `${width} / ${height}` : undefined,
      containIntrinsicSize: width || height ? undefined : '300px 200px',
      ...style
    },
    onClick,
    // 性能优化属性
    loading: priority ? 'eager' : loading || 'lazy',
    decoding: 'async',
    // 现代图片格式支持
    ...(siteConfig('WEBP_SUPPORT') && { 'data-webp': true }),
    ...(siteConfig('AVIF_SUPPORT') && { 'data-avif': true })
  }

  if (id) imgProps.id = id
  if (title) imgProps.title = title
  if (width) imgProps.width = width
  if (height) imgProps.height = height
  if (priority) imgProps.fetchpriority = 'high'

  if (!src) {
    return null
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt={imgProps.alt} {...imgProps} />
      {/* 预加载 */}
      {priority && (
        <Head>
          <link
            rel='preload'
            as='image'
            href={adjustImgSize(src, targetImageWidth)}
            fetchpriority='high'
          />
        </Head>
      )}
    </>
  )
}

/**
 * 根据窗口尺寸决定压缩图片宽度
 * @param {*} src
 * @param {*} maxWidth
 * @returns
 */
const adjustImgSize = (src, maxWidth) => {
  if (!src) {
    return null
  }
  const parsedMaxWidth = Number(maxWidth)
  const targetWidth =
    Number.isFinite(parsedMaxWidth) && parsedMaxWidth > 0
      ? parsedMaxWidth
      : null

  // 未配置有效目标宽度时直接返回原图，确保 SSR 与 CSR URL 一致，避免首屏重复请求
  if (!targetWidth) {
    return src
  }

  // 正则表达式，用于匹配 URL 中的 width 参数
  const widthRegex = /width=\d+/
  // 正则表达式，用于匹配 URL 中的 w 参数
  const wRegex = /w=\d+/

  // 使用正则表达式替换 width/w 参数
  return src
    .replace(widthRegex, `width=${targetWidth}`)
    .replace(wRegex, `w=${targetWidth}`)
}
