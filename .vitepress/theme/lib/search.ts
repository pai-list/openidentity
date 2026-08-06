export function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function highlightMatch(text: string, term: string): string {
  if (!term.trim()) return text
  const regex = new RegExp(`(${escapeRegExp(term)})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}
