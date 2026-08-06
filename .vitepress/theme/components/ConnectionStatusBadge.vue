<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'

const status = ref<'connected' | 'offline' | 'demo'>('connected')
const lastCheck = ref<Date | null>(null)

const statusConfig = {
  connected: { label: 'API Connected', color: 'var(--vp-c-brand-1)', icon: '🟢' },
  offline: { label: 'Offline', color: 'var(--vp-c-red-1)', icon: '🔴' },
  demo: { label: 'Demo Mode', color: 'var(--vp-c-brand-2)', icon: '🟡' }
}

async function checkConnection() {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 3000)
    
    const response = await fetch('https://api.axiomid.app/health', {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' }
    })
    
    clearTimeout(timeout)
    
    if (response.ok) {
      status.value = 'connected'
    } else {
      status.value = 'offline'
    }
  } catch {
    status.value = 'offline'
  }
  
  lastCheck.value = new Date()
}

function toggleDemoMode() {
  status.value = status.value === 'demo' ? 'connected' : 'demo'
  localStorage.setItem('openidentity_demo_mode', status.value === 'demo' ? 'true' : 'false')
}

onMounted(() => {
  checkConnection()
  
  // Check for demo mode preference
  const demoMode = localStorage.getItem('openidentity_demo_mode')
  if (demoMode === 'true') {
    status.value = 'demo'
  }
  
  // Listen for demo toggles from command palette / banner
  const onDemoToggle = () => {
    status.value = status.value === 'demo' ? 'connected' : 'demo'
  }
  window.addEventListener('openidentity:toggle-demo', onDemoToggle)
  
  // Periodic health checks
  const interval = setInterval(checkConnection, 60000)
  
  onUnmounted(() => {
    clearInterval(interval)
    window.removeEventListener('openidentity:toggle-demo', onDemoToggle)
  })
})

const currentConfig = computed(() => statusConfig[status.value])

const formatTime = (date: Date | null) => {
  if (!date) return 'Never'
  return date.toLocaleTimeString()
}
</script>

<template>
  <div class="connection-status-badge" :class="status">
    <div class="badge-content">
      <span class="status-indicator" :style="{ backgroundColor: currentConfig.color }" />
      <span class="status-label">{{ currentConfig.label }}</span>
      <span class="status-icon" aria-hidden="true">{{ currentConfig.icon }}</span>
    </div>
    
    <div class="badge-tooltip">
      <div class="tooltip-header">
        <span class="tooltip-icon">{{ currentConfig.icon }}</span>
        <span class="tooltip-title">Connection Status</span>
      </div>
      <div class="tooltip-details">
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span class="detail-value" :style="{ color: currentConfig.color }">{{ currentConfig.label }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Last Check:</span>
          <span class="detail-value">{{ formatTime(lastCheck) }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">API Endpoint:</span>
          <span class="detail-value">api.axiomid.app</span>
        </div>
      </div>
      <div class="tooltip-actions">
        <button class="tooltip-btn" @click="checkConnection">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 4v6h-6" />
            <path d="M1 20v-6h6" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
          Refresh
        </button>
        <button class="tooltip-btn" @click="toggleDemoMode">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8M12 17v4" />
          </svg>
          {{ status === 'demo' ? 'Exit Demo' : 'Demo Mode' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.connection-status-badge {
  position: relative;
  display: inline-flex;
}

.badge-content {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-family: var(--font-mono);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: default;
  transition: all 0.2s;
}

.badge-content:hover {
  background: rgba(255, 255, 255, 0.08);
}

.status-indicator {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 8px currentColor;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.status-label {
  color: var(--vp-c-text-2);
  white-space: nowrap;
}

.status-icon {
  font-size: 10px;
}

/* Tooltip */
.badge-tooltip {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  width: 280px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(20px);
  opacity: 0;
  visibility: hidden;
  transform: translateX(-50%) translateY(8px);
  transition: all 0.2s ease;
  z-index: 100;
}

.connection-status-badge:hover .badge-tooltip {
  opacity: 1;
  visibility: visible;
  transform: translateX(-50%) translateY(0);
}

.tooltip-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--vp-c-divider);
  margin-bottom: 8px;
}

.tooltip-icon {
  font-size: 16px;
}

.tooltip-title {
  font-size: 13px;
  font-weight: 600;
  font-family: var(--font-mono);
  color: var(--vp-c-text-1);
}

.tooltip-details {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
}

.detail-label {
  color: var(--vp-c-text-3);
  font-family: var(--font-mono);
}

.detail-value {
  color: var(--vp-c-text-1);
  font-family: var(--font-mono);
  font-weight: 500;
}

.tooltip-actions {
  display: flex;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--vp-c-divider);
  margin-top: 8px;
}

.tooltip-btn {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 11px;
  font-family: var(--font-mono);
  font-weight: 500;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
  cursor: pointer;
  transition: all 0.2s;
}

.tooltip-btn:hover {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

/* Agent accessible attributes */
.connection-status-badge[data-agent-accessible="true"] {
  /* Machine-readable marker */
}

.connection-status-badge::before {
  content: attr(data-status);
  position: absolute;
  left: -9999px;
  /* Hidden but accessible to agents */
}
</style>