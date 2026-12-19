import { ArrowLeft, CalendarClock, Eye, FileUp, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import { adminApi } from '../api/admin'
import { message } from '../api/client'
import type { Area, ExamConfiguration, Topic } from '../api/models'
import { ErrorMessage, Modal } from '../shared/Feedback'
import { date, instant, localInput, score } from '../shared/format'
import { useResource } from '../shared/useResource'
import { ExamEditor } from './ExamEditor'
import { statuses } from './ExamList'
import { KeyImportDialog } from './KeyImportDialog'
import { ExamKeyDialog } from './ExamKeyDialog'
import { ManualKeyDialog } from './ManualKeyDialog'

type Action = 'open' | 'close' | 'remove'

export function ExamDetail() {
  const { id } = useParams()
  const load = useCallback(() => adminApi.exam(Number(id)), [id])
  const config = useResource(load)
  if (config.pending) return <p className="loading" role="status">Cargando examen…</p>
  if (!config.data) return <div className="surface empty"><ErrorMessage text={config.error} />
    <Link to="/admin/examenes">Volver a exámenes</Link></div>
  return <ExamWorkspace key={config.data.exam.id} initial={config.data} />
}

function ExamWorkspace({ initial }: { initial: ExamConfiguration }) {
  const [config, setConfig] = useState(initial)
  const [view, setView] = useState<'edit' | 'window' | 'upload' | 'manual' | 'key' | 'confirm' | null>(null)
  const [area, setArea] = useState<Area | null>(null)
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null)
  const [action, setAction] = useState<Action>('open')
  const [notice, setNotice] = useState('')
  const exam = config.exam
  const draft = exam.status === 'DRAFT'
  const needsKeyReview = draft && config.topics.some(topic => topic.omitted > 0)
  const ready = !needsKeyReview && config.areas.every(item => config.topics.some(topic => topic.areaId === item.id))
  function done(next: ExamConfiguration, announcement: string) {
    setConfig(next)
    setView(null)
    setNotice(announcement)
  }
  function confirm(next: Action, selected?: Area) {
    setAction(next)
    if (selected) setArea(selected)
    setView('confirm')
  }

  return <>
    <Link to="/admin/examenes" className="back-link"><ArrowLeft size={17} /> Todos los exámenes</Link>
    <header className="admin-page-heading"><div><h1>{exam.title}</h1>
      <span className={'badge ' + exam.status.toLowerCase()}>{statuses[exam.status]}</span></div>
      <div className="actions"><Link to={'/admin/estudiantes?exam=' + exam.id} className="button secondary"><Users size={17} /> Ver estudiantes</Link>
        {exam.status === 'OPEN' ? <button className="button secondary" onClick={() => confirm('close')}>Cerrar consulta</button>
          : <button className="button primary" onClick={() => confirm('open')} disabled={!ready}>Habilitar consulta</button>}</div>
    </header>
    {notice && <p role="status" className="success">{notice}</p>}
    <section className="surface admin-section">
      <header className="section-heading"><div><h2>Configuración del examen</h2>
        <p className="muted">{draft ? 'Define el formato y las reglas antes de habilitar la consulta.' : 'Las reglas quedaron fijadas al habilitar la consulta.'}</p></div>
        <button className="button secondary" onClick={() => setView(draft ? 'edit' : 'window')}>{draft ? <Pencil size={16} /> : <CalendarClock size={16} />}
          {draft ? 'Editar configuración' : 'Editar periodo'}</button></header>
      <dl className="config-grid">
        <div><dt>Preguntas</dt><dd>{exam.questionCount}</dd></div>
        <div><dt>Alternativas</dt><dd>{[...exam.alternatives].join(', ')}</dd></div>
        <div><dt>Puntaje por correcta / incorrecta / en blanco</dt><dd>{[exam.pointsCorrect, exam.pointsWrong, exam.pointsBlank].map(value => score.format(value)).join(' / ')}</dd></div>
        <div><dt>Fórmula de nota oficial</dt><dd>{exam.officialFormula ?? 'Desactivada'}</dd></div>
        <div><dt>Apertura</dt><dd>{exam.opensAt ? date.format(new Date(exam.opensAt)) : 'Sin fecha programada'}</dd></div>
        <div><dt>Cierre</dt><dd>{exam.closesAt ? date.format(new Date(exam.closesAt)) : 'Sin fecha programada'}</dd></div>
      </dl>
    </section>
    <section className="surface admin-section"><header className="section-heading"><div>
      <h2>Claves por tema</h2><p className="muted">{needsKeyReview ? 'Completa las claves pendientes mediante DBF o registro manual.' :
        ready ? 'Todas las áreas tienen al menos una clave.' : 'Carga una clave en cada área para habilitar la consulta.'}</p></div></header>
      <div className="key-areas">{config.areas.map(item => {
        const topics = config.topics.filter(topic => topic.areaId === item.id)
        return <section className="key-area" key={item.id}><header className="section-heading"><div><h3>{item.name ?? 'Temas del examen'}</h3>
          <p className="muted">{topics.length ? topics.length + (topics.length === 1 ? ' clave cargada' : ' claves cargadas') : 'Aún sin claves'}</p></div>
          {draft && <div className="actions"><button className="button primary" onClick={() => { setArea(item); setView('manual') }}>
            <Plus size={17} aria-hidden /> Registrar clave</button>
            <button className="button secondary" onClick={() => { setArea(item); setView('upload') }}>
            <FileUp size={17} /> Importar DBF</button>
            {topics.length > 0 && <button className="icon-button" title="Retirar las claves del área" aria-label={'Retirar claves de ' + (item.name ?? 'los temas')} onClick={() => confirm('remove', item)}><Trash2 size={17} /></button>}</div>}
        </header>
        {topics.length > 0 && <ul className="topic-pills">{topics.map(topic => <li key={topic.id}>
          <button className="button secondary" type="button" aria-label={'Ver clave del tema ' + topic.topic} onClick={() => {
            setArea(item)
            setSelectedTopic(topic)
            setView('key')
          }}>
            <Eye size={16} aria-hidden /> <strong>Tema {topic.topic}</strong>
            {topic.omitted > 0 && <span>{topic.omitted} sin clave</span>}
            {topic.automaticCorrect > 0 && <span>{topic.automaticCorrect} por correctas</span>}
          </button>
        </li>)}</ul>}
        </section>
      })}</div>
    </section>
    {view === 'edit' && <ExamEditor config={config} onClose={() => setView(null)} onSaved={next => done(next, 'Configuración actualizada.')} />}
    {view === 'window' && <WindowEditor config={config} onClose={() => setView(null)} onSaved={next => done(next, 'Periodo actualizado.')} />}
    {view === 'upload' && area && <KeyImportDialog exam={exam.id} area={area} alternatives={exam.alternatives} onClose={() => setView(null)} onSaved={next => done(next, 'Claves importadas.')} />}
    {view === 'manual' && area && <ManualKeyDialog exam={exam} area={area} topics={config.topics}
      onClose={() => setView(null)} onSaved={next => done(next, 'Clave guardada.')} />}
    {view === 'key' && area && selectedTopic && <ExamKeyDialog exam={exam} area={area} topic={selectedTopic}
      onClose={() => setView(null)} onSaved={next => done(next, 'Clave actualizada.')} />}
    {view === 'confirm' && <ConfirmAction action={action} onClose={() => setView(null)} execute={() =>
      action === 'remove' && area ? adminApi.remove(exam.id, area.id) : adminApi.status(exam.id, action === 'open' ? 'OPEN' : 'CLOSED')}
      onSaved={next => done(next, action === 'open' ? 'Consulta habilitada según el periodo configurado.' : action === 'close' ? 'Consulta cerrada.' : 'Claves retiradas.')} />}
  </>
}

