<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useData, useRoute } from 'vitepress'
import { watch } from 'vue'

const route = useRoute()
const { frontmatter } = useData()

const isScrolled = ref(false)
const mobileMenuOpen = ref(false)
const searchOpen = ref(false)
const searchQuery = ref('')
const commandPaletteOpen = ref(false)

const navItems = [
  { text: 'Guide', link: '/guide/', children: [
    { text: 'Getting Started', link: '/guide/getting-started' },
    { text: 'Architecture', link: '/guide/architecture' },
    { text: 'Identity Primer', link: '/guide/identity-primer' },
    { text: 'DID Method', link: '/guide/did-method' },
    { text: 'TrustChain', link: '/guide/trustchain' },
    { text: 'Passport', link: '/guide/passport' }
  ]},
  { text: 'Guides', link: '/guide/guides/', children: [
    { text: 'Quickstart', link: '/guide/guides/quickstart' },
    { text: 'SDK Setup', link: '/guide/guides/sdk-setup' },
    { text: 'Pi KYC', link: '/guide/guides/pi-kyc' },
    { text: 'Integration', link: '/guide/guides/integration' },
    { text: 'Trust Score', link: '/guide/guides/trust-score' },
    { text: 'Loop Architecture', link: '/guide/guides/loop-architecture' },
    { text: 'Passport Verify', link: '/guide/guides/passport-verify' }
  ]},
  { text: 'Reference', link: '/reference/', children: [
    { text: 'API Reference', link: '/reference/api-reference' },
    { text: 'Auth', link: '/reference/auth' },
    { text: 'DID Spec', link: '/reference/did-spec' },
    { text: 'Errors', link: '/reference/errors' },
    { text: 'Memory', link: '/reference/memory' },
    { text: 'Passport Schema', link: '/reference/passport-schema' },
    { text: 'Rate Limits', link: '/reference/rate-limits' },
    { text: 'TrustChain', link: '/reference/trustchain' },
    { text: 'Verify', link: '/reference/verify' },
    { text: 'Webhooks', link: '/reference/webhooks' }
  ]},
  { text: 'Deployment', link: '/guide/deployment' }
]

const externalLinks = [
  { text: 'AxiomID App', url: 'https://axiomid.app', icon: '🚀' },
  { text: 'GitHub', url: 'https://github.com/pai-universe/openidentity', icon: '💻' },
  { text: 'Discord', url: 'https://discord.gg/pai', icon: '💬' },
  { text: 'Twitter', url: 'https://x.com/pai_build', icon: '🐦' }
]

function toggleMobileMenu() {
  mobileMenuOpen.value = !mobileMenuOpen.value
  document.body.style.overflow = mobileMenuOpen.value ? 'hidden' : ''
}

function toggleSearch() {
  searchOpen.value = !searchOpen.value
  if (searchOpen.value) {
    setTimeout(() => document.getElementById('search-input')?.focus(), 50)
  }
}

function toggleCommandPalette() {
  commandPaletteOpen.value = !commandPaletteOpen.value
}

function handleKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault()
    toggleCommandPalette()
  }
  if (e.key === 'Escape') {
    searchOpen.value = false
    commandPaletteOpen.value = false
    mobileMenuOpen.value = false
    document.body.style.overflow = ''
  }
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && document.activeElement?.tagName !== 'INPUT') {
    e.preventDefault()
    toggleSearch()
  }
}

