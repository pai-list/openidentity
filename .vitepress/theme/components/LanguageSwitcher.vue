<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'

const props = defineProps({
  variant: { type: String, default: 'pills' },
  showFlag: { type: Boolean, default: true },
  showNativeName: { type: Boolean, default: true },
  showCode: { type: Boolean, default: false },
  agentAccessible: { type: Boolean, default: true }
})

const emits = defineEmits(['change'])

const languages = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸', dir: 'ltr', locale: 'en-US' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', dir: 'rtl', locale: 'ar-SA' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳', dir: 'ltr', locale: 'zh-CN' }
]

const currentLang = computed(() => {
  if (typeof window === 'undefined') return languages[0]
  const path = window.location.pathname
  for (const lang of languages) {
    if (path.startsWith(`/${lang.code}/`) || (lang.code === 'en' && !path.match(/^\/(ar|zh)\//))) {
      return lang
    }
  }
  return languages[0]
})

const isOpen = ref(false)
const dropdownRef = ref<HTMLDivElement | null>(null)

function setLanguage(langCode: string) {
  const lang = languages.find(l => l.code === langCode)
  if (!lang) return
  
  // Navigate to the language-specific path
  const currentPath = window.location.pathname
  let newPath = currentPath
  
  // Remove current language prefix
  newPath = newPath.replace(/^\/(en|ar|zh)\//, '/')
  newPath = newPath.replace(/^\/(en|ar|zh)$/, '/')
  
  // Add new language prefix (except for English which is root)
  if (langCode !== 'en') {
    newPath = `/${langCode}${newPath}`
  }
  
  window.location.href = newPath
  emits('change', langCode)
  closeDropdown()
}

function toggleDropdown() {
  isOpen.value = !isOpen.value
}

function closeDropdown() {
  isOpen.value = false
}

function handleDropdownKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    toggleDropdown()
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    isOpen.value = true
  }
  if (e.key === 'Escape') {
    e.preventDefault()
    closeDropdown()
  }
}

function handleKeydown(e: KeyboardEvent, langCode: string) {
  const currentIndex = languages.findIndex(l => l.code === currentLang.value.code)
  let newIndex = currentIndex
  
  switch (e.key) {
    case 'ArrowRight':
      e.preventDefault()
      newIndex = (currentIndex + 1) % languages.length
      break
    case 'ArrowLeft':
      e.preventDefault()
      newIndex = (currentIndex - 1 + languages.length) % languages.length
      break
    case 'Enter':
    case ' ':
      e.preventDefault()
      if (langCode !== currentLang.value.code) setLanguage(langCode)
      break
    case 'Escape':
      e.preventDefault()
      closeDropdown()
      break
  }
  
  if (newIndex !== currentIndex) {
    setLanguage(languages[newIndex].code)
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})

function handleClickOutside(event: MouseEvent) {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
    closeDropdown()
  }
}
</script>