function ConfirmAction({ action, execute, onClose, onSaved }: {
  action: Action; execute: () => Promise<ExamConfiguration>; onClose: () => void; onSaved: (next: ExamConfiguration) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const copy = {
    open: ['Habilitar consulta', 'El examen será visible según el periodo configurado. A partir de este momento, sus claves y reglas quedan fijas.'],
    close: ['Cerrar consulta', 'El examen dejará de aparecer en el portal. Podrás habilitarlo nuevamente con las mismas reglas.'],
    remove: ['Retirar claves', 'Se retirarán todas las claves del área seleccionada. Puedes registrar nuevas claves mientras el examen esté en borrador.'],
  }
  return <Modal title={copy[action][0]} onClose={onClose} busy={busy}>
    <p>{copy[action][1]}</p><ErrorMessage text={error} />
    <div className="actions"><button className="button secondary" disabled={busy} onClick={onClose}>Cancelar</button>
      <button className="button primary" disabled={busy} onClick={() => {
        setBusy(true)
        setError(null)
        void execute().then(onSaved, cause => setError(message(cause))).finally(() => setBusy(false))
      }}>{busy ? 'Aplicando…' : 'Confirmar'}</button></div>
  </Modal>
}

function WindowEditor({ config, onClose, onSaved }: {
  config: ExamConfiguration; onClose: () => void; onSaved: (next: ExamConfiguration) => void
}) {
  const [opens, setOpens] = useState(localInput(config.exam.opensAt))
  const [closes, setCloses] = useState(localInput(config.exam.closesAt))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return <Modal title="Editar periodo de consulta" onClose={onClose} busy={busy}>
    <form className="stack" onSubmit={event => {
      event.preventDefault()
      setBusy(true)
      setError(null)
      void adminApi.window(config.exam.id, { opensAt: instant(opens), closesAt: instant(closes) })
        .then(onSaved, cause => setError(message(cause))).finally(() => setBusy(false))
    }}>
      <label className="field"><span>Apertura</span><input type="datetime-local" value={opens} onChange={event => setOpens(event.target.value)} /></label>
      <label className="field"><span>Cierre</span><input type="datetime-local" value={closes} onChange={event => setCloses(event.target.value)} /></label>
      <ErrorMessage text={error} />
      <div className="actions"><button type="button" className="button secondary" disabled={busy} onClick={onClose}>Cancelar</button>
        <button className="button primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar periodo'}</button></div>
    </form>
  </Modal>
}