onMounted(() => {
  window.addEventListener('scroll', () => {
    isScrolled.value = window.scrollY > 20
  })
  window.addEventListener('keydown', handleKeydown)
  
  // Listen for language changes
  window.addEventListener('axiomid:language-changed', () => {
    // Header will re-render with new language
  })
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const currentLang = ref('en')
</script>

<template>
  <header 
    class="unified-header"
    :class="{ scrolled: isScrolled, 'mobile-open': mobileMenuOpen }"
    role="banner"
  >
    <!-- Skip link for accessibility -->
    <a href="#main-content" class="skip-link">Skip to main content</a>

    <!-- Header Top Bar - Agent Status -->
    <div class="header-top-bar" v-if="false">
      <ConnectionStatusBadge />
    </div>

    <!-- Main Header -->
    <nav class="header-main" aria-label="Main navigation">
      <div class="header-container">
        <!-- Logo / Brand -->
        <div class="header-brand">
          <a href="/" class="brand-link" aria-label="OpenIdentity - Home">
            <OpenIdentityLogo size="lg" show-wordmark />
            <span class="brand-tagline" v-show="false">The Identity Layer for the Agent Economy</span>
          </a>
          
          <!-- Version badge -->
          <span class="version-badge" title="v1.2.0">v1.2</span>
        </div>

        <!-- Desktop Navigation -->
        <div class="header-nav desktop-only" role="navigation" aria-label="Main sections">
          <template v-for="item in navItems" :key="item.link">
            <div class="nav-dropdown" v-if="item.children">
              <button 
                class="nav-link dropdown-trigger"
                aria-haspopup="true"
                aria-expanded="false"
                @mouseenter="hoveredDropdown = item.link"
                @mouseleave="hoveredDropdown = null"
                @click.prevent="toggleDropdown(item.link)"
              >
                {{ item.text }}
                <svg class="dropdown-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              <Transition name="dropdown">
                <div v-if="openDropdowns.includes(item.link)" class="dropdown-menu" role="menu">
                  <div class="dropdown-content">
                    <template v-for="child in item.children" :key="child.link">
                      <a 
                        :href="child.link" 
                        class="dropdown-item"
                        role="menuitem"
                        @click="closeAllDropdowns"
                      >
                        {{ child.text }}
                      </a>
                    </template>
                  </div>
                </div>
              </Transition>
            </div>
            
            <a v-else :href="item.link" class="nav-link" @click="closeAllDropdowns">
              {{ item.text }}
            </a>
          </template>
        </div>

        <!-- Desktop Actions -->
        <div class="header-actions desktop-only" role="group" aria-label="Header actions">
          <!-- Language Switcher -->
          <LanguageSwitcher 
            variant="pills"
            :show-flag="true"
            :show-native-name="true"
            :show-code="false"
            :agent-accessible="true"
          />

          <!-- Command Palette Trigger -->
          <button
            class="action-btn command-palette-trigger"
            @click="toggleCommandPalette"
            aria-label="Open command palette (⌘K)"
            title="Command Palette (⌘K)"
          >
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="M6 8h12M6 12h10M6 16h8" stroke="currentColor" stroke-width="1.5" />
            </svg>
            <kbd class="shortcut-hint">⌘K</kbd>
          </button>

          <!-- External Links -->
          <div class="external-links">
            <template v-for="link in externalLinks" :key="link.url">
              <a 
                :href="link.url" 
                target="_blank" 
                rel="noopener noreferrer"
                class="action-btn external-link"
                :aria-label="link.text"
                :title="link.text"
              >
                <span class="icon" aria-hidden="true">{{ link.icon }}</span>
                <span class="link-text desktop-only">{{ link.text }}</span>
              </a>
            </template>
          </div>

          <!-- Theme Toggle (placeholder) -->
          <button class="action-btn" @click="toggleTheme" aria-label="Toggle theme">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="5" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          </button>

          <!-- Mobile Menu Trigger -->
          <button 
            class="action-btn mobile-menu-trigger mobile-only"
            @click="toggleMobileMenu"
            :aria-expanded="mobileMenuOpen"
            aria-label="Toggle menu"
            aria-controls="mobile-menu"
          >
            <svg v-if="!mobileMenuOpen" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12h18M3 6h18M3 18h18" />
            </svg>
            <svg v-else class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </nav>

    <!-- Search Overlay -->
    <Transition name="search-overlay">
      <div v-if="searchOpen" class="search-overlay" @click.self="searchOpen = false">
        <div class="search-modal">
          <div class="search-header">
            <label for="search-input" class="sr-only">Search documentation</label>
            <input
              id="search-input"
              type="search"
              v-model="searchQuery"
              placeholder="Search documentation... (Press / to focus)"
              class="search-input"
              autocomplete="off"
              @keydown.escape="searchOpen = false"
            />
            <kbd class="search-shortcut">Esc</kbd>
          </div>
          <div class="search-results" v-if="searchQuery">
            <SearchResults :query="searchQuery" />
          </div>
          <div class="search-hints" v-else>
            <p>Press <kbd>/</kbd> to search, <kbd>⌘K</kbd> for command palette</p>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Command Palette -->
    <Transition name="command-palette">
      <div v-if="commandPaletteOpen" class="command-palette-overlay" @click.self="commandPaletteOpen = false">
        <div class="command-palette" role="dialog" aria-modal="true" aria-label="Command Palette">
          <div class="command-header">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="M6 8h12M6 12h10M6 16h8" stroke="currentColor" stroke-width="1.5" />
            </svg>
            <input
              type="text"
              placeholder="Type a command or search..."
              class="command-input"
              autocomplete="off"
              @keydown.escape="commandPaletteOpen = false"
            />
            <kbd class="shortcut-hint">⌘K</kbd>
          </div>
          <div class="command-results">
            <CommandResults />
          </div>
          <div class="command-footer">
            <kbd>⌘K</kbd> Open palette · <kbd>Esc</kbd> Close
          </div>
        </div>
      </div>
    </Transition>

    <!-- Mobile Menu -->
    <Transition name="mobile-menu">
      <div v-if="mobileMenuOpen" class="mobile-menu-overlay" @click.self="toggleMobileMenu" id="mobile-menu">
        <nav class="mobile-menu" role="navigation" aria-label="Mobile menu">
          <div class="mobile-menu-header">
            <OpenIdentityLogo size="md" show-wordmark />
            <button class="mobile-close" @click="toggleMobileMenu" aria-label="Close menu">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div class="mobile-nav-links">
            <template v-for="item in navItems" :key="item.link">
              <a v-if="!item.children" :href="item.link" class="mobile-nav-link" @click="toggleMobileMenu">
                {{ item.text }}
              </a>
              <div v-else class="mobile-nav-section">
                <button class="mobile-nav-section-title" @click="toggleMobileSection(item.link)">
                  {{ item.text }}
                  <svg class="section-arrow" :class="{ open: openMobileSections.includes(item.link) }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
                <Transition name="mobile-section">
                  <div v-if="openMobileSections.includes(item.link)" class="mobile-sub-links">
                    <a v-for="child in item.children" :key="child.link" :href="child.link" class="mobile-sub-link" @click="toggleMobileMenu">
                      {{ child.text }}
                    </a>
                  </div>
                </Transition>
              </div>
            </template>
          </div>

          <div class="mobile-actions">
            <LanguageSwitcher variant="pills" :show-flag="true" :show-native-name="true" />
            <div class="mobile-external-links">
              <template v-for="link in externalLinks" :key="link.url">
                <a :href="link.url" target="_blank" rel="noopener noreferrer" class="mobile-external-link">
                  <span class="icon">{{ link.icon }}</span>
                  {{ link.text }}
                </a>
              </template>
            </div>
          </div>
        </nav>
      </div>
    </Transition>

    <!-- Agent Metadata (Machine Readable) -->
    <script type="application/ld+json" v-once>
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "OpenIdentity Protocol",
      "url": "https://docs.openidentity.org",
      "description": "The Identity Layer for the Agent Economy - W3C DIDs, TrustChain, ACP, ADP",
      "publisher": {
        "@type": "Organization",
        "name": "PAI Universe",
        "url": "https://pai.build"
      },
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": "https://docs.openidentity.org/search?q={search_term_string}"
        },
        "query-input": "required name=search_term_string"
      },
      "featureList": [
        "Multi-language (EN, AR, ZH)",
        "RTL/LTR support",
        "Agent-accessible API",
        "Command palette (⌘K)",
        "Search (/)",
        "Dark mode",
        "Mobile responsive"
      ]
    }
    </script>
  </header>

  <!-- Scroll to top button -->
  <button 
    v-if="isScrolled" 
    class="scroll-top-btn" 
    @click="scrollToTop"
    aria-label="Scroll to top"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M18 15l-6-6-6 6" />
    </svg>
  </button>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vitepress'
