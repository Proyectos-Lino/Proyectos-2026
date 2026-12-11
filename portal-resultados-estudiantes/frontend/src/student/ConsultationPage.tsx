import { ArrowLeft, ArrowRight, Check, CircleHelp } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { Profile, PublicExam } from '../api/models'
import { studentApi } from '../api/student'
import { ErrorMessage, Modal } from '../shared/Feedback'
import { blank } from '../shared/format'
import { useResource } from '../shared/useResource'
import { AnswerSheet } from './AnswerSheet'
import { StudentResult } from './StudentResult'
import { useConsultation } from './useConsultation'

const steps = ['Identificación', 'Tu examen', 'Respuestas', 'Resultado']
const profileFields: { key: Exclude<keyof Profile, 'acceptedPrivacy'>; label: string; type: string; auto: string; max: number }[] = [
  { key: 'givenNames', label: 'Nombres', type: 'text', auto: 'given-name', max: 100 },
  { key: 'familyNames', label: 'Apellidos', type: 'text', auto: 'family-name', max: 100 },
  { key: 'phone', label: 'Teléfono', type: 'tel', auto: 'tel', max: 24 },
  { key: 'email', label: 'Correo electrónico', type: 'email', auto: 'email', max: 160 },
  { key: 'career', label: 'Carrera a la que postulas', type: 'text', auto: 'off', max: 120 },
]

export function ConsultationPage() {
  const { id } = useParams()
  const load = useCallback(() => studentApi.exam(Number(id)), [id])
  const exam = useResource(load)
  if (exam.pending) return <p className="loading" role="status">Cargando examen…</p>
  if (!exam.data) return <div className="surface empty"><ErrorMessage text={exam.error} />
    <button className="button secondary" onClick={exam.reload}>Volver a cargar</button><Link className="button secondary" to="/">Volver a exámenes</Link></div>
  return <Consultation key={exam.data.id} exam={exam.data} />
}

