<script setup lang="ts">
import { ref, onMounted, onErrorCaptured } from 'vue'

const emits = defineEmits(['error', 'retry', 'reset'])

const hasError = ref(false)
const error = ref<Error | null>(null)
const errorInfo = ref<string>('')
const pageUrl = ref('')
const errorTime = ref('')

onMounted(() => {
  pageUrl.value = window.location.href
  errorTime.value = new Date().toISOString()
})

function reset() {
  hasError.value = false
  error.value = null
  errorInfo.value = ''
  emits('reset')
}

function retry() {
  hasError.value = false
  error.value = null
  errorInfo.value = ''
  emits('retry')
}

function copyError() {
  const errorText = `Error: ${error.value?.message}\n\nStack:\n${error.value?.stack}\n\nInfo: ${errorInfo.value}`
  navigator.clipboard.writeText(errorText).then(() => {
    // Could show a toast notification here
  })
}

function reportError() {
  // Open GitHub issue with error details
  const issueBody = encodeURIComponent(
    `## Error Report\n\n**Error:** ${error.value?.message}\n\n**Stack Trace:**\n\`\`\`\n${error.value?.stack}\n\`\`\`\n\n**Component Stack:**\n\`\`\`\n${errorInfo.value}\n\`\`\`\n\n**URL:** ${window.location.href}\n**User Agent:** ${navigator.userAgent}\n**Timestamp:** ${new Date().toISOString()}`
  )
  
  window.open(
    `https://github.com/pai-list/openidentity.md/issues/new?title=Error%20Report&body=${issueBody}`,
    '_blank'
  )
}

onMounted(() => {
  // Listen for unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    if (!hasError.value) {
      hasError.value = true
      error.value = event.reason instanceof Error ? event.reason : new Error(String(event.reason))
      errorInfo.value = 'Unhandled Promise Rejection'
      emits('error', error.value, errorInfo.value)
    }
  })
})

onErrorCaptured((err, instance, info) => {
  hasError.value = true
  error.value = err instanceof Error ? err : new Error(String(err))
  errorInfo.value = info
  emits('error', err, info)
  return false // Prevent propagation to parent
})
</script>

<template>
  <div class="error-boundary" v-if="!hasError">
    <slot />
  </div>

  <div v-else class="error-fallback" role="alert" aria-live="assertive">
    <div class="error-container">
      <!-- Error illustration -->
      <div class="error-illustration" aria-hidden="true">
        <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="60" r="50" stroke="url(#errorGradient)" stroke-width="4" stroke-dasharray="8 4" />
          <defs>
            <linearGradient id="errorGradient" x1="0" y1="0" x2="120" y2="120">
              <stop offset="0%" stop-color="#ef4444" />
              <stop offset="100%" stop-color="#f97316" />
            </linearGradient>
          </defs>
          <path d="M45 45 L75 75 M75 45 L45 75" stroke="url(#errorGradient)" stroke-width="3" stroke-linecap="round" />
        </svg>
      </div>

      <!-- Error content -->
      <div class="error-content">
        <h1 class="error-title">Something went wrong</h1>
        <p class="error-message">We encountered an unexpected error. Don't worry, your data is safe.</p>

        <!-- Error details (collapsible) -->
        <details class="error-details" v-if="error">
          <summary class="details-summary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 9l6 6 6-6" />
            </svg>
            Technical Details
          </summary>
          <div class="details-content">
            <div class="detail-row">
              <span class="detail-label">Error:</span>
              <code class="detail-value">{{ error.message }}</code>
            </div>
            <div class="detail-row" v-if="error.stack">
              <span class="detail-label">Stack:</span>
              <pre class="stack-trace">{{ error.stack }}</pre>
            </div>
            <div class="detail-row" v-if="errorInfo">
              <span class="detail-label">Component:</span>
              <code class="detail-value">{{ errorInfo }}</code>
            </div>
            <div class="detail-row">
              <span class="detail-label">URL:</span>
              <code class="detail-value">{{ pageUrl }}</code>
            </div>
            <div class="detail-row">
              <span class="detail-label">Time:</span>
              <code class="detail-value">{{ errorTime }}</code>
            </div>
          </div>
        </details>

        <!-- Action buttons -->
        <div class="error-actions">
          <button class="error-btn error-btn-primary" @click="retry">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 4v6h-6" />
              <path d="M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            Try Again
          </button>
          
          <button class="error-btn error-btn-secondary" @click="reset">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 12a9 9 0 0 1-9 9c2.52 0 4.93-1 6.74-2.74L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-9 9c2.52 0 4.93-1 6.74-2.74L21 8" />
            </svg>
            Reset Page
          </button>
          
          <button class="error-btn error-btn-tertiary" @click="copyError">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            Copy Error
          </button>
          
          <button class="error-btn error-btn-tertiary" @click="reportError">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
            Report Issue
          </button>
        </div>

        <!-- Helpful links -->
        <div class="error-links">
          <a href="/guide/troubleshooting" class="error-link" target="_blank" rel="noopener">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
              <path d="M8 8h8v8" />
            </svg>
            Troubleshooting Guide
          </a>
          
          <a href="https://discord.gg/pai" class="error-link" target="_blank" rel="noopener">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
            Discord Support
          </a>
          
          <a href="https://github.com/pai-universe/openidentity/issues/new" class="error-link" target="_blank" rel="noopener">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M15 13h-8M3 17h18M3 7h18" />
            </svg>
            GitHub Issues
          </a>
        </div>

        <!-- Spec link for reference -->
        <div class="spec-reference">
          <a href="/guide/architecture" class="spec-link" target="_blank" rel="noopener">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            View Architecture Spec →
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.error-boundary {
  /* Wrapper when no error */
}