import OpenIdentityLogo from './OpenIdentityLogo.vue'
import LanguageSwitcher from './LanguageSwitcher.vue'
import ConnectionStatusBadge from './ConnectionStatusBadge.vue'

const route = useRoute()

// State
const isScrolled = ref(false)
const mobileMenuOpen = ref(false)
const searchOpen = ref(false)
const searchQuery = ref('')
const commandPaletteOpen = ref(false)
const hoveredDropdown = ref<string | null>(null)
const openDropdowns = ref<string[]>([])
const openMobileSections = ref<string[]>([])

// Navigation data
const navItems = [
  { text: 'Guide', link: '/guide/', children: [
    { text: 'Getting Started', link: '/guide/getting-started' },
    { text: 'Architecture', link: '/guide/architecture' },
    { text: 'Identity Primer', link: '/guide/identity-primer' },
    { text: 'DID Method', link: '/guide/did-method' },
    { text: 'TrustChain', link: '/guide/trustchain' },
    { text: 'Passport', link: '/guide/passport' }
  ]},
  { text: 'Guides', link: '/guide/guides/', children: [
    { text: 'Quickstart', link: '/guide/guides/quickstart' },
    { text: 'SDK Setup', link: '/guide/guides/sdk-setup' },
    { text: 'Pi KYC', link: '/guide/guides/pi-kyc' },
    { text: 'Integration', link: '/guide/guides/integration' },
    { text: 'Trust Score', link: '/guide/guides/trust-score' },
    { text: 'Loop Architecture', link: '/guide/guides/loop-architecture' },
    { text: 'Passport Verify', link: '/guide/guides/passport-verify' }
  ]},
  { text: 'Reference', link: '/reference/', children: [
    { text: 'API Reference', link: '/reference/api-reference' },
    { text: 'Auth', link: '/reference/auth' },
    { text: 'DID Spec', link: '/reference/did-spec' },
    { text: 'Errors', link: '/reference/errors' },
    { text: 'Memory', link: '/reference/memory' },
    { text: 'Passport Schema', link: '/reference/passport-schema' },
    { text: 'Rate Limits', link: '/reference/rate-limits' },
    { text: 'TrustChain', link: '/reference/trustchain' },
    { text: 'Verify', link: '/reference/verify' },
    { text: 'Webhooks', link: '/reference/webhooks' }
  ]},
  { text: 'Deployment', link: '/guide/deployment' }
]

