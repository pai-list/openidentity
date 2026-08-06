<script setup lang="ts">
defineProps({
  size: { type: String, default: 'md' },
  showWordmark: { type: Boolean, default: true },
  variant: { type: String, default: 'default' },
  animate: { type: Boolean, default: true }
})
</script>

<template>
  <div class="oi-logo" :class="[size, variant]">
    <div class="oi-box">
      <svg class="oi-mark" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="oi-grad" x1="0" y1="0" x2="100" y2="100">
            <stop offset="0%" stop-color="#0ea5e9" />
            <stop offset="50%" stop-color="#06b6d4" />
            <stop offset="100%" stop-color="#3b82f6" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="42" stroke="url(#oi-grad)" stroke-width="2" stroke-dasharray="8 18 28 8" :class="{ spinning: animate }" />
        <circle cx="50" cy="50" r="30" fill="url(#oi-grad)" opacity="0.08" />
        <g stroke="url(#oi-grad)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path d="M30 28 L50 28 L50 72 L30 72 Z" />
          <path d="M50 28 L70 28 L70 72 L50 72 Z" />
          <path d="M50 28 L50 72" stroke-width="2" />
        </g>
        <g stroke="url(#oi-grad)" stroke-width="1.5" stroke-linecap="round" opacity="0.8">
          <path d="M36 38 L44 38" />
          <path d="M36 46 L44 46" />
          <path d="M36 54 L44 54" />
          <path d="M56 38 L64 38" />
          <path d="M56 46 L64 46" />
          <path d="M56 54 L64 54" />
        </g>
        <circle cx="50" cy="50" r="6" stroke="url(#oi-grad)" stroke-width="2" fill="none" />
        <circle cx="50" cy="50" r="3" fill="url(#oi-grad)" />
      </svg>
    </div>
    <span v-if="showWordmark" class="oi-wordmark">OPEN<span class="oi-accent">IDENTITY</span></span>
  </div>
</template>

<style scoped>
.oi-logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.oi-box {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.03);
  transition: border-color 0.3s;
}

.oi-logo:hover .oi-box {
  border-color: rgba(56, 189, 248, 0.3);
}

.oi-logo.lg .oi-box {
  width: 48px;
  height: 48px;
  border-radius: 14px;
}

.oi-logo.md .oi-box {
  width: 36px;
  height: 36px;
  border-radius: 12px;
}

.oi-logo.sm .oi-box {
  width: 28px;
  height: 28px;
  border-radius: 8px;
}

.oi-logo.xl .oi-box {
  width: 64px;
  height: 64px;
  border-radius: 16px;
}

.oi-mark {
  width: 55%;
  height: 55%;
  filter: drop-shadow(0 0 8px rgba(14, 165, 233, 0.4));
}

.spinning {
  transform-origin: 50% 50%;
  animation: spinSlow 28s linear infinite;
}

@keyframes spinSlow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.oi-wordmark {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.03em;
  color: #fff;
  white-space: nowrap;
}

.oi-logo.lg .oi-wordmark { font-size: 17px; }
.oi-logo.xl .oi-wordmark { font-size: 22px; }
.oi-logo.sm .oi-wordmark { font-size: 11px; }

.oi-accent {
  color: #38bdf8;
}

@media (prefers-reduced-motion: reduce) {
  .spinning {
    animation: none;
  }
}
</style>
