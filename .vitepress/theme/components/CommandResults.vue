<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useData } from 'vitepress'

const route = useRoute()
const { pages } = useData()

const commands = ref([
  // Navigation commands
  { id: 'nav-home', title: 'Go to Home', description: 'Navigate to the homepage', action: () => navigate('/'), category: 'Navigation', icon: '🏠', shortcut: 'gh' },
  { id: 'nav-guide', title: 'Open Guide', description: 'Open the getting started guide', action: () => navigate('/guide/'), category: 'Navigation', icon: '📖', shortcut: 'gg' },
  { id: 'nav-architecture', title: 'View Architecture', description: 'Open system architecture documentation', action: () => navigate('/guide/architecture'), category: 'Navigation', icon: '🏗️', shortcut: 'ga' },
  { id: 'nav-api', title: 'API Reference', description: 'Open API documentation', action: () => navigate('/reference/api-reference'), category: 'Navigation', icon: '📚', shortcut: 'gr' },
  { id: 'nav-deployment', title: 'Deployment Guide', description: 'View deployment examples', action: () => navigate('/guide/deployment'), category: 'Navigation', icon: '🚀', shortcut: 'gd' },
  
  // Language commands
  { id: 'lang-en', title: 'Switch to English', description: 'Change language to English', action: () => setLanguage('en'), category: 'Language', icon: '🇺🇸', shortcut: 'le' },
  { id: 'lang-ar', title: 'Switch to Arabic', description: 'Change language to Arabic', action: () => setLanguage('ar'), category: 'Language', icon: '🇸🇦', shortcut: 'la' },
  { id: 'lang-zh', title: 'Switch to Chinese', description: 'Change language to Chinese', action: () => setLanguage('zh'), category: 'Language', icon: '🇨🇳', shortcut: 'lz' },
  
  // Theme commands
  { id: 'theme-toggle', title: 'Toggle Theme', description: 'Switch between light and dark mode', action: () => toggleTheme(), category: 'Theme', icon: '🌓', shortcut: 'tt' },
  
  // Search commands
  { id: 'search-docs', title: 'Search Documentation', description: 'Open search to find content', action: () => openSearch(), category: 'Search', icon: '🔍', shortcut: '/' },
  
  // External links
  { id: 'ext-app', title: 'Open AxiomID App', description: 'Launch the main AxiomID application', action: () => window.open('https://axiomid.app', '_blank'), category: 'External', icon: '🚀', shortcut: 'oa' },
  { id: 'ext-github', title: 'Open GitHub Repository', description: 'View source code on GitHub', action: () => window.open('https://github.com/pai-universe/openidentity', '_blank'), category: 'External', icon: '💻', shortcut: 'og' },
  { id: 'ext-discord', title: 'Join Discord', description: 'Join the community Discord', action: () => window.open('https://discord.gg/pai', '_blank'), category: 'External', icon: '💬', shortcut: 'od' },
  { id: 'ext-twitter', title: 'Follow on Twitter', description: 'Follow @pai_build on Twitter', action: () => window.open('https://x.com/pai_build', '_blank'), category: 'External', icon: '🐦', shortcut: 'ot' },
  
  // Utility commands
  { id: 'scroll-top', title: 'Scroll to Top', description: 'Smooth scroll to top of page', action: () => scrollToTop(), category: 'Utility', icon: '⬆️', shortcut: 'st' },
  { id: 'copy-url', title: 'Copy Page URL', description: 'Copy current page URL to clipboard', action: () => copyUrl(), category: 'Utility', icon: '📋', shortcut: 'cu' },
  { id: 'refresh', title: 'Refresh Page', description: 'Reload the current page', action: () => window.location.reload(), category: 'Utility', icon: '🔄', shortcut: 'rf' },
  
  // Demo mode
  { id: 'demo-toggle', title: 'Toggle Demo Mode', description: 'Switch demo mode on/off', action: () => toggleDemo(), category: 'Demo', icon: '🧪', shortcut: 'td' },
])