function Consultation({ exam }: { exam: PublicExam }) {
  const form = useConsultation(exam)
  const [reviewing, setReviewing] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const current = form.step === 'setup' ? 1 : form.step === 'answers' ? 2 : form.step === 'result' ? 3 : 0
  const automaticCredit = (exam.topics.find(topic => topic.id === form.keyId)?.automaticCorrect ?? 0) > 0
  const marked = [...form.answers].filter(answer => answer !== blank).length
  useEffect(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0) }, [form.step])

  return <article className="consultation">
    <Link className="back-link" to="/"><ArrowLeft size={17} /> Exámenes disponibles</Link>
    <h1 className="consult-title">{exam.title}</h1>
    <ol className="stepper" aria-label="Etapas de la consulta">{steps.map((step, index) => <li key={step} aria-current={index === current ? 'step' : undefined}
      className={index <= current ? 'reached' : ''}><span>{index < current ? <Check size={15} aria-label="Completado" /> : index + 1}</span>{step}</li>)}</ol>
    <h2 className="stage-title" tabIndex={-1} ref={heading}>{
      { identify: 'Identifícate con tu DNI', profile: 'Completa tus datos', setup: 'Elige tu tema de examen',
        answers: 'Marca tus respuestas', result: 'Tu resultado' }[form.step]
    }</h2>
    {!reviewing && <ErrorMessage text={form.error} />}
    {form.restored && form.step !== 'identify' && form.step !== 'result' &&
      <p className="success" role="status">Recuperamos las respuestas que marcaste en esta pestaña.</p>}
    {form.step === 'identify' && <form className="surface consultation-form" onSubmit={event => { event.preventDefault(); void form.lookup() }}>
      <p className="muted">Si ya consultaste el resultado de este examen, ingresa tu DNI para volver a verlo.</p>
      <label className="field"><span>DNI</span><input required autoComplete="off" inputMode="numeric" disabled={form.busy} maxLength={8} pattern="[0-9]{8}"
        placeholder="8 dígitos" value={form.dni} onChange={event => form.setDni(event.target.value.replace(/\D/g, ''))} /></label>
      <button className="button primary" disabled={form.busy}>{form.busy ? 'Consultando…' : 'Continuar'} <ArrowRight size={17} /></button>
    </form>}
    {form.step === 'profile' && <form className="surface consultation-form" onSubmit={event => { event.preventDefault(); form.go('setup') }}>
      <p className="muted">Completa todos los campos para asociar el resultado a tu DNI.</p>
      <div className="form-grid">{profileFields.map(({ key, label, type, auto, max }) => <label className="field" key={key}><span>{label}</span>
        <input required type={type} autoComplete={auto} maxLength={max} value={form.profile[key]}
          pattern={key === 'phone' ? '[+0-9][0-9 \\(\\)\\-]{5,23}' : undefined}
          onChange={event => form.setProfile({ ...form.profile, [key]: event.target.value })} /></label>)}</div>
      <label className="checkbox"><input type="checkbox" required checked={form.profile.acceptedPrivacy}
        onChange={event => form.setProfile({ ...form.profile, acceptedPrivacy: event.target.checked })} />
        <span>Entiendo que la organización guardará mis datos para gestionar esta consulta y que podré acceder al resultado usando mi DNI.</span>
      </label>
      <div className="actions"><button className="button secondary" type="button" onClick={() => form.go('identify')}>Volver</button>
        <button className="button primary">Continuar <ArrowRight size={17} /></button></div>
    </form>}
    {form.step === 'setup' && <form className="surface consultation-form" onSubmit={event => { event.preventDefault(); form.go('answers') }}>
      <p className="muted">Revisa el tema que figura en tu copia del examen.</p>
      {exam.areas.some(area => area.name) && <label className="field"><span>Área</span><select aria-label="Área" required value={form.areaId || ''}
        onChange={event => form.selectArea(Number(event.target.value))}><option value="" disabled>Selecciona tu área</option>
        {exam.areas.map(area => <option key={area.id} value={area.id}>{area.name}</option>)}</select></label>}
      <label className="field"><span>Tema</span><select aria-label="Tema" required disabled={!form.areaId} value={form.keyId || ''}
        onChange={event => form.setKeyId(Number(event.target.value))}><option value="" disabled>Selecciona tu tema</option>
        {exam.topics.filter(topic => topic.areaId === form.areaId).map(topic => <option key={topic.id} value={topic.id}>Tema {topic.topic}</option>)}</select></label>
      <p className="hint"><CircleHelp size={18} /> El examen tiene {exam.questionCount} preguntas.</p>
      <div className="actions"><button className="button secondary" type="button"
        onClick={() => form.go(form.result ? 'result' : 'profile')}>Volver</button><button className="button primary">Ir a mis respuestas <ArrowRight size={17} /></button></div>
    </form>}
    {form.step === 'answers' && <AnswerSheet answers={form.answers} alternatives={exam.alternatives} automaticCredit={automaticCredit}
      onAnswer={form.updateAnswer} onBack={() => form.go('setup')} onReview={() => setReviewing(true)} />}
    {form.step === 'result' && form.result && <StudentResult result={form.result} onEdit={() => form.go('answers')} />}
    {reviewing && <Modal title="Revisa antes de enviar" busy={form.busy} onClose={() => setReviewing(false)}>
      <p>Marcaste <strong>{marked} de {exam.questionCount}</strong> preguntas.
        {marked < exam.questionCount ? ' Las restantes se enviarán como respuestas en blanco.' : ' Todas tienen una alternativa marcada.'}</p>
      {automaticCredit && <p className="muted">Las preguntas con crédito automático cuentan como correctas aunque las dejes sin marcar.</p>}
      {form.result && <p className="muted">Al confirmar, el nuevo puntaje reemplazará tu resultado anterior.</p>}
      <ErrorMessage text={form.error} />
      <div className="actions">
        <button className="button secondary" type="button" disabled={form.busy} onClick={() => setReviewing(false)}>Seguir revisando</button>
        {form.conflict ? <button className="button primary" type="button" disabled={form.busy}
          onClick={() => { setReviewing(false); void form.lookup() }}>Volver a consultar</button> :
          <button className="button primary" type="button" disabled={form.busy || form.waiting}
            onClick={() => { void form.submit().then(saved => { if (saved) setReviewing(false) }) }}>
            {form.busy ? 'Calculando…' : form.waiting ? 'Espera un momento…' : form.retry ? 'Reintentar envío' : 'Obtener resultado'}</button>}
      </div>
    </Modal>}
  </article>
}
