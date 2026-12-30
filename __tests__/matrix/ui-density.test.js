/**
 * @jest-environment node
 */

import fs from 'node:fs'
import path from 'node:path'
import { PRESET_IDEAS } from '@/lib/launchpad/mvpArchitect'

const ROOT_DIR = process.cwd()

function readProjectFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8')
}

function stripLeadingEmoji(str) {
  return String(str || '')
    .replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D\s]+/gu, '')
    .trim()
}

describe('Tangly SEO & Starter UI Density Guardrails', () => {
  test('1. Playbook 12 lessons keep full SEO fields and concise card shortTitle/oneLiner', () => {
    const data = JSON.parse(readProjectFile('data/seo-playbook-12.json'))
    expect(Array.isArray(data.lessons)).toBe(true)
    expect(data.lessons).toHaveLength(12)

    for (const lesson of data.lessons) {
      expect(typeof lesson.title).toBe('string')
      expect(lesson.title.trim().length).toBeGreaterThanOrEqual(12)
      expect(typeof lesson.summary).toBe('string')
      expect(lesson.summary.trim().length).toBeGreaterThanOrEqual(30)

      expect(typeof lesson.shortTitle).toBe('string')
      expect(lesson.shortTitle.trim().length).toBeGreaterThanOrEqual(6)
      expect(lesson.shortTitle.trim().length).toBeLessThanOrEqual(16)

      expect(typeof lesson.oneLiner).toBe('string')
      expect(lesson.oneLiner.trim().length).toBeGreaterThanOrEqual(12)
      expect(lesson.oneLiner.trim().length).toBeLessThanOrEqual(28)
    }
  })

  test('2. Launchpad preset pill labels stay concise for single-line rendering', () => {
    expect(PRESET_IDEAS).toHaveLength(3)
    for (const preset of PRESET_IDEAS) {
      const visibleText = stripLeadingEmoji(preset.label)
      expect(visibleText.length).toBeGreaterThanOrEqual(3)
      expect(visibleText.length).toBeLessThanOrEqual(12)
    }
  })

  test('3. SeoGeoLabHome uses module tabs and concise cards without line-clamp walls', () => {
    const src = readProjectFile('components/SeoGeoLab/SeoGeoLabHome.js')
    expect(src).toContain('Tangly SEO')
    expect(src).toContain('module-tab-')
    expect(src).toContain('seo-playbook-card')
    expect(src).toContain('seo-audit-submit')
    expect(src).not.toContain('line-clamp-3')
    expect(src).not.toContain('进入阅读 &amp; 边学边测')
    expect(src).not.toContain('进入阅读 & 边学边测')
  })

  test('4. LaunchpadHome hides internal cache jargon, uses structured renderer & expandable card details', () => {
    const src = readProjectFile('components/Launchpad/LaunchpadHome.js')
    expect(src).toContain('Tangly Launchpad')
    expect(src).not.toContain('L0 缓存免单')
    expect(src).not.toContain('L0 缓存秒出')
    expect(src).toContain('BlueprintRenderer')
    expect(src).not.toMatch(/<pre[^>]*>[\s\S]{0,120}\{outputMd\}/)

    const budgetMatch = src.match(/useState\('([^']+)'\)\s*\n\s*const \[presetId/)
    expect(budgetMatch).toBeTruthy()
    expect(budgetMatch[1].length).toBeLessThanOrEqual(18)

    const shelfMatches = src.match(/data-testid='starter-shelf-card'/g) || []
    expect(shelfMatches).toHaveLength(3)
    const detailsMatches = src.match(/<details\b/g) || []
    expect(detailsMatches.length).toBeGreaterThanOrEqual(3)
  })

  test('5. MicroAuditWidget avoids bare bg-white on dark playbook pages', () => {
    const src = readProjectFile('components/SeoGeoLab/MicroAuditWidget.js')
    expect(src).toContain("data-testid='micro-audit-widget'")
    expect(src).not.toMatch(/\bbg-white(?=['"\s])/)
  })
})
