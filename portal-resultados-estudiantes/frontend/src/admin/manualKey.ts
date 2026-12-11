export const automaticCredit = '*'
export const maxKeyInputLength = 5000
export const topicCodePattern = /^[A-Z0-9_-]{1,16}$/

export function readManualKey(text: string, alternatives: string) {
  if (!text.trim() || text.length > maxKeyInputLength) return []

  // Preserve empty cells when pasting rows or columns from a spreadsheet.
  const cells = text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split(/[,;\t\n]/)
  return cells.flatMap(cell => {
    const compact = cell.replace(/\s/g, '')
    if (!compact) return [{ value: '', valid: false }]
    return [...compact].map(character => {
      const value = /^[a-h]$/.test(character) ? character.toUpperCase() : character
      return { value, valid: alternatives.includes(value) || value === automaticCredit }
    })
  })
}
