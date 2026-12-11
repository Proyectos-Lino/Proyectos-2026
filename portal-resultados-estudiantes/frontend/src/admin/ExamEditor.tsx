import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { adminApi } from '../api/admin'
import { message } from '../api/client'
import type { DraftExam, ExamConfiguration } from '../api/models'
import { ErrorMessage, Modal } from '../shared/Feedback'
import { instant, localInput, score } from '../shared/format'

const defaultFormula = 'Resultado * 20 / 100'

function initialDraft(config?: ExamConfiguration): DraftExam {
  if (config) return { ...config.exam,
    areas: config.areas.flatMap(area => area.name ? [{ code: area.code, name: area.name }] : []),
  }
  return { title: '', questionCount: 100, alternatives: 'ABCDE', pointsCorrect: 1,
    pointsWrong: 0, pointsBlank: 0, officialFormula: null, opensAt: null, closesAt: null, areas: [] }
}

export function ExamEditor({ config, onClose, onSaved }: {
  config?: ExamConfiguration; onClose: () => void; onSaved: (data: ExamConfiguration) => void
}) {
  const [draft, setDraft] = useState(() => initialDraft(config))
  const [opens, setOpens] = useState(localInput(draft.opensAt))
  const [closes, setCloses] = useState(localInput(draft.closesAt))
  const [sample, setSample] = useState('65')
  const [preview, setPreview] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function field<K extends keyof DraftExam>(key: K, value: DraftExam[K]) {
    setDraft(old => ({ ...old, [key]: value }))
  }
  function changeArea(index: number, key: 'code' | 'name', value: string) {
    field('areas', draft.areas.map((area, current) => current === index ? { ...area, [key]: value } : area))
  }
  async function testFormula() {
    if (!draft.officialFormula) return
    setError(null)
    setPreview(null)
    setBusy(true)
    try { setPreview((await adminApi.formula(draft.officialFormula, Number(sample))).officialScore) }
    catch (cause) { setError(message(cause)) }
    finally { setBusy(false) }
  }

  return <Modal title={config ? 'Editar examen' : 'Nuevo examen'} onClose={onClose} busy={busy}>
    <form className="stack" onSubmit={event => {
      event.preventDefault()
      setBusy(true)
      setError(null)
      void adminApi.save(config?.exam.id ?? null, { ...draft, opensAt: instant(opens), closesAt: instant(closes) })
        .then(onSaved, cause => setError(message(cause))).finally(() => setBusy(false))
    }}>
      <label className="field"><span>Nombre del examen</span><input value={draft.title} required maxLength={140} placeholder="Examen de admisión"
        onChange={event => field('title', event.target.value)} /></label>
      <div className="form-grid">
        <label className="field"><span>Cantidad de preguntas</span><input type="number" min={1} max={250} required
          value={Number.isFinite(draft.questionCount) ? draft.questionCount : ''} onChange={event => field('questionCount', event.target.valueAsNumber)} /></label>
        <label className="field"><span>Alternativas</span><input required value={draft.alternatives} maxLength={8} pattern="[A-H]{2,8}"
          onChange={event => field('alternatives', event.target.value.toUpperCase().replace(/[^A-H]/g, ''))} /></label>
      </div>
      <fieldset className="editor-group"><legend>Puntaje por respuesta</legend><div className="form-grid score-grid">
        {([['pointsCorrect', 'Correcta'], ['pointsWrong', 'Incorrecta'], ['pointsBlank', 'En blanco']] as const).map(([key, label]) =>
          <label className="field" key={key}><span>{label}</span><input type="number" step="0.0001" required min={key === 'pointsCorrect' ? '0.0001' : undefined}
            value={Number.isFinite(draft[key]) ? draft[key] : ''} onChange={event => field(key, event.target.valueAsNumber)} /></label>)}
      </div></fieldset>
      <label className="checkbox"><input type="checkbox" checked={draft.officialFormula !== null}
        onChange={event => { field('officialFormula', event.target.checked ? defaultFormula : null); setPreview(null) }} />
        <span>Calcular también la nota oficial</span></label>
      {draft.officialFormula !== null && <div className="formula-editor">
        <label className="field"><span>Fórmula de la nota oficial</span><input required maxLength={200} value={draft.officialFormula}
          onChange={event => { field('officialFormula', event.target.value); setPreview(null) }} /></label>
        <small className="muted">Usa Resultado para el puntaje original. Puedes usar números, paréntesis y los operadores +, -, * y /.</small>
        <div className="formula-preview"><label className="field"><span>Puntaje de prueba</span><input type="number" step="0.0001" value={sample}
          onChange={event => { setSample(event.target.value); setPreview(null) }} /></label>
          <button className="button secondary" type="button" disabled={busy || !sample || !draft.officialFormula.trim()} onClick={() => void testFormula()}>Probar fórmula</button></div>
        {preview !== null && <p role="status">Nota oficial de prueba <strong>{score.format(preview)}</strong></p>}
      </div>}
      <fieldset className="editor-group"><legend>Áreas</legend>
        <p className="muted">Puedes dejar la lista vacía si todos los estudiantes eligen su tema directamente.</p>
        {draft.areas.map((area, index) => <div className="area-editor" key={index}>
          <label className="field"><span>Código</span><input required pattern="[A-Za-z0-9_\\-]{1,16}" value={area.code} maxLength={16}
            onChange={event => changeArea(index, 'code', event.target.value.toUpperCase())} /></label>
          <label className="field"><span>Nombre del área</span><input required value={area.name} maxLength={80}
            onChange={event => changeArea(index, 'name', event.target.value)} /></label>
          <button className="icon-button" type="button" aria-label={'Quitar área ' + (index + 1)} onClick={() => field('areas', draft.areas.filter((_, current) => index !== current))}><Trash2 size={16} /></button>
        </div>)}
        <button type="button" className="button secondary" disabled={draft.areas.length >= 30}
          onClick={() => field('areas', [...draft.areas, { code: '', name: '' }])}><Plus size={16} /> Añadir área</button>
      </fieldset>
      <fieldset className="editor-group"><legend>Periodo de consulta opcional</legend><div className="form-grid">
        <label className="field"><span>Apertura</span><input type="datetime-local" value={opens} onChange={event => setOpens(event.target.value)} /></label>
        <label className="field"><span>Cierre</span><input type="datetime-local" value={closes} onChange={event => setCloses(event.target.value)} /></label>
      </div></fieldset>
      <ErrorMessage text={error} />
      <div className="actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancelar</button>
        <button className="button primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar examen'}</button></div>
    </form>
  </Modal>
}
