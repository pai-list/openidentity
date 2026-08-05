<script setup>
import { ref, computed, onMounted } from 'vue'
import { useData } from 'vitepress'

const props = defineProps({
  query: { type: String, default: '' }
})

const { pages } = useData()

const results = computed(() => {
  if (!props.query.trim()) return []
  
  const searchTerm = props.query.toLowerCase()
  const scoredResults = pages.value
    .map(page => {
      const title = page.frontmatter?.title || ''
      const description = page.frontmatter?.description || ''
      const headers = page.headers || []
      const path = page.relativePath || ''
      
      let score = 0
      const matchedFields: string[] = []
      
      // Title match (highest weight)
      if (title.toLowerCase().includes(searchTerm)) {
        score += 100
        matchedFields.push('title')
      }
      
      // Description match
      if (description.toLowerCase().includes(searchTerm)) {
        score += 50
        matchedFields.push('description')
      }
      
      // Header matches
      headers.forEach(h => {
        if (h.title.toLowerCase().includes(searchTerm)) {
          score += 30
          matchedFields.push(`h${h.level}`)
        }
      })
      
      // Path match
      if (path.toLowerCase().includes(searchTerm)) {
        score += 10
        matchedFields.push('path')
      }
      
      return { page, score, matchedFields }
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
  
  return scoredResults
})

function highlightMatch(text: string, term: string): string {
  if (!term.trim()) return text
  const regex = new RegExp(`(${escapeRegExp(term)})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function navigateTo(path: string) {
  window.location.href = path
}
</script>

<template>
  <div class="search-results" role="listbox" aria-label="Search results">
    <template v-if="results.length === 0 && props.query.trim()">
      <div class="no-results">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="no-results-icon">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <p class="no-results-text">No results for "<strong>{{ props.query }}</strong>"</p>
        <p class="no-results-hint">Try different keywords or check spelling</p>
      </div>
    </template>
    
    <template v-else>
      <div class="results-list" role="list">
        <div 
          v-for="result in results" 
          :key="result.page.relativePath"
          class="result-item"
          role="option"
          @click="navigateTo(result.page.relativePath)"
          @keydown.enter="navigateTo(result.page.relativePath)"
          tabindex="0"
        >
          <div class="result-main">
            <span class="result-title" v-html="highlightMatch(result.page.frontmatter?.title || 'Untitled', props.query)" />
            <span v-if="result.page.frontmatter?.description" class="result-description" v-html="highlightMatch(result.page.frontmatter.description, props.query)" />
          </div>
          
          <div class="result-meta">
            <span class="result-path">{{ result.page.relativePath }}</span>
            <span class="result-score" v-show="false">{{ result.score }}</span>
          </div>
          
          <div class="result-matched-fields" v-if="result.matchedFields.length">
            <span 
              v-for="field in result.matchedFields" 
              :key="field" 
              class="matched-tag"
            >
              {{ field }}
            </span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.search-results {
  max-height: 400px;
  overflow-y: auto;
  padding: 8px 0;
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.result-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
  text-align: left;
}

.result-item:hover {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  transform: translateX(4px);
}

.result-item:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.result-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.result-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--vp-c-text-1);
  line-height: 1.4;
}

.result-title mark {
  background: var(--vp-c-brand-1);
  color: white;
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: inherit;
}

.result-description {
  font-size: 12px;
  color: var(--vp-c-text-2);
  line-height: 1.5;
}

.result-description mark {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  padding: 1px 3px;
  border-radius: 2px;
}

.result-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--vp-c-text-3);
}

.result-path {
  background: rgba(255, 255, 255, 0.03);
  padding: 2px 8px;
  border-radius: 4px;
}

.result-score {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--vp-c-brand-1);
  color: white;
}

.result-matched-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding-top: 4px;
}

.matched-tag {
  font-size: 9px;
  font-family: var(--font-mono);
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 3px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.no-results {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
  text-align: center;
}

.no-results-icon {
  color: var(--vp-c-text-3);
  margin-bottom: 16px;
  opacity: 0.5;
}

.no-results-text {
  font-size: 14px;
  color: var(--vp-c-text-2);
  margin: 0 0 8px;
  line-height: 1.5;
}

.no-results-text strong {
  color: var(--vp-c-brand-1);
}

.no-results-hint {
  font-size: 12px;
  color: var(--vp-c-text-3);
  margin: 0;
}

/* Mobile */
@media (max-width: 640px) {
  .result-item {
    padding: 12px;
  }
  
  .result-title {
    font-size: 13px;
  }
  
  .result-description {
    font-size: 11px;
  }
}
</style>