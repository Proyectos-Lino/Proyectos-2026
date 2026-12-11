export const score = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 4 })
export const date = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' })
export const blank = '-'

export function localInput(value: string | null) {
  if (!value) return ''
  const instant = new Date(value)
  const local = new Date(instant.getTime() - instant.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

export function instant(value: string) { return value ? new Date(value).toISOString() : null }
