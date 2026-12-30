<script setup lang="ts">
import DefaultTheme from 'vitepress/theme'
import CommercialCallout from './components/CommercialCallout.vue'
import DocsAssistant from './components/DocsAssistant.vue'
import GiscusComment from './components/GiscusComment.vue'
import HomeMotion from './components/HomeMotion.vue'

const { Layout } = DefaultTheme
</script>

<template>
  <Layout>
    <template #layout-bottom>
      <ClientOnly>
        <HomeMotion />
        <DocsAssistant />
      </ClientOnly>
    </template>
    <template #doc-footer-before>
      <CommercialCallout />
      <GiscusComment />
    </template>
  </Layout>
</template>
