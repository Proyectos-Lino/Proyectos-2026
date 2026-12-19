import { automaticCredit } from './manualKey'

export function KeyAnswerGrid({ cells, questionCount }: {
  cells: { value: string; valid?: boolean }[]
  questionCount: number
}) {
  return <ol className="manual-key-grid" aria-label="Respuestas por número de pregunta" tabIndex={0}>
    {Array.from({ length: questionCount }, (_, index) => {
      const cell = cells[index]
      const automatic = cell?.value === automaticCredit
      const missing = !cell?.value || cell.value === '-'
      const value = missing ? '—' : cell.value
      const label = automatic ? 'Correcta para todos' : missing ? 'Sin clave' : value
      return <li key={index} aria-invalid={cell?.valid === false || undefined}
        className={automatic ? 'key-answer-credit' : undefined}>
        <span>{index + 1}</span><strong title={label} aria-label={label}>{value}</strong>
      </li>
    })}
  </ol>
}