const externalLinks = [
  { text: 'AxiomID App', url: 'https://axiomid.app', icon: '🚀' },
  { text: 'GitHub', url: 'https://github.com/pai-universe/openidentity', icon: '💻' },
  { text: 'Discord', url: 'https://discord.gg/pai', icon: '💬' },
  { text: 'Twitter', url: 'https://x.com/pai_build', icon: '🐦' }
]

// Methods
function toggleMobileMenu() {
  mobileMenuOpen.value = !mobileMenuOpen.value
  document.body.style.overflow = mobileMenuOpen.value ? 'hidden' : ''
}

function toggleSearch() {
  searchOpen.value = !searchOpen.value
  if (searchOpen.value) {
    setTimeout(() => document.getElementById('search-input')?.focus(), 50)
  }
}

function toggleCommandPalette() {
  commandPaletteOpen.value = !commandPaletteOpen.value
}

function handleKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault()
    toggleCommandPalette()
  }
  if (e.key === 'Escape') {
    searchOpen.value = false
    commandPaletteOpen.value = false
    mobileMenuOpen.value = false
    closeAllDropdowns()
    document.body.style.overflow = ''
  }
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && (document.activeElement as HTMLElement)?.tagName !== 'INPUT') {
    e.preventDefault()
    toggleSearch()
  }
}

