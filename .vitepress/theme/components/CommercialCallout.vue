<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { frontmatter } = useData()

const isDisabled = computed(() => {
  if (import.meta.env.VITE_DISABLE_COMMERCIAL_CALLOUT === 'true') return true
  if (frontmatter.value.layout === 'home') return true
  if (frontmatter.value.commercialCallout === false) return true
  return false
})
</script>

<template>
  <aside
    v-if="!isDisabled"
    class="nn-commercial-callout"
    aria-label="商业化与 SEO 扩展工具">
    <div class="nn-commercial-callout-head">
      <span class="nn-commercial-badge">可选扩展 · 非侵入</span>
      <strong>准备用 NotionNext 做商业官网、海外收款或优化搜索收录？</strong>
    </div>
    <p class="nn-commercial-callout-desc">
      个人博客与文档站保持开源免费即可长期运营；如需排查上线后的 SEO / AI 搜索引用（GEO）短板，或直接复用现成的 Creem 海外收款与自动交付套件，可按需使用以下官方工具：
    </p>
    <div class="nn-commercial-actions">
      <a
        href="https://starter.tangly1024.com/#diagnosis?type=website"
        target="_blank"
        rel="noopener noreferrer"
        class="nn-commercial-btn nn-commercial-btn-primary">
        免费 SEO &amp; GEO 健康体检 →
      </a>
      <a
        href="https://starter.tangly1024.com/#shelf"
        target="_blank"
        rel="noopener noreferrer"
        class="nn-commercial-btn">
        Tangly OS 商业套件 ($59) ↗
      </a>
      <a
        href="https://seo.tangly1024.com/"
        target="_blank"
        rel="noopener noreferrer"
        class="nn-commercial-btn">
        SEO 实时体检台 ↗
      </a>
      <a
        href="/user-guide/operations/commercialization-and-seo"
        class="nn-commercial-link">
        阅读商业化实践指南
      </a>
    </div>
  </aside>
</template>

<style scoped>
.nn-commercial-callout {
  margin: 28px 0 18px;
  padding: 16px 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
}

.nn-commercial-callout-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--vp-c-text-1);
  font-size: 14px;
  line-height: 1.5;
}

.nn-commercial-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 12px;
  font-weight: 600;
}

.nn-commercial-callout-desc {
  margin: 8px 0 0;
  color: var(--vp-c-text-2);
  font-size: 13px;
  line-height: 1.65;
}

.nn-commercial-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
}

.nn-commercial-btn {
  display: inline-flex;
  align-items: center;
  padding: 6px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.nn-commercial-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.nn-commercial-btn-primary {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
}

.nn-commercial-btn-primary:hover {
  opacity: 0.92;
  color: var(--vp-c-white);
}

.nn-commercial-link {
  color: var(--vp-c-brand-1);
  font-size: 13px;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
