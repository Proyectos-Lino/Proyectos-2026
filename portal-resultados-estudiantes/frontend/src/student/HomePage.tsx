import { ArrowRight, ClipboardCheck, FileText, Fingerprint, ListChecks } from 'lucide-react'
import { Link } from 'react-router'
import { studentApi } from '../api/student'
import { ErrorMessage } from '../shared/Feedback'
import { useResource } from '../shared/useResource'

const examples = [{ number: '01', mark: 'B' }, { number: '02', mark: 'D' }, { number: '03', mark: 'A' }]
const steps = [
  { Icon: Fingerprint, title: 'Identifícate', text: 'Ten tu DNI a la mano.' },
  { Icon: ListChecks, title: 'Marca tus respuestas', text: 'Usa tu copia del examen.' },
  { Icon: ClipboardCheck, title: 'Revisa tu resultado', text: 'Consulta tu puntaje al instante.' },
]

export function HomePage() {
  const exams = useResource(studentApi.exams)
  return <>
    <section className="welcome" aria-labelledby="bienvenida">
      <div className="welcome-copy">
        <h1 id="bienvenida">¿Cómo te fue en<br className="desktop-break" /> tu examen?</h1>
        <p>Ingresa las alternativas que marcaste en tu examen de admisión y descubre tu puntaje.</p>
        <a href="#examenes" className="button primary">Consultar mi puntaje <ArrowRight size={18} aria-hidden /></a>
      </div>
      <div className="welcome-illustration" aria-hidden="true">
        <div className="orbit orbit-one" /><div className="orbit orbit-two" />
        <div className="sample-sheet">
          <div className="sample-title"><span><FileText size={20} /></span><strong>Hoja de respuestas</strong></div>
          {examples.map(({ number, mark }) => <div className="sample-row" key={number}><small>{number}</small>
            {'ABCD'.split('').map(letter => <span key={letter} className={letter === mark ? 'marked' : ''}>{letter}</span>)}</div>)}
        </div>
        <div className="sample-result"><ClipboardCheck size={22} /><span>Tu puntaje</span><strong>16.4</strong></div>
      </div>
    </section>
    <section className="how-it-works" aria-label="Cómo consultar el puntaje">
      {steps.map(({ Icon, title, text }) => <div key={title}><span className="step-icon"><Icon size={21} aria-hidden /></span>
        <div><strong>{title}</strong><p>{text}</p></div></div>)}
    </section>
    <section id="examenes" className="available-section">
      <h2>Exámenes disponibles</h2>
      <p className="muted">Elige el examen que rendiste para comenzar o volver a consultar tu resultado.</p>
      <ErrorMessage text={exams.error} />
      {exams.error && <button className="button secondary" onClick={exams.reload}>Volver a cargar</button>}
      {exams.pending && <p className="loading" role="status">Cargando exámenes…</p>}
      {exams.data?.length === 0 && <div className="surface empty"><FileText size={25} aria-hidden /><strong>Por ahora no hay exámenes abiertos</strong>
        <p>Cuando se habilite la consulta, encontrarás tu examen aquí.</p></div>}
      <div className="exam-grid">{exams.data?.map(exam => <Link className="exam-tile surface" to={'/consulta/' + exam.id} key={exam.id}>
        <span className="step-icon"><FileText size={21} aria-hidden /></span>
        <span><strong>{exam.title}</strong><small>{exam.questionCount} preguntas</small></span><ArrowRight size={20} aria-hidden />
      </Link>)}</div>
    </section>
  </>
}