function toggleDropdown(link: string) {
  if (openDropdowns.value.includes(link)) {
    openDropdowns.value = openDropdowns.value.filter(l => l !== link)
  } else {
    openDropdowns.value = [...openDropdowns.value, link]
  }
}

function closeAllDropdowns() {
  openDropdowns.value = []
}

function closeMobileMenu() {
  mobileMenuOpen.value = false
  document.body.style.overflow = ''
}

function toggleMobileSection(link: string) {
  if (openMobileSections.value.includes(link)) {
    openMobileSections.value = openMobileSections.value.filter(l => l !== link)
  } else {
    openMobileSections.value = [...openMobileSections.value, link]
  }
}

function toggleTheme() {
  // Theme toggle logic would go here
  console.log('Toggle theme')
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', () => {
    isScrolled.value = window.scrollY > 20
  })
  window.addEventListener('keydown', handleKeydown)
  
  // Close dropdowns on outside click
  document.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('.nav-dropdown')) {
      closeAllDropdowns()
    }
  })
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
/* ─── CSS Variables (Agent Readable) ─── */
:root {
  --header-height: 64px;
  --header-height-mobile: 56px;
  --header-bg: rgba(13, 13, 20, 0.9);
  --header-border: rgba(255, 255, 255, 0.07);
  --header-blur: 20px;
  --brand-primary: #0ea5e9;
  --brand-secondary: #06b6d4;
  --brand-accent: #3b82f6;
}

/* ─── Base Header ─── */
.unified-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  height: var(--header-height);
  background: var(--header-bg);
  backdrop-filter: blur(var(--header-blur)) saturate(1.5);
  -webkit-backdrop-filter: blur(var(--header-blur)) saturate(1.5);
  border-bottom: 1px solid var(--header-border);
  transition: all 0.3s ease;
}

.unified-header.scrolled {
  height: var(--header-height);
  background: rgba(10, 10, 15, 0.95);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
  border-bottom-color: rgba(255, 255, 255, 0.1);
}

.unified-header .header-top-bar {
  height: 24px;
  background: linear-gradient(90deg, var(--brand-primary), var(--brand-accent));
  font-size: 10px;
  font-family: var(--font-mono);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.header-main {
  height: calc(var(--header-height) - 0px);
  display: flex;
  align-items: center;
}

.header-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

/* ─── Brand ─── */
.header-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.brand-link {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: inherit;
}

.brand-tagline {
  font-size: 11px;
  color: var(--vp-c-text-3);
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.version-badge {
  font-size: 9px;
  font-family: var(--font-mono);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
}

/* ─── Navigation ─── */
.header-nav {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.nav-dropdown {
  position: relative;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  font-family: var(--font-mono);
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: all 0.2s;
  background: transparent;
  border: none;
  cursor: pointer;
  white-space: nowrap;
}

.nav-link:hover {
  color: var(--vp-c-text-1);
  background: rgba(255, 255, 255, 0.05);
}

.nav-link.active {
  color: var(--vp-c-brand-1);
}

.dropdown-trigger {
  padding-right: 32px;
}

.dropdown-arrow {
  width: 14px;
  height: 14px;
  color: var(--vp-c-text-3);
  transition: transform 0.2s;
  flex-shrink: 0;
}

.nav-dropdown:hover .dropdown-arrow,
.dropdown-trigger[aria-expanded="true"] .dropdown-arrow {
  transform: rotate(180deg);
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  min-width: 200px;
  z-index: 200;
  animation: dropdownIn 0.2s ease-out;
}

@keyframes dropdownIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-8px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

.dropdown-content {
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  padding: 8px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(20px);
}

.dropdown-item {
  display: block;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-family: var(--font-mono);
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: all 0.15s;
}

.dropdown-item:hover {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

/* ─── Header Actions ─── */
.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  color: var(--vp-c-text-2);
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
  color: var(--vp-c-text-1);
}

.action-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--vp-c-brand-1);
}

.icon {
  width: 20px;
  height: 20px;
  stroke-width: 2;
}

.shortcut-hint {
  font-size: 9px;
  font-family: var(--font-mono);
  color: var(--vp-c-text-3);
  background: rgba(255, 255, 255, 0.05);
  padding: 1px 4px;
  border-radius: 3px;
}

.command-palette-trigger {
  position: relative;
}

.external-links {
  display: flex;
  align-items: center;
  gap: 4px;
}

.external-link {
  text-decoration: none;
  color: inherit;
}

.external-link .link-text {
  font-size: 12px;
  font-weight: 500;
  font-family: var(--font-mono);
}

.mobile-menu-trigger {
  display: none;
}

/* ─── Language Switcher Integration ─── */
.header-actions :deep(.language-switcher-container) {
  margin-left: 8px;
}

/* ─── Search Overlay ─── */
.search-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 120px;
  animation: fadeIn 0.2s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.search-modal {
  width: 100%;
  max-width: 720px;
  margin: 0 24px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5);
  animation: slideDown 0.3s ease-out;
}

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-20px); }
  to { opacity: 1; transform: translateY(0); }
}

