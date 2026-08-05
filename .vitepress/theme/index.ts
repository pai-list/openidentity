<script setup>
import { onMounted, watch, ref } from 'vue'
import { useData, useRoute } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import './style.css'
import UnifiedHeader from './components/UnifiedHeader.vue'
import CreateOpenIdentityModal from './components/CreateOpenIdentityModal.vue'
import ConnectionStatusBadge from './components/ConnectionStatusBadge.vue'
import DemoModeBanner from './components/DemoModeBanner.vue'
import ErrorBoundary from './components/ErrorBoundary.vue'

const { frontmatter } = useData()
const route = useRoute()

const showCreateModal = ref(false)
const showDemoBanner = ref(true)

onMounted(() => {
  const dismissed = localStorage.getItem('openidentity_demo_dismissed')
  showDemoBanner.value = !dismissed
})

watch(() => route.path, () => {
  showCreateModal.value = false
})
</script>

<template>
  <ErrorBoundary>
    <div class="openidentity-layout">
      <ConnectionStatusBadge />
      
      <UnifiedHeader 
        @create-openidentity="showCreateModal = true"
      />
      
      <DemoModeBanner 
        v-if="showDemoBanner" 
        @dismiss="showDemoBanner = false" 
      />
      
      <CreateOpenIdentityModal 
        v-model:show="showCreateModal" 
      />
      
      <DefaultTheme.Content />
    </div>
  </ErrorBoundary>
</template>