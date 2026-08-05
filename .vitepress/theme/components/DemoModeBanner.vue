<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  dismissible: { type: Boolean, default: true }
})

const emits = defineEmits(['dismiss'])

const show = ref(true)
const demoData = ref({
  users: 1247,
  agents: 892,
  trustScore: 94,
  xp: 28450
})

function dismiss() {
  show.value = false
  emits('dismiss')
  localStorage.setItem('openidentity_demo_dismissed', 'true')
}

function toggleDemoMode() {
  // This would toggle the connection status to demo
  window.dispatchEvent(new CustomEvent('openidentity:toggle-demo'))
}

onMounted(() => {
  const dismissed = localStorage.getItem('openidentity_demo_dismissed')
  if (dismissed === 'true') {
    show.value = false
  }
  
  // Animate demo data
  const interval = setInterval(() => {
    demoData.value = {
      users: demoData.value.users + Math.floor(Math.random() * 3),
      agents: demoData.value.agents + Math.floor(Math.random() * 2),
      trustScore: Math.min(99, demoData.value.trustScore + (Math.random() > 0.5 ? 1 : 0)),
      xp: demoData.value.xp + Math.floor(Math.random() * 50)
    }
  }, 3000)
  
  onUnmounted(() => clearInterval(interval))
})
</script>

<template>
  <Transition name="demo-banner">
    <div v-if="show" class="demo-banner" role="status" aria-live="polite">
      <div class="banner-content">
        <div class="demo-badge">
          <span class="demo-icon" aria-hidden="true">🧪</span>
          <span class="demo-label">Demo Mode</span>
        </div>
        
        <div class="demo-description">
          Explore OpenIdentity with live mock data. No wallet connection required.
        </div>
        
        <div class="demo-stats" aria-label="Live demo statistics">
          <div class="stat-item">
            <span class="stat-value" :data-value="demoData.users">{{ demoData.users }}</span>
            <span class="stat-label">Identities</span>
          </div>
          <div class="stat-divider" aria-hidden="true">|</div>
          <div class="stat-item">
            <span class="stat-value" :data-value="demoData.agents">{{ demoData.agents }}</span>
            <span class="stat-label">Agents</span>
          </div>
          <div class="stat-divider" aria-hidden="true">|</div>
          <div class="stat-item">
            <span class="stat-value" :data-value="demoData.trustScore">{{ demoData.trustScore }}</span>
            <span class="stat-label">Avg Trust</span>
          </div>
          <div class="stat-divider" aria-hidden="true">|</div>
          <div class="stat-item">
            <span class="stat-value" :data-value="demoData.xp">{{ demoData.xp.toLocaleString() }}</span>
            <span class="stat-label">Total XP</span>
          </div>
        </div>
        
        <div class="demo-actions">
          <button 
            class="demo-btn demo-btn-primary"
            @click="toggleDemoMode"
            aria-label="Try OpenIdentity for real"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            Try for Real
          </button>
          
          <button 
            v-if="props.dismissible"
            class="demo-btn demo-btn-secondary"
            @click="dismiss"
            aria-label="Dismiss demo banner"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            Dismiss
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.demo-banner {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 900;
  max-width: 420px;
  background: linear-gradient(135deg, rgba(14, 165, 233, 0.15), rgba(99, 102, 241, 0.15));
  border: 1px solid rgba(14, 165, 233, 0.3);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 
    0 16px 48px rgba(14, 165, 233, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(20px);
  animation: slideInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(40px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.demo-banner-enter-active,
.demo-banner-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.demo-banner-enter-from,
.demo-banner-leave-to {
  opacity: 0;
  transform: translateY(20px) scale(0.95);
}

.banner-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.demo-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: rgba(14, 165, 233, 0.2);
  border: 1px solid rgba(14, 165, 233, 0.4);
  border-radius: 20px;
  font-size: 12px;
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  align-self: flex-start;
}

.demo-icon {
  font-size: 14px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.demo-description {
  font-size: 13px;
  color: var(--vp-c-text-2);
  line-height: 1.5;
  margin: 4px 0 8px;
}

.demo-stats {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--vp-c-text-1);
  line-height: 1;
  transition: all 0.3s ease;
}

.stat-value::after {
  content: attr(data-value);
}

.stat-label {
  font-size: 9px;
  font-family: var(--font-mono);
  color: var(--vp-c-text-3);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.stat-divider {
  color: var(--vp-c-divider);
  font-size: 14px;
}

.demo-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.demo-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 10px;
  font-size: 12px;
  font-family: var(--font-mono);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
  flex: 1;
  min-width: 120px;
}

.demo-btn-primary {
  background: linear-gradient(135deg, var(--vp-c-brand-1), var(--vp-c-brand-2));
  color: white;
  box-shadow: 0 4px 16px rgba(14, 165, 233, 0.4);
}

.demo-btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(14, 165, 233, 0.5);
}

.demo-btn-secondary {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
}

.demo-btn-secondary:hover {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

/* Mobile adjustments */
@media (max-width: 640px) {
  .demo-banner {
    bottom: 16px;
    left: 16px;
    right: 16px;
    max-width: none;
  }
  
  .demo-stats {
    gap: 12px;
  }
  
  .stat-value {
    font-size: 18px;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .demo-banner {
    animation: none;
  }
  
  .demo-icon {
    animation: none;
  }
}
</style>