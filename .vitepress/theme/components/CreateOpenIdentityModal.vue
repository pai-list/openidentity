<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  show: Boolean
})

defineEmits(['update:show'])

const emit = defineEmits(['update:show'])

const step = ref(1)
const formData = ref({
  projectName: '',
  description: '',
  platform: 'vercel',
  database: 'supabase',
  piNetwork: 'testnet',
  githubRepo: '',
  email: ''
})
const isSubmitting = ref(false)
const submitStatus = ref<'idle' | 'success' | 'error'>('idle')
const errorMessage = ref('')

const steps = [
  { number: 1, title: 'Project Details', description: 'Name your project and describe what you\'re building' },
  { number: 2, title: 'Platform & Database', description: 'Choose your deployment target and data layer' },
  { number: 3, title: 'Pi Network & GitHub', description: 'Configure Pi Network environment and repository' },
  { number: 4, title: 'Review & Deploy', description: 'Review configuration and launch your OpenIdentity project' }
]

const platforms = [
  { value: 'vercel', label: 'Vercel', description: 'Next.js optimized, edge functions, free tier' },
  { value: 'cloudflare', label: 'Cloudflare Workers', description: 'Global edge, D1 SQL, KV storage, free tier' },
  { value: 'netlify', label: 'Netlify', description: 'Static + functions, forms, identity, free tier' },
  { value: 'railway', label: 'Railway', description: 'Container deploy, PostgreSQL, Redis, $5 credit' }
]

const databases = [
  { value: 'supabase', label: 'Supabase (PostgreSQL)', description: 'Auth, realtime, edge functions, free tier' },
  { value: 'mongodb', label: 'MongoDB Atlas', description: 'Flexible document model, free M0 cluster' },
  { value: 'planetscale', label: 'PlanetScale (MySQL)', description: 'Serverless MySQL, branching, free tier' },
  { value: 'd1', label: 'Cloudflare D1', description: 'SQLite at edge, free tier, perfect for Workers' },
  { value: 'neon', label: 'Neon (PostgreSQL)', description: 'Serverless Postgres, branching, free tier' }
]

const piNetworks = [
  { value: 'testnet', label: 'Testnet', description: 'Development environment — 100% revenue to you' },
  { value: 'mainnet', label: 'Mainnet', description: 'Production — 70% you / 30% Pi Network' }
]

function nextStep() {
  if (step.value < 4) {
    step.value++
  }
}

function prevStep() {
  if (step.value > 1) {
    step.value--
  }
}

function handleSubmit() {
  isSubmitting.value = true
  submitStatus.value = 'idle'
  errorMessage.value = ''
  
  // Simulate API call
  setTimeout(() => {
    isSubmitting.value = false
    submitStatus.value = 'success'
    
    // In real implementation, this would:
    // 1. Create GitHub repo from template
    // 2. Configure Vercel/Cloudflare project
    // 3. Set up Supabase/MongoDB project
    // 4. Configure Pi Network app
    // 5. Generate deployment configs
    // 6. Return deployment URLs
    
    setTimeout(() => {
      emit('update:show', false)
      step.value = 1
      formData.value = {
        projectName: '',
        description: '',
        platform: 'vercel',
        database: 'supabase',
        piNetwork: 'testnet',
        githubRepo: '',
        email: ''
      }
      submitStatus.value = 'idle'
    }, 3000)
  }, 2000)
}

function closeModal() {
  if (!isSubmitting.value) {
    emit('update:show', false)
    step.value = 1
    submitStatus.value = 'idle'
  }
}