const searchQuery = ref('')
const selectedIndex = ref(0)
const isOpen = ref(true)

const routeData = useRoute()

const filteredCommands = computed(() => {
  if (!searchQuery.value.trim()) {
    return commands.value.slice(0, 8)
  }
  
  const query = searchQuery.value.toLowerCase()
  return commands.value
    .map(cmd => {
      let score = 0
      if (cmd.title.toLowerCase().includes(query)) score += 100
      if (cmd.description.toLowerCase().includes(query)) score += 50
      if (cmd.category.toLowerCase().includes(query)) score += 30
      if (cmd.shortcut.toLowerCase().includes(query)) score += 20
      if (cmd.id.toLowerCase().includes(query)) score += 10
      return { ...cmd, score }
    })
    .filter(cmd => cmd.score > 0)
    .sort((a, b) => b.score - a.score)
})

function navigate(path: string) {
  window.location.href = path
  close()
}

function setLanguage(lang: string) {
  window.dispatchEvent(new CustomEvent('axiomid:agent-set-language', {
    detail: { language: lang, source: 'command-palette' }
  }))
  close()
}

function toggleTheme() {
  // This would trigger theme toggle
  console.log('Toggle theme')
  close()
}

function openSearch() {
  close()
  const searchInput = document.getElementById('search-input')
  if (searchInput) {
    searchInput.focus()
  }
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
  close()
}

function copyUrl() {
  navigator.clipboard.writeText(window.location.href)
  close()
}

function toggleDemo() {
  window.dispatchEvent(new CustomEvent('openidentity:toggle-demo'))
  close()
}

function close() {
  isOpen.value = false
  searchQuery.value = ''
  selectedIndex.value = 0
}

