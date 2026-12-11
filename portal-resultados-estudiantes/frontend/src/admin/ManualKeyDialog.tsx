import { useState } from 'react'
import { adminApi } from '../api/admin'
import { message } from '../api/client'
import type { Area, Exam, ExamConfiguration, Topic } from '../api/models'
import { ErrorMessage, Modal } from '../shared/Feedback'
import { automaticCredit, maxKeyInputLength, readManualKey, topicCodePattern } from './manualKey'

export function ManualKeyDialog({ exam, area, topics, onClose, onSaved }: {
  exam: Exam
  area: Area
  topics: Topic[]
  onClose: () => void
  onSaved: (config: ExamConfiguration) => void
}) {
  const [topicText, setTopicText] = useState('')
  const [answerText, setAnswerText] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const topic = topicText.trim().toUpperCase()
  const topicValid = topicCodePattern.test(topic)
  const exists = topics.some(item => item.areaId === area.id && item.topic === topic)
  const cells = readManualKey(answerText, exam.alternatives)
  const countDifference = cells.length - exam.questionCount
  const validCount = cells.slice(0, exam.questionCount).filter(cell => cell.valid).length
  const canSave = topicValid && countDifference === 0 && validCount === exam.questionCount && (!exists || confirmed)
  const positionsWithErrors = cells.flatMap((cell, index) => cell.valid ? [] : [index + 1])
  const example = [...exam.alternatives].slice(0, 4).join(', ')
  const title = area.name ? 'Registrar clave · ' + area.name : 'Registrar clave'

  async function save() {
    if (!canSave || busy) return
    setBusy(true)
    setError(null)
    try {
      const answers = cells.map(cell => cell.value).join('')
      onSaved(await adminApi.saveManualKey(exam.id, area.id, { topic, answers, replaceExisting: exists }))
    } catch (cause) {
      setError(message(cause))
    } finally {
      setBusy(false)
    }
  }

  return <Modal title={title} onClose={onClose} busy={busy}>
    <form className="stack" onSubmit={event => { event.preventDefault(); void save() }}>
      <label className="field">
        <span id="manual-topic-label">Código del tema</span>
        <input value={topicText} onChange={event => {
          setTopicText(event.target.value)
          setConfirmed(false)
          setError(null)
        }} placeholder="Ej. A" required maxLength={16} autoComplete="off" disabled={busy}
        aria-invalid={topicText !== '' && !topicValid} aria-labelledby="manual-topic-label" aria-describedby="manual-topic-hint" />
        <small id="manual-topic-hint" className="muted">Hasta 16 caracteres. Usa letras, números, guiones o guiones bajos.</small>
      </label>
      <label className="field manual-key-input">
        <span id="manual-key-label">Respuestas correctas</span>
        <textarea value={answerText} onChange={event => {
          setAnswerText(event.target.value)
          setConfirmed(false)
          setError(null)
        }} rows={3} placeholder={'Ej. ' + example} required disabled={busy} spellCheck={false}
        aria-labelledby="manual-key-label" aria-describedby="manual-key-hint manual-key-credit" />
        <small id="manual-key-hint">Pega {exam.questionCount} respuestas desde la pregunta 1. Puedes pegarlas juntas, separadas por comas o espacios, o desde una fila o columna de Excel.</small>
        <small id="manual-key-credit">Alternativas: {[...exam.alternatives].join(', ')}. Usa <strong>*</strong> para dar una pregunta por correcta a todos.</small>
      </label>
      {answerText.length > maxKeyInputLength && <ErrorMessage text="El texto es demasiado largo. Pega solo las respuestas de un tema." />}
      {cells.length > 0 && <section className="key-preview" aria-labelledby="manual-key-preview">
        <h3 id="manual-key-preview">Vista previa</h3>
        <p className="muted" role="status">
          {validCount} de {exam.questionCount} respuestas válidas.
          {countDifference < 0 && (' Posiciones faltantes al final: ' + -countDifference + '.')}
          {countDifference > 0 && (' Posiciones de más: ' + countDifference + '.')}
        </p>
        {positionsWithErrors.length > 0 && <p className="muted">
          Revisa las posiciones {positionsWithErrors.slice(0, 10).join(', ')}{positionsWithErrors.length > 10 ? ' y otras más.' : '.'}
        </p>}
        <ol className="manual-key-grid" aria-label="Respuestas por número de pregunta" tabIndex={0}>
          {Array.from({ length: exam.questionCount }, (_, index) => {
            const cell = cells[index]
            const value = cell?.value || '—'
            const label = value === automaticCredit ? 'Correcta para todos' : value === '—' ? 'Sin respuesta' : value
            return <li key={index} aria-invalid={cell ? !cell.valid : undefined}>
              <span>{index + 1}</span><strong title={label} aria-label={label}>{value}</strong>
            </li>
          })}
        </ol>
      </section>}
      {exists && <label className="checkbox manual-key-replace">
        <input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} disabled={busy} />
        <span>Confirmo que quiero reemplazar la clave del tema <strong>{topic}</strong> en esta área.</span>
      </label>}
      <ErrorMessage text={error} />
      <div className="actions key-dialog-actions">
        <button className="button secondary" type="button" onClick={onClose} disabled={busy}>Cancelar</button>
        <button className="button primary" disabled={busy || !canSave}>
          {busy ? 'Guardando…' : exists ? 'Reemplazar clave' : 'Guardar clave'}
        </button>
      </div>
    </form>
  </Modal>
}