.search-header {
  position: relative;
  padding: 20px 24px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.search-input {
  width: 100%;
  padding: 14px 18px;
  font-size: 16px;
  font-family: var(--font-body);
  background: var(--vp-c-bg-alt);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  color: var(--vp-c-text-1);
  transition: all 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 4px var(--vp-c-brand-soft);
}

.search-shortcut {
  position: absolute;
  right: 24px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--vp-c-text-3);
  background: var(--vp-c-bg-alt);
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
}

.search-results {
  padding: 8px 16px 24px;
  max-height: 400px;
  overflow-y: auto.
}

.search-hints {
  padding: 24px;
  text-align: center;
  color: var(--vp-c-text-3);
  font-size: 13px;
}

.search-hints kbd {
  background: var(--vp-c-bg-alt);
  border: 1px solid var(--vp-c-divider);
  padding: 2px 8px;
  border-radius: 4px;
  font-family: var(--font-mono);
  font-size: 11px;
}

/* ─── Command Palette ─── */
.command-palette-overlay {
  position: fixed;
  inset: 0;
  z-index: 2100;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 15vh;
  animation: fadeIn 0.15s ease-out.
}

.command-palette {
  width: 100%;
  max-width: 680px;
  margin: 0 24px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  overflow: hidden.
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6).
  animation: slideDown 0.25s ease-out.
}

.command-header {
  display: flex;
  align-items: center;
  gap: 12px.
  padding: 16px 20px.
  border-bottom: 1px solid var(--vp-c-divider).
  position: relative.
}

.command-input {
  flex: 1.
  padding: 12px 16px.
  font-size: 15px.
  font-family: var(--font-body).
  background: var(--vp-c-bg-alt).
  border: 1px solid transparent.
  border-radius: 10px.
  color: var(--vp-c-text-1).
}

.command-input:focus {
  outline: none.
  border-color: var(--vp-c-brand-1).
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft).
}

.command-results {
  max-height: 400px.
  overflow-y: auto.
  padding: 8px.
}

.command-footer {
  padding: 12px 20px.
  border-top: 1px solid var(--vp-c-divider).
  text-align: center.
  font-size: 11px.
  color: var(--vp-c-text-3).
  font-family: var(--font-mono).
}

.command-footer kbd {
  background: var(--vp-c-bg-alt).
  border: 1px solid var(--vp-c-divider).
  padding: 2px 8px.
  border-radius: 4px.
  margin: 0 4px.
}

/* ─── Mobile Menu ─── */
.mobile-menu-overlay {
  position: fixed.
  inset: 0.
  z-index: 1900.
  background: rgba(0, 0, 0, 0.5).
  backdrop-filter: blur(4px).
  display: flex.
  animation: fadeIn 0.2s ease-out.
}