function executeCommand(cmd: any) {
  cmd.action()
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    close()
    return
  }
  
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    selectedIndex.value = Math.min(selectedIndex.value + 1, filteredCommands.value.length - 1)
  }
  
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
  }
  
  if (e.key === 'Enter') {
    e.preventDefault()
    if (filteredCommands.value[selectedIndex.value]) {
      executeCommand(filteredCommands.value[selectedIndex.value])
    }
  }
  
  if (e.key === 'Tab' && !e.shiftKey) {
    e.preventDefault()
    selectedIndex.value = Math.min(selectedIndex.value + 1, filteredCommands.value.length - 1)
  }
  
  if (e.key === 'Tab' && e.shiftKey) {
    e.preventDefault()
    selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  searchQuery.value = ''
  selectedIndex.value = 0
  
  // Focus input after mount
  setTimeout(() => {
    const input = document.querySelector('.command-input') as HTMLInputElement
    input?.focus()
  }, 50)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="command-results" role="listbox" aria-label="Command results">
    <template v-if="filteredCommands.length === 0 && searchQuery.trim()">
      <div class="no-commands">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="no-commands-icon">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="M6 8h12M6 12h10M6 16h8" stroke="currentColor" stroke-width="1.5" />
        </svg>
        <p class="no-commands-text">No commands match "<strong>{{ searchQuery }}</strong>"</p>
      </div>
    </template>
    
    <template v-else>
      <div class="commands-by-category">
        <template v-for="category in groupedCommands" :key="category.name">
          <div class="command-category">
            <div class="category-header">
              <span class="category-name">{{ category.name }}</span>
              <span class="category-count">{{ category.commands.length }}</span>
            </div>
            
            <div class="command-list" role="list">
              <div 
                v-for="(cmd, index) in category.commands" 
                :key="cmd.id"
                class="command-item"
                :class="{ selected: selectedIndex === globalIndex(category.name, index) }"
                role="option"
                @click="executeCommand(cmd)"
                @keydown.enter="executeCommand(cmd)"
                tabindex="0"
              >
                <div class="command-main">
                  <span class="command-icon" aria-hidden="true">{{ cmd.icon }}</span>
                  <div class="command-info">
                    <span class="command-title" v-html="highlightMatch(cmd.title, searchQuery)" />
                    <span class="command-description" v-html="highlightMatch(cmd.description, searchQuery)" />
                  </div>
                </div>
                
                <div class="command-meta">
                  <span class="command-shortcut" v-if="cmd.shortcut">{{ cmd.shortcut }}</span>
                  <span class="command-category-tag">{{ cmd.category }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>

<script>
function globalIndex(categoryName: string, index: number): number {
  // This would need to be computed based on the actual structure
  // For now, we'll use a simple approach
  const categories = ['Navigation', 'Language', 'Theme', 'Search', 'External', 'Utility', 'Demo']
  const categoryIndex = categories.indexOf(categoryName)
  if (categoryIndex === -1) return index
  
  let offset = 0
  for (let i = 0; i < categoryIndex; i++) {
    const cat = commands.value.find(c => c.category === categories[i])
    // This is simplified - in reality we'd compute properly
  }
  return offset + index
}

function groupedCommands() {
  const groups: Record<string, typeof commands.value> = {}
  filteredCommands.value.forEach(cmd => {
    if (!groups[cmd.category]) groups[cmd.category] = []
    groups[cmd.category].push(cmd)
  }
  return Object.entries(groups).map(([name, commands]) => ({ name, commands }))
}

function highlightMatch(text: string, term: string): string {
  if (!term.trim()) return text
  const regex = new RegExp(`(${escapeRegExp(term)})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
</script>

<style scoped>
.command-results {
  max-height: 400px;
  overflow-y: auto;
  padding: 8px 0;
}

.commands-by-category {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.command-category {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.category-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 8px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.category-name {
  font-size: 11px;
  font-family: var(--font-mono);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--vp-c-brand-1);
}

.category-count {
  font-size: 10px;
  font-family: var(--font-mono);
  color: var(--vp-c-text-3);
  background: rgba(255, 255, 255, 0.05);
  padding: 2px 8px;
  border-radius: 10px;
}

.command-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.command-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.1s;
  text-align: left;
}

.command-item:hover {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  transform: translateX(4px);
}

.command-item.selected {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 1px var(--vp-c-brand-1);
}

.command-item:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--vp-c-brand-1);
}

.command-main {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.command-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.command-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.command-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.command-title mark {
  background: var(--vp-c-brand-1);
  color: white;
  padding: 1px 3px;
  border-radius: 2px;
}

.command-description {
  font-size: 11px;
  color: var(--vp-c-text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis.
}

.command-description mark {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  padding: 0 2px;
  border-radius: 2px.
}

.command-meta {
  display: flex;
  align-items: center;
  gap: 8px.
  flex-shrink: 0.
}

.command-shortcut {
  font-size: 10px.
  font-family: var(--font-mono).
  font-weight: 600.
  padding: 2px 6px.
  background: rgba(255, 255, 255, 0.05).
  border: 1px solid var(--vp-c-divider).
  border-radius: 4px.
  color: var(--vp-c-text-3).
}

.command-category-tag {
  font-size: 9px.
  font-family: var(--font-mono).
  font-weight: 500.
  padding: 2px 6px.
  border-radius: 3px.
  background: var(--vp-c-brand-soft).
  color: var(--vp-c-brand-1).
  text-transform: uppercase.
  letter-spacing: 0.03em.
}

.no-commands {
  display: flex.
  flex-direction: column.
  align-items: center.
  justify-content: center.
  padding: 48px 24px.
  text-align: center.
}

.no-commands-icon {
  color: var(--vp-c-text-3).
  margin-bottom: 16px.
  opacity: 0.5.
}

.no-commands-text {
  font-size: 14px.
  color: var(--vp-c-text-2).
  margin: 0 0 8px.
  line-height: 1.5.
}

.no-commands-text strong {
  color: var(--vp-c-brand-1).
}

/* Mobile */
@media (max-width: 640px) {
  .command-item {
    padding: 12px.
  }
  
  .command-title {
    font-size: 12px.
  }
  
  .command-description {
    font-size: 10px.
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .command-item {
    transition: none.
  }
}
</style>