<template>
  <div 
    class="language-switcher-container"
    :class="variant"
    ref="dropdownRef"
    data-agent-accessible="true"
    data-language-provider="openidentity"
  >
    <div v-if="variant === 'pills'" 
         class="pills-container"
         role="radiogroup"
         aria-label="Select language"
         data-language-switcher="pills"
         :data-current-language="currentLang.code"
    >
      <button
        v-for="lang in languages"
        :key="lang.code"
        role="radio"
        :aria-checked="lang.code === currentLang.code"
        @click="setLanguage(lang.code)"
        @keydown="handleKeydown($event, lang.code)"
        class="pill-btn"
        :class="{ active: lang.code === currentLang.code }"
        :data-language="lang.code"
        :data-language-native="lang.nativeName"
        :data-language-dir="lang.dir"
      >
        <span v-if="showFlag" class="pill-flag" aria-hidden="true">{{ lang.flag }}</span>
        <span v-if="showNativeName" class="pill-name">{{ lang.nativeName }}</span>
        <span v-if="showCode" class="pill-code">{{ lang.code.toUpperCase() }}</span>
      </button>
    </div>

    <div v-else-if="variant === 'minimal'" class="minimal-container">
      <button
        @click="toggleDropdown"
        @keydown="handleDropdownKeydown"
        class="minimal-trigger"
        :aria-expanded="isOpen"
        aria-haspopup="listbox"
        :aria-label="`Current language: ${currentLang.nativeName}. Click to change.`"
        data-language-switcher="minimal"
        :data-current-language="currentLang.code"
      >
        <span v-if="showFlag" class="trigger-flag" aria-hidden="true">{{ currentLang.flag }}</span>
        <span v-if="showNativeName" class="trigger-name">{{ currentLang.nativeName }}</span>
        <span v-if="showCode" class="trigger-code">{{ currentLang.code.toUpperCase() }}</span>
        <svg class="trigger-arrow" :class="{ open: isOpen }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <Transition name="language-dropdown">
        <div v-if="isOpen" class="minimal-dropdown" role="listbox" aria-label="Select language">
          <button
            v-for="lang in languages"
            :key="lang.code"
            role="option"
            :aria-selected="lang.code === currentLang.code"
            @click="setLanguage(lang.code)"
            @keydown="handleKeydown($event, lang.code)"
            class="dropdown-item"
            :class="{ active: lang.code === currentLang.code }"
            :data-language="lang.code"
            :data-language-native="lang.nativeName"
            :data-language-dir="lang.dir"
            :data-language-locale="lang.locale"
          >
            <span v-if="showFlag" class="item-flag" aria-hidden="true">{{ lang.flag }}</span>
            <span class="item-name">{{ lang.nativeName }}</span>
            <span v-if="showCode" class="item-code">{{ lang.code.toUpperCase() }}</span>
            <svg v-if="lang.code === currentLang.code" class="item-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </button>
        </div>
      </Transition>
    </div>

    <div v-else-if="variant === 'agent'" class="agent-container">
      <span class="agent-label">LANG</span>
      <select
        :value="currentLang.code"
        @change="setLanguage($event.target.value)"
        class="agent-select"
        aria-label="Select language"
        data-language-select="true"
      >
        <option v-for="lang in languages" :key="lang.code" :value="lang.code">
          {{ lang.flag }} {{ lang.nativeName }} ({{ lang.code }})
        </option>
      </select>
      <span class="agent-api-indicator" title="Agent API: window.openidentity.language.set('ar')">⌘</span>
    </div>

    <div v-else class="default-container">
      <button
        @click="toggleDropdown"
        @keydown="handleDropdownKeydown"
        class="default-trigger"
        :aria-expanded="isOpen"
        aria-haspopup="listbox"
        :aria-label="`Current language: ${currentLang.nativeName}. Click to change.`"
        data-language-switcher="dropdown"
        :data-current-language="currentLang.code"
      >
        <span v-if="showFlag" class="trigger-flag" aria-hidden="true">{{ currentLang.flag }}</span>
        <span v-if="showNativeName" class="trigger-name">{{ currentLang.nativeName }}</span>
        <span v-if="showCode" class="trigger-code">{{ currentLang.code.toUpperCase() }}</span>
        <svg class="trigger-arrow" :class="{ open: isOpen }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <Transition name="language-dropdown">
        <div v-if="isOpen" class="default-dropdown" role="listbox" aria-label="Select language">
          <button
            v-for="lang in languages"
            :key="lang.code"
            role="option"
            :aria-selected="lang.code === currentLang.code"
            @click="setLanguage(lang.code)"
            @keydown="handleKeydown($event, lang.code)"
            class="dropdown-item"
            :class="{ active: lang.code === currentLang.code }"
            :data-language="lang.code"
            :data-language-native="lang.nativeName"
            :data-language-dir="lang.dir"
            :data-language-locale="lang.locale"
          >
            <span v-if="showFlag" class="item-flag" aria-hidden="true">{{ lang.flag }}</span>
            <span class="item-name">{{ lang.nativeName }}</span>
            <span v-if="showCode" class="item-code">{{ lang.code.toUpperCase() }}</span>
            <svg v-if="lang.code === currentLang.code" class="item-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </button>
        </div>
      </Transition>
    </div>

    <!-- Agent metadata -->
    <script type="application/ld+json" v-once>
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": "OpenIdentity Language Switcher",
      "applicationCategory": "DeveloperTool",
      "operatingSystem": "Web",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      },
      "featureList": [
        "Multi-language support (EN, AR, ZH)",
        "RTL/LTR direction handling",
        "Font auto-switching per language",
        "Agent-accessible API: window.openidentity.language",
        "CSS custom properties for programmatic access",
        "Keyboard navigation (Arrow keys, Enter, Escape)",
        "Event-driven: openidentity:language-changed"
      ]
    }
    </script>
  </div>
</template>


<style scoped>
.language-switcher-container {
  position: relative;
  display: inline-flex;
}

/* ─── Pills Variant ─── */
.pills-container {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 4px;
}

.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-family: var(--font-mono);
  font-weight: 500;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  color: var(--vp-c-text-2);
}

.pill-btn:hover {
  color: var(--vp-c-text-1);
  background: rgba(255, 255, 255, 0.05);
}