.mobile-menu {
  width: 100%.
  max-width: 320px.
  margin-left: auto.
  background: var(--vp-c-bg).
  border-left: 1px solid var(--vp-c-divider).
  height: 100vh.
  overflow-y: auto.
  box-shadow: -16px 0 48px rgba(0, 0, 0, 0.3).
  animation: slideInRight 0.3s ease-out.
}

@keyframes slideInRight {
  from { opacity: 0; transform: translateX(100%); }
  to { opacity: 1; transform: translateX(0); }
}

.mobile-menu-header {
  display: flex.
  align-items: center.
  justify-content: space-between.
  padding: 20px 24px.
  border-bottom: 1px solid var(--vp-c-divider).
}

.mobile-close {
  width: 40px.
  height: 40px.
  border-radius: 10px.
  background: transparent.
  border: 1px solid var(--vp-c-divider).
  color: var(--vp-c-text-2).
  cursor: pointer.
  display: flex.
  align-items: center.
  justify-content: center.
  transition: all 0.2s.
}

.mobile-close:hover {
  background: var(--vp-c-bg-alt).
  border-color: var(--vp-c-brand-1).
  color: var(--vp-c-brand-1).
}

.mobile-nav-links {
  padding: 16px 24px.
  display: flex.
  flex-direction: column.
  gap: 8px.
}

.mobile-nav-link {
  display: block.
  padding: 14px 16px.
  border-radius: 10px.
  font-size: 15px.
  font-weight: 500.
  font-family: var(--font-mono).
  color: var(--vp-c-text-1).
  text-decoration: none.
  background: rgba(255, 255, 255, 0.03).
  border: 1px solid var(--vp-c-divider).
  transition: all 0.2s.
}

.mobile-nav-link:hover {
  background: var(--vp-c-brand-soft).
  border-color: var(--vp-c-brand-1).
  color: var(--vp-c-brand-1).
}

.mobile-nav-section {
  border: 1px solid var(--vp-c-divider).
  border-radius: 10px.
  overflow: hidden.
}

.mobile-nav-section-title {
  width: 100%.
  display: flex.
  align-items: center.
  justify-content: space-between.
  padding: 14px 16px.
  font-size: 14px.
  font-weight: 500.
  font-family: var(--font-mono).
  color: var(--vp-c-text-1).
  background: rgba(255, 255, 255, 0.03).
  border: none.
  cursor: pointer.
  text-align: left.
}

.section-arrow {
  width: 18px.
  height: 18px.
  color: var(--vp-c-text-3).
  transition: transform 0.2s.
}

.section-arrow.open {
  transform: rotate(180deg).
}

.mobile-sub-links {
  padding: 8px.
  background: var(--vp-c-bg-alt).
  border-top: 1px solid var(--vp-c-divider).
}

.mobile-sub-link {
  display: block.
  padding: 10px 16px.
  border-radius: 8px.
  font-size: 13px.
  font-family: var(--font-mono).
  color: var(--vp-c-text-2).
  text-decoration: none.
  transition: all 0.15s.
}

.mobile-sub-link:hover {
  background: var(--vp-c-brand-soft).
  color: var(--vp-c-brand-1).
}

.mobile-actions {
  padding: 24px.
  border-top: 1px solid var(--vp-c-divider).
  display: flex.
  flex-direction: column.
  gap: 16px.
}

.mobile-external-links {
  display: flex.
  flex-direction: column.
  gap: 10px.
}

.mobile-external-link {
  display: flex.
  align-items: center.
  gap: 12px.
  padding: 12px 16px.
  border-radius: 10px.
  background: rgba(255, 255, 255, 0.03).
  border: 1px solid var(--vp-c-divider).
  color: var(--vp-c-text-1).
  text-decoration: none.
  font-size: 14px.
  font-weight: 500.
  transition: all 0.2s.
}

