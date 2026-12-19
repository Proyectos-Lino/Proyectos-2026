import { Pencil } from 'lucide-react'
import { useCallback, useState } from 'react'
import { adminApi } from '../api/admin'
import type { Area, Exam, ExamConfiguration, Topic } from '../api/models'
import { ErrorMessage, Modal } from '../shared/Feedback'
import { useResource } from '../shared/useResource'
import { KeyAnswerGrid } from './KeyAnswerGrid'
import { ManualKeyDialog } from './ManualKeyDialog'

export function ExamKeyDialog({ exam, area, topic, onClose, onSaved }: {
  exam: Exam
  area: Area
  topic: Topic
  onClose: () => void
  onSaved: (config: ExamConfiguration) => void
}) {
  const load = useCallback(() => adminApi.examKey(exam.id, topic.id), [exam.id, topic.id])
  const detail = useResource(load)
  const [editing, setEditing] = useState(false)
  const key = detail.data?.key

  if (editing && key && detail.data?.editable) {
    return <ManualKeyDialog exam={exam} area={area} existing={key} onClose={onClose} onSaved={onSaved} />
  }

  return <Modal title={'Clave del tema ' + topic.topic} onClose={onClose}>
    {area.name && <p className="muted">Área: {area.name}</p>}
    {detail.pending && <p role="status">Cargando clave…</p>}
    <ErrorMessage text={detail.error} />
    {key && !detail.pending && <>
      <KeyAnswerGrid cells={[...key.solution].map(value => ({ value }))} questionCount={exam.questionCount} />
      {(key.solution.includes('*') || key.solution.includes('-')) && <p className="muted key-legend">
        {key.solution.includes('*') && <span><strong>*</strong> Correcta para todos</span>}
        {key.solution.includes('-') && <span><strong>—</strong> Pregunta sin clave</span>}
      </p>}
      {!detail.data?.editable && <p className="muted">La clave queda fija al habilitar el examen.</p>}
    </>}
    <div className="actions key-dialog-actions">
      <button className="button secondary" type="button" onClick={onClose}>Cerrar</button>
      {detail.error && <button className="button secondary" type="button" onClick={detail.reload}>Volver a cargar</button>}
      {!detail.pending && detail.data?.editable && <button className="button primary" type="button" onClick={() => setEditing(true)}>
        <Pencil size={17} aria-hidden /> Editar clave
      </button>}
    </div>
  </Modal>
}