.error-fallback {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}

.error-container {
  width: 100%;
  max-width: 560px;
  text-align: center;
}

.error-illustration {
  width: 100px;
  height: 100px;
  margin: 0 auto 24px;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.error-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.error-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  margin: 0 0 8px;
}

.error-message {
  font-size: 1rem;
  color: var(--vp-c-text-2);
  margin: 0;
  line-height: 1.6;
}

.error-details {
  text-align: left;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow: hidden;
}

.details-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 16px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  font-family: var(--font-mono);
  color: var(--vp-c-text-2);
  list-style: none;
  transition: color 0.2s;
}

.details-summary:hover {
  color: var(--vp-c-brand-1);
}

.details-summary::-webkit-details-marker {
  display: none;
}

.details-content {
  padding: 0 16px 16px;
  border-top: 1px solid var(--vp-c-divider);
}

.detail-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 0;
  border-bottom: 1px solid var(--vp-c-divider);
}

.detail-row:last-child {
  border-bottom: none;
}

.detail-label {
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--vp-c-text-3);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.detail-value {
  font-size: 12px;
  font-family: var(--font-mono);
  color: var(--vp-c-text-1);
  background: rgba(255, 255, 255, 0.03);
  padding: 8px 12px;
  border-radius: 6px;
  word-break: break-all;
}

.stack-trace {
  font-size: 10px !important;
  line-height: 1.5;
  max-height: 200px;
  overflow-y: auto;
  white-space: pre-wrap;
  font-family: var(--font-mono);
}

.error-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}

.error-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 13px;
  font-family: var(--font-mono);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
  min-width: 120px;
}

.error-btn-primary {
  background: linear-gradient(135deg, var(--vp-c-brand-1), var(--vp-c-brand-2));
  color: white;
  box-shadow: 0 4px 16px rgba(14, 165, 233, 0.4);
}

.error-btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(14, 165, 233, 0.5);
}

.error-btn-secondary {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-1);
}

.error-btn-secondary:hover {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.error-btn-tertiary {
  background: transparent;
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
  padding: 10px 16px;
}

.error-btn-tertiary:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.error-links {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 8px;
}

.error-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 12px;
  font-family: var(--font-mono);
  font-weight: 500;
  color: var(--vp-c-text-2);
  text-decoration: none;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--vp-c-divider);
  transition: all 0.2s;
}

.error-link:hover {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.spec-reference {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--vp-c-divider);
}

.spec-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 12px;
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-decoration: none;
  background: var(--vp-c-brand-soft);
  border: 1px solid var(--vp-c-brand-1);
  transition: all 0.2s;
}

.spec-link:hover {
  background: var(--vp-c-brand-1);
  color: white;
}

/* Mobile */
@media (max-width: 640px) {
  .error-fallback {
    padding: 24px 16px;
  }
  
  .error-title {
    font-size: 1.25rem;
  }
  
  .error-actions {
    flex-direction: column;
  }
  
  .error-btn {
    width: 100%;
    min-width: auto;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .error-illustration {
    animation: none;
  }
}
</style>