.mobile-external-link:hover {
  background: var(--vp-c-brand-soft).
  border-color: var(--vp-c-brand-1).
  color: var(--vp-c-brand-1).
}

.mobile-external-link .icon {
  width: 22px.
  height: 22px.
}

/* ─── Scroll to Top ─── */
.scroll-top-btn {
  position: fixed.
  bottom: 32px.
  right: 32px.
  z-index: 900.
  width: 48px.
  height: 48px.
  border-radius: 50%.
  background: var(--vp-c-brand-1).
  color: white.
  border: none.
  cursor: pointer.
  display: flex.
  align-items: center.
  justify-content: center.
  box-shadow: 0 8px 24px rgba(14, 165, 233, 0.4).
  transition: all 0.2s.
  animation: fadeInUp 0.3s ease-out.
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.scroll-top-btn:hover {
  background: var(--vp-c-brand-2).
  transform: translateY(-2px).
  box-shadow: 0 12px 32px rgba(14, 165, 233, 0.5).
}

.scroll-top-btn:focus-visible {
  outline: none.
  box-shadow: 0 0 0 3px var(--vp-c-brand-1), 0 8px 24px rgba(14, 165, 233, 0.4).
}

.scroll-top-btn svg {
  width: 24px.
  height: 24px.
}

/* ─── Skip Link ─── */
.skip-link {
  position: absolute.
  top: -100px.
  left: 24px.
  z-index: 9999.
  padding: 12px 20px.
  background: var(--vp-c-brand-1).
  color: white.
  font-size: 13px.
  font-weight: 600.
  font-family: var(--font-mono).
  border-radius: 8px.
  text-decoration: none.
  transition: top 0.2s.
}

.skip-link:focus {
  top: 24px.
}

/* ─── Responsive ─── */
@media (max-width: 1024px) {
  .header-nav.desktop-only {
    display: none.
  }
  
  .header-actions.desktop-only {
    display: none.
  }
  
  .mobile-menu-trigger {
    display: flex !important.
  }
  
  .header-container {
    padding: 0 16px.
  }
}

@media (max-width: 640px) {
  .unified-header {
    height: var(--header-height-mobile).
  }
  
  .header-main {
    height: var(--header-height-mobile).
  }
  
  .brand-tagline {
    display: none.
  }
  
  .scroll-top-btn {
    bottom: 20px.
    right: 20px.
    width: 44px.
    height: 44px.
  }
}

/* ─── Animation Classes ─── */
.search-overlay-enter-active,
.search-overlay-leave-active {
  transition: all 0.2s ease.
}

.search-overlay-enter-from,
.search-overlay-leave-to {
  opacity: 0.
}

.command-palette-overlay-enter-active,
.command-palette-overlay-leave-active {
  transition: all 0.15s ease.
}

.command-palette-overlay-enter-from,
.command-palette-overlay-leave-to {
  opacity: 0.
}

.mobile-menu-overlay-enter-active,
.mobile-menu-overlay-leave-active {
  transition: all 0.2s ease.
}

.mobile-menu-overlay-enter-from,
.mobile-menu-overlay-leave-to {
  opacity: 0.
}

.mobile-section-enter-active,
.mobile-section-leave-active {
  transition: all 0.2s ease.
}

.mobile-section-enter-from,
.mobile-section-leave-to {
  opacity: 0.
  transform: translateY(-8px).
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.15s ease.
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0.
  transform: translateY(-6px).
}

/* ─── Agent Accessible Attributes ─── */
.unified-header[data-agent-accessible="true"] {
  /* Machine-readable marker */
}

.unified-header:has([data-language-switcher]) {
  /* Language switcher present */
}

/* ─── Focus Visible ─── */
*:focus-visible {
  outline: none.
  box-shadow: 0 0 0 3px var(--vp-c-brand-1).
  border-radius: 4px.
}

/* ─── Reduced Motion ─── */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important.
    animation-iteration-count: 1 !important.
    transition-duration: 0.01ms !important.
  }
}
</style>