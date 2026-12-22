import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeCoverFitMode, resolveCoverPresentation } from '../../../themes/editorial/lib/coverFit.js'

test('normalizeCoverFitMode: 合法值透传，非法值回退 auto', () => {
  assert.equal(normalizeCoverFitMode('auto'), 'auto')
  assert.equal(normalizeCoverFitMode('CONTAIN'), 'contain')
  assert.equal(normalizeCoverFitMode(' cover '), 'cover')
  assert.equal(normalizeCoverFitMode('unknown'), 'auto')
  assert.equal(normalizeCoverFitMode(''), 'auto')
  assert.equal(normalizeCoverFitMode(null), 'auto')
})

test('hero: 16:9 常见横图按自然比例铺开零裁切', () => {
  const res = resolveCoverPresentation({
    mode: 'hero',
    naturalWidth: 1344,
    naturalHeight: 756
  })
  assert.equal(res.fit, 'natural')
  assert.equal(res.needsBackdrop, false)
  assert.ok(Math.abs(res.aspectRatio - 16 / 9) < 0.01)
})

test('hero: 21:9 超宽横图按自然比例展示', () => {
  const res = resolveCoverPresentation({
    mode: 'hero',
    naturalWidth: 2100,
    naturalHeight: 900
  })
  assert.equal(res.fit, 'natural')
  assert.equal(res.needsBackdrop, false)
})

test('hero: 4:3 偏方图切 contain + 柔焦底衬装裱', () => {
  const res = resolveCoverPresentation({
    mode: 'hero',
    naturalWidth: 1200,
    naturalHeight: 900
  })
  assert.equal(res.fit, 'contain')
  assert.equal(res.needsBackdrop, true)
})

test('hero: 1:1 方图切 contain + 柔焦底衬装裱', () => {
  const res = resolveCoverPresentation({
    mode: 'hero',
    naturalWidth: 1080,
    naturalHeight: 1080
  })
  assert.equal(res.fit, 'contain')
  assert.equal(res.needsBackdrop, true)
})

test('hero: 3:4 竖图切 contain + 柔焦底衬装裱', () => {
  const res = resolveCoverPresentation({
    mode: 'hero',
    naturalWidth: 900,
    naturalHeight: 1200
  })
  assert.equal(res.fit, 'contain')
  assert.equal(res.needsBackdrop, true)
})

test('hero: 未知尺寸首帧默认 natural 不锁死裁切比例', () => {
  const res = resolveCoverPresentation({
    mode: 'hero',
    naturalWidth: 0,
    naturalHeight: 0
  })
  assert.equal(res.fit, 'natural')
  assert.equal(res.needsBackdrop, false)
  assert.equal(res.aspectRatio, null)
})

test('hero: fitMode=cover 显式还原传统裁切', () => {
  const res = resolveCoverPresentation({
    mode: 'hero',
    naturalWidth: 1344,
    naturalHeight: 756,
    fitMode: 'cover'
  })
  assert.equal(res.fit, 'cover')
  assert.equal(res.needsBackdrop, false)
})

test('hero: fitMode=contain 强制居中装裱', () => {
  const res = resolveCoverPresentation({
    mode: 'hero',
    naturalWidth: 1344,
    naturalHeight: 756,
    fitMode: 'contain'
  })
  assert.equal(res.fit, 'contain')
  assert.equal(res.needsBackdrop, true)
})

test('card: 16:9 进 16:9 框保持 cover 满幅', () => {
  const res = resolveCoverPresentation({
    mode: 'card',
    naturalWidth: 1600,
    naturalHeight: 900,
    targetRatio: 16 / 9
  })
  assert.equal(res.fit, 'cover')
  assert.equal(res.needsBackdrop, false)
})

test('card: 16:10 进 16:9 框差异在容差内保持 cover', () => {
  const res = resolveCoverPresentation({
    mode: 'card',
    naturalWidth: 1600,
    naturalHeight: 1000,
    targetRatio: 16 / 9
  })
  assert.equal(res.fit, 'cover')
  assert.equal(res.needsBackdrop, false)
})

test('card: 4:3 进 16:9 框差异超容差切 contain + 柔焦底衬', () => {
  const res = resolveCoverPresentation({
    mode: 'card',
    naturalWidth: 1200,
    naturalHeight: 900,
    targetRatio: 16 / 9
  })
  assert.equal(res.fit, 'contain')
  assert.equal(res.needsBackdrop, true)
})

test('card: 1:1 方图进 16:9 框切 contain + 柔焦底衬', () => {
  const res = resolveCoverPresentation({
    mode: 'card',
    naturalWidth: 1000,
    naturalHeight: 1000,
    targetRatio: 16 / 9
  })
  assert.equal(res.fit, 'contain')
  assert.equal(res.needsBackdrop, true)
})

test('card: 3:4 竖图进 16:9 框切 contain + 柔焦底衬', () => {
  const res = resolveCoverPresentation({
    mode: 'card',
    naturalWidth: 900,
    naturalHeight: 1200,
    targetRatio: 16 / 9
  })
  assert.equal(res.fit, 'contain')
  assert.equal(res.needsBackdrop, true)
})

test('card: 超宽 3:1 横幅进 16:9 框切 contain + 柔焦底衬', () => {
  const res = resolveCoverPresentation({
    mode: 'card',
    naturalWidth: 2400,
    naturalHeight: 800,
    targetRatio: 16 / 9
  })
  assert.equal(res.fit, 'contain')
  assert.equal(res.needsBackdrop, true)
})

test('card: 非法 fitMode 自动回退 auto 且无尺寸时先 cover 占位', () => {
  const res = resolveCoverPresentation({
    mode: 'card',
    naturalWidth: 0,
    naturalHeight: 0,
    fitMode: 'invalid'
  })
  assert.equal(res.fit, 'cover')
  assert.equal(res.needsBackdrop, false)
})
