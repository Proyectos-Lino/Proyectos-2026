import { FileUp, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { adminApi } from '../api/admin'
import { message } from '../api/client'
import type { Area, ExamConfiguration, KeyPreview } from '../api/models'
import { ErrorMessage, Modal } from '../shared/Feedback'
import { MissingKeysEditor } from './MissingKeysEditor'
import type { KeyChoices } from './MissingKeysEditor'

export function KeyImportDialog({ exam, area, alternatives, onClose, onSaved }: {
  exam: number; area: Area; alternatives: string; onClose: () => void; onSaved: (value: ExamConfiguration) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<KeyPreview | null>(null)
  const [choices, setChoices] = useState<KeyChoices>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const incomplete = preview?.topics.filter(topic => topic.missingQuestions.length > 0) ?? []
  const pending = incomplete.reduce((count, topic) =>
    count + topic.missingQuestions.filter(question => !choices[topic.code]?.[question]).length, 0)
  const canConfirm = preview?.issues.length === 0 && pending === 0

  async function submit() {
    if (!file || (preview && !canConfirm)) return
    setBusy(true)
    setError(null)
    try {
      if (preview) {
        const resolutions = incomplete.map(topic => ({
          topic: topic.code, answers: topic.missingQuestions.map(question => choices[topic.code][question]).join(''),
        }))
        onSaved(await adminApi.import(exam, area.id, file, preview.fingerprint, resolutions))
      } else setPreview(await adminApi.preview(exam, area.id, file))
    } catch (cause) { setError(message(cause)) }
    finally { setBusy(false) }
  }

  return <Modal title={area.name ? 'Importar claves · ' + area.name : 'Importar claves DBF'} onClose={onClose} busy={busy}>
    <form className="stack" onSubmit={event => { event.preventDefault(); void submit() }}>
      <p className="muted">El DBF debe tener una fila por tema, con la columna TEMA y las columnas de preguntas numeradas (PREG_001, PREG_002…).</p>
      <label className="upload-field"><FileUp size={23} aria-hidden /><span>Archivo DBF</span>
        <input type="file" accept=".dbf" required disabled={busy}
          onChange={event => { setFile(event.target.files?.[0] ?? null); setPreview(null); setChoices({}); setError(null) }} /></label>
      {preview && <section className="key-preview" aria-label="Vista previa de claves">
        <h3><ShieldCheck size={19} /> Vista previa</h3>
        <p>{preview.topics.length} temas encontrados · {preview.questionCount} preguntas{preview.sourceArea && ' · Área en el archivo: ' + preview.sourceArea}</p>
        {preview.issues.length > 0 && <div className="error" role="alert"><div><strong>Corrige estos problemas</strong>
          <ul>{preview.issues.slice(0, 30).map((issue, index) => <li key={index}>{issue}</li>)}</ul>
          {preview.issues.length > 30 && <p>{preview.issues.length - 30} problemas adicionales.</p>}</div></div>}
        <ul className="preview-topics">{preview.topics.map(topic => <li key={topic.code}>
          <strong>Tema {topic.code}</strong><span>{topic.missingQuestions.length ? 'Sin clave: ' + topic.missingQuestions.join(', ') : 'Clave completa'}</span>
        </li>)}</ul>
        {incomplete.length > 0 && preview.issues.length === 0 &&
          <MissingKeysEditor topics={incomplete} alternatives={alternatives} choices={choices} onChange={setChoices} pending={pending} busy={busy} />}
        <p className="muted">Si un tema ya tiene clave, se actualizará. Las claves de los demás temas se mantienen.</p>
      </section>}
      <ErrorMessage text={error} />
      <div className="actions key-dialog-actions"><button className="button secondary" type="button" onClick={onClose} disabled={busy}>Cancelar carga</button>
        <button className="button primary" disabled={busy || !file || (preview !== null && !canConfirm)}>
          {busy ? 'Procesando…' : preview ? 'Confirmar importación' : 'Analizar archivo'}
        </button></div>
    </form>
  </Modal>
}