const handleKeydown = (e) => {
  if (e.key === 'Escape') closeModal()
  if (e.key === 'Enter' && e.ctrlKey && step.value < 4) nextStep()
  if (e.key === 'Enter' && step.value === 4) handleSubmit()
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
  document.body.style.overflow = 'hidden'
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Transition name="modal-fade">
    <div v-if="show" class="modal-overlay" @click.self="closeModal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-container">
        <div class="modal-header">
          <h2 id="modal-title" class="modal-title">Create Your OpenIdentity Project</h2>
          <button class="modal-close" @click="closeModal" aria-label="Close modal">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div class="modal-progress">
          <div class="progress-bar">
            <div 
              class="progress-fill" 
              :style="{ width: `${(step.value / 4) * 100}%` }"
            />
          </div>
          <div class="progress-steps">
            <template v-for="s in steps" :key="s.number">
              <div 
                class="progress-step" 
                :class="{ active: step.value >= s.number, current: step.value === s.number }"
              >
                <span class="step-number">{{ s.number }}</span>
                <span class="step-label">{{ s.title }}</span>
              </div>
              <div v-if="s.number < 4" class="step-connector" :class="{ active: step.value > s.number }" />
            </template>
          </div>
        </div>

        <form @submit.prevent="handleSubmit" class="modal-form">
          <div v-show="step.value === 1" class="step-content">
            <h3>Project Details</h3>
            <p class="step-description">Tell us about your project</p>
            
            <div class="form-group">
              <label for="projectName">Project Name *</label>
              <input
                id="projectName"
                type="text"
                v-model="formData.projectName"
                placeholder="My Awesome Agent"
                required
                autocomplete="off"
              />
            </div>
            
            <div class="form-group">
              <label for="description">Description</label>
              <textarea
                id="description"
                v-model="formData.description"
                placeholder="A brief description of what your agent does..."
                rows="3"
              />
            </div>
          </div>

          <div v-show="step.value === 2" class="step-content">
            <h3>Platform & Database</h3>
            <p class="step-description">Choose where to deploy and store data</p>
            
            <div class="form-group">
              <label>Deployment Platform *</label>
              <div class="options-grid">
                <label v-for="p in platforms" :key="p.value" class="option-card" :class="{ selected: formData.platform === p.value }">
                  <input type="radio" name="platform" :value="p.value" v-model="formData.platform" />
                  <div class="option-content">
                    <span class="option-label">{{ p.label }}</span>
                    <span class="option-desc">{{ p.description }}</span>
                  </div>
                </label>
              </div>
            </div>

            <div class="form-group">
              <label>Database *</label>
              <div class="options-grid">
                <label v-for="d in databases" :key="d.value" class="option-card" :class="{ selected: formData.database === d.value }">
                  <input type="radio" name="database" :value="d.value" v-model="formData.database" />
                  <div class="option-content">
                    <span class="option-label">{{ d.label }}</span>
                    <span class="option-desc">{{ d.description }}</span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div v-show="step.value === 3" class="step-content">
            <h3>Pi Network & GitHub</h3>
            <p class="step-description">Configure blockchain and repository</p>
            
            <div class="form-group">
              <label>Pi Network Environment *</label>
              <div class="options-grid">
                <label v-for="n in piNetworks" :key="n.value" class="option-card" :class="{ selected: formData.piNetwork === n.value }">
                  <input type="radio" name="piNetwork" :value="n.value" v-model="formData.piNetwork" />
                  <div class="option-content">
                    <span class="option-label">{{ n.label }}</span>
                    <span class="option-desc">{{ n.description }}</span>
                  </div>
                </label>
              </div>
            </div>

            <div class="form-group">
              <label for="githubRepo">GitHub Repository (optional)</label>
              <input
                id="githubRepo"
                type="text"
                v-model="formData.githubRepo"
                placeholder="github.com/username/repo-name"
                autocomplete="off"
              />
              <span class="form-hint">Leave blank to create new repo from template</span>
            </div>

            <div class="form-group">
              <label for="email">Email for Notifications *</label>
              <input
                id="email"
                type="email"
                v-model="formData.email"
                placeholder="you@example.com"
                required
                autocomplete="email"
              />
            </div>
          </div>

          <div v-show="step.value === 4" class="step-content">
            <h3>Review & Deploy</h3>
            <p class="step-description">Verify your configuration</p>
            
            <div class="review-grid">
              <div class="review-card">
                <h4>Project</h4>
                <p>{{ formData.projectName || '—' }}</p>
                <p class="review-detail">{{ formData.description || 'No description' }}</p>
              </div>
              <div class="review-card">
                <h4>Platform</h4>
                <p>{{ platforms.find(p => p.value === formData.platform)?.label || '—' }}</p>
                <p class="review-detail">{{ databases.find(d => d.value === formData.database)?.label || '—' }}</p>
              </div>
              <div class="review-card">
                <h4>Pi Network</h4>
                <p>{{ piNetworks.find(n => n.value === formData.piNetwork)?.label || '—' }}</p>
                <p class="review-detail">{{ formData.githubRepo || 'New repository' }}</p>
              </div>
            </div>

            <div class="terms-checkbox">
              <label>
                <input type="checkbox" required />
                <span>I agree to the <a href="/guide/terms" target="_blank">Terms of Service</a> and <a href="/guide/privacy" target="_blank">Privacy Policy</a></span>
              </label>
            </div>
          </div>
        </form>

        <div class="modal-actions">
          <button 
            v-if="step.value > 1" 
            type="button" 
            class="btn-secondary" 
            @click="prevStep"
            :disabled="isSubmitting"
          >
            ← Back
          </button>
          
          <div class="actions-spacer" v-if="step.value > 1" />
          
          <button 
            v-if="step.value < 4" 
            type="button" 
            class="btn-primary" 
            @click="nextStep"
            :disabled="isSubmitting"
          >
            Next →
          </button>
          
          <button 
            v-if="step.value === 4" 
            type="submit" 
            class="btn-primary" 
            :disabled="isSubmitting"
            form="create-form"
          >
            <span v-if="isSubmitting">Deploying...</span>
            <span v-else>Deploy Project</span>
          </button>
        </div>

        <div v-if="submitStatus.value === 'success'" class="success-message">
          <svg class="success-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
          <h3>Project Created Successfully!</h3>
          <p>Your OpenIdentity project is being deployed. You'll receive an email with deployment URLs shortly.</p>
          <div class="success-actions">
            <a href="https://github.com/pai-universe/openidentity-template" target="_blank" class="btn-secondary">
              View Template Repo
            </a>
            <a href="https://vercel.com/dashboard" target="_blank" class="btn-primary">
              Check Vercel Dashboard
            </a>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  z-index: 1000;
  animation: fadeIn 0.2s ease-out;
}