.pill-btn.active {
  background: rgba(14, 165, 233, 0.2);
  color: var(--vp-c-brand-1);
  border: 1px solid rgba(14, 165, 233, 0.3);
  box-shadow: 0 0 12px rgba(14, 165, 233, 0.15);
}

.pill-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--vp-c-brand-1);
}

.pill-flag {
  font-size: 14px;
}

.pill-name {
  font-weight: 500;
}

.pill-code {
  font-size: 10px;
  font-weight: 600;
  color: var(--vp-c-text-3);
  text-transform: uppercase;
}

/* ─── Minimal / Default Variants ─── */
.minimal-trigger,
.default-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
   border-radius: 10px;   font-size: 13px;   font-family: var(--font-mono);   background: rgba(255, 255, 255, 0.03);   border: 1px solid rgba(255, 255, 255, 0.05);   color: var(--vp-c-text-2);   cursor: pointer;   transition: all 0.2s;   white-space: nowrap;}

.minimal-trigger:hover,
.default-trigger:hover {
   background: rgba(255, 255, 255, 0.08);   border-color: rgba(255, 255, 255, 0.15);   color: var(--vp-c-text-1);}

.minimal-trigger:focus-visible,
.default-trigger:focus-visible {
   outline: none;   box-shadow: 0 0 0 2px var(--vp-c-brand-1);}

.trigger-flag {
   font-size: 16px;}

.trigger-name {
   font-weight: 500;}

.trigger-code {
   font-size: 10px;   color: var(--vp-c-text-3);   text-transform: uppercase;}

.trigger-arrow {
   width: 14px;   height: 14px;   color: var(--vp-c-text-3);   transition: transform 0.2s;   flex-shrink: 0;}

.minimal-trigger[aria-expanded="true"] .trigger-arrow,
.default-trigger[aria-expanded="true"] .trigger-arrow {
   transform: rotate(180deg);}

/* ─── Dropdowns ─── */
.minimal-dropdown,
.default-dropdown {
   position: absolute;   top: calc(100% + 8px);   right: 0;   min-width: 200px;   z-index: 200;   animation: dropdownIn 0.2s ease-out;}

@keyframes dropdownIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-8px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

.dropdown-item {
   display: flex;   align-items: center;   justify-content: space-between;   width: 100%;   padding: 10px 14px;   border-radius: 8px;   font-size: 13px;   font-family: var(--font-mono);   background: transparent;   border: none;   cursor: pointer;   transition: all 0.15s;   text-align: left;}

.dropdown-item:hover {
   background: var(--vp-c-brand-soft);   color: var(--vp-c-brand-1);}

.dropdown-item.active {
   background: var(--vp-c-brand-soft);   color: var(--vp-c-brand-1);}

.item-flag {
   font-size: 16px;}

.item-name {
   font-weight: 500;}

.item-code {
   font-size: 10px;   color: var(--vp-c-text-3);   text-transform: uppercase;}

.item-check {
   color: var(--vp-c-brand-1);   flex-shrink: 0;}

/* ─── Agent Variant ─── */
.agent-container {
   display: inline-flex;   align-items: center;   gap: 8px;}

.agent-label {
   font-size: 10px;   font-family: var(--font-mono);   color: var(--vp-c-text-3);   text-transform: uppercase;   letter-spacing: 0.1em;}

.agent-select {
   appearance: none;   background: rgba(255, 255, 255, 0.03);   border: 1px solid rgba(255, 255, 255, 0.05);   border-radius: 8px;   padding: 6px 12px;   font-size: 12px;   font-family: var(--font-mono);   color: var(--vp-c-text-1);   cursor: pointer;   transition: all 0.2s;}

.agent-select:focus-visible {
   outline: none;   box-shadow: 0 0 0 2px var(--vp-c-brand-1);   border-color: var(--vp-c-brand-1);}

.agent-api-indicator {
   font-size: 12px;   color: var(--vp-c-brand-1);   opacity: 0.5;   cursor: help;}

/* ─── Animations ─── */
.language-dropdown-enter-active,
.language-dropdown-leave-active {
   transition: all 0.15s ease;}

.language-dropdown-enter-from,
.language-dropdown-leave-to {
   opacity: 0;   transform: translateY(-8px);}

/* ─── Focus Visible ─── */
*:focus-visible {
   outline: none;   box-shadow: 0 0 0 3px var(--vp-c-brand-1);   border-radius: 4px;}

/* ─── Reduced Motion ─── */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
     animation-duration: 0.01ms !important;     animation-iteration-count: 1 !important;     transition-duration: 0.01ms !important;  }
}
</style>