.modal-container {
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  width: 100%;
  max-width: 640px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.4);
  animation: slideUp 0.3s ease-out;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  margin: 0;
}

.modal-close {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  color: var(--vp-c-text-2);
  transition: all 0.2s;
}

.modal-close:hover {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
}

.modal-progress {
  padding: 20px 24px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.progress-bar {
  height: 4px;
  background: var(--vp-c-divider);
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 16px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--vp-c-brand-1), var(--vp-c-brand-2));
  border-radius: 2px;
  transition: width 0.3s ease-out;
}

.progress-steps {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.progress-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  flex: 1;
  position: relative;
  z-index: 1;
}

.step-number {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--vp-c-divider);
  color: var(--vp-c-text-3);
  transition: all 0.3s;
}

.progress-step.active .step-number {
  background: var(--vp-c-brand-1);
  color: white;
}

.progress-step.current .step-number {
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.step-label {
  font-size: 0.65rem;
  color: var(--vp-c-text-3);
  text-align: center;
  white-space: nowrap;
}

.progress-step.active .step-label {
  color: var(--vp-c-brand-1);
  font-weight: 500;
}

.step-connector {
  flex: 1;
  height: 2px;
  background: var(--vp-c-divider);
  margin: 0 4px;
  transition: background 0.3s;
}

.step-connector.active {
  background: var(--vp-c-brand-1);
}

.modal-form {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}

.step-content {
  animation: fadeIn 0.2s ease-out;
}

.step-content h3 {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  margin: 0 0 4px;
}

.step-description {
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
  margin: 0 0 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--vp-c-text-1);
  margin-bottom: 8px;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.9375rem;
  font-family: inherit;
  transition: all 0.2s;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: var(--vp-c-text-3);
}

.form-hint {
  display: block;
  font-size: 0.75rem;
  color: var(--vp-c-text-3);
  margin-top: 6px;
}

.options-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.option-card {
  cursor: pointer;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 16px;
  transition: all 0.2s;
  background: var(--vp-c-bg);
}

.option-card:hover {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.option-card.selected {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  box-shadow: 0 0 0 1px var(--vp-c-brand-1);
}

.option-card input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.option-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.option-label {
  font-weight: 600;
  font-size: 0.875rem;
  color: var(--vp-c-text-1);
}

.option-desc {
  font-size: 0.75rem;
  color: var(--vp-c-text-3);
  line-height: 1.4;
}

.modal-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid var(--vp-c-divider);
  flex-wrap: wrap;
}

.actions-spacer {
  flex: 1;
}

.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
  white-space: nowrap;
}

.btn-primary {
  background: var(--vp-c-brand-1);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--vp-c-brand-2);
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  border: 1px solid var(--vp-c-divider);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--vp-c-bg-soft);
  border-color: var(--vp-c-brand-1);
}

.review-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.review-card {
  background: var(--vp-c-bg-alt);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 16px;
}

.review-card h4 {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--vp-c-text-3);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin: 0 0 8px;
}

.review-card p {
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--vp-c-text-1);
  margin: 0 0 4px;
  word-break: break-word;
}

.review-detail {
  font-size: 0.8125rem;
  color: var(--vp-c-text-2);
  font-weight: 400;
}

.terms-checkbox {
  margin-top: 20px;
}

.terms-checkbox label {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 0.8125rem;
  color: var(--vp-c-text-2);
  cursor: pointer;
}

.terms-checkbox input {
  margin-top: 2px;
  accent-color: var(--vp-c-brand-1);
}

.terms-checkbox a {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.terms-checkbox a:hover {
  text-decoration: underline;
}

.success-message {
  text-align: center;
  padding: 32px 24px;
}

.success-icon {
  width: 64px;
  height: 64px;
  color: var(--vp-c-brand-1);
  margin: 0 auto 16px;
  animation: popIn 0.4s ease-out;
}

.success-message h3 {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  margin: 0 0 8px;
}

.success-message p {
  color: var(--vp-c-text-2);
  margin: 0 0 24px;
  line-height: 1.6;
}

.success-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideUp {
  from { 
    opacity: 0;
    transform: translateY(20px) scale(0.95);
  }
  to { 
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes popIn {
  0% { transform: scale(0); opacity: 0; }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); opacity: 1; }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: all 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .modal-overlay {
    padding: 12px;
  }
  
  .modal-container {
    max-height: 95vh;
    border-radius: 12px;
  }
  
  .review-grid {
    grid-template-columns: 1fr;
  }
  
  .options-grid {
    grid-template-columns: 1fr;
  }
  
  .progress-steps {
    gap: 8px;
  }
  
  .step-label {
    font-size: 0.6rem;
  }
}
</style>