import { ArrowDown, ArrowRight, BookOpen, Check, ChevronDown, FileText, Fingerprint, ListChecks } from 'lucide-react'
import { Link } from 'react-router'
import { studentApi } from '../api/student'
import { ErrorMessage } from '../shared/Feedback'
import { useResource } from '../shared/useResource'

const marked = ['B', 'D', 'A', 'E', 'C']
const steps = [
  { Icon: Fingerprint, title: 'Identifícate con tu DNI', detail: 'Selecciona el examen que rendiste e ingresa tu DNI.' },
  { Icon: ListChecks, title: 'Marca tus alternativas', detail: 'Elige tu área y tema. Usa tu copia del examen para registrar las respuestas.' },
  { Icon: Check, title: 'Obtén tu puntaje', detail: 'Revisa el resultado y el número de aciertos, errores y respuestas en blanco.' },
]
const questions = [
  { title: '¿Puedo volver a ver mi resultado?', detail: 'Sí. Abre el mismo examen e ingresa otra vez tu DNI.' },
  { title: '¿Qué hago con las preguntas que dejé en blanco?', detail: 'Déjalas sin marcar en el portal. Antes de enviar, podrás revisar cuántas quedaron en blanco.' },
]

function AnswerIllustration() {
  return <div className="welcome-illustration" aria-hidden="true">
    <div className="answer-illustration">
      <div className="sample-title"><FileText size={23} /><div><strong>Hoja de respuestas</strong><small>Marca una alternativa por pregunta</small></div></div>
      <div className="sample-grid">
        <div className="sample-row sample-head"><span>P.</span>{[...'ABCDE'].map(letter => <span key={letter}>{letter}</span>)}</div>
        {marked.map((mark, index) => <div className="sample-row" key={mark}><span>{String(index + 1).padStart(2, '0')}</span>
          {[...'ABCDE'].map(letter => <span className={letter === mark ? 'selected' : 'unmarked'} key={letter}>
            {letter === mark && <Check size={14} strokeWidth={3} />}
          </span>)}
        </div>)}
      </div>
    </div>
    <div className="sample-review"><span><Check size={18} /></span><strong>Listo para revisar</strong></div>
  </div>
}

export function HomePage() {
  const exams = useResource(studentApi.exams)

  return <>
    <section className="welcome" aria-labelledby="bienvenida">
      <div className="welcome-copy">
        <p className="section-kicker"><span /> Evaluaciones de admisión</p>
        <h1 id="bienvenida">Consulta tu puntaje de admisión</h1>
        <p className="welcome-description">Elige el examen que rendiste, marca las alternativas de tu copia y revisa tu resultado en el portal.</p>
        <a href="#examenes" className="button welcome-action">Ver exámenes disponibles <ArrowDown size={18} aria-hidden /></a>
      </div>
      <AnswerIllustration />
    </section>

    <section id="examenes" className="available-section" aria-labelledby="titulo-examenes">
      <div className="home-section-heading">
        <div><h2 id="titulo-examenes">Exámenes disponibles</h2>
          <p className="muted">Selecciona tu examen para empezar o para volver a ver tu puntaje.</p></div>
      </div>
      <ErrorMessage text={exams.error} />
      {exams.error && <button className="button secondary" onClick={exams.reload}>Volver a cargar</button>}
      {exams.pending && <p className="loading" role="status">Cargando exámenes…</p>}
      {exams.data?.length === 0 && <div className="surface empty"><BookOpen size={25} aria-hidden /><strong>Por ahora no hay exámenes abiertos</strong>
        <p>Cuando se habilite la consulta, encontrarás tu examen aquí.</p></div>}
      <div className="exam-grid">{exams.data?.map(exam => <Link className="exam-tile surface" to={'/consulta/' + exam.id} key={exam.id}>
        <span className="step-icon"><FileText size={22} aria-hidden /></span>
        <span className="exam-tile-text"><strong>{exam.title}</strong><small>{exam.questionCount} {exam.questionCount === 1 ? 'pregunta' : 'preguntas'}</small></span>
        <span className="exam-tile-action">Consultar <ArrowRight size={18} aria-hidden /></span>
      </Link>)}</div>
    </section>

    <section className="home-process" aria-labelledby="titulo-proceso">
      <div className="home-section-heading"><h2 id="titulo-proceso">Cómo consultar tu resultado</h2></div>
      <ol className="how-it-works">
        {steps.map(({ Icon, title, detail }, index) => <li className="surface" key={title}>
          <span className="step-icon"><Icon size={21} aria-hidden /></span>
          <div><h3><span>{index + 1}.</span> {title}</h3><p>{detail}</p></div>
        </li>)}
      </ol>
    </section>

    <section className="home-help" aria-labelledby="titulo-ayuda">
      <h2 id="titulo-ayuda">Preguntas frecuentes</h2>
      <div className="home-questions">
        {questions.map(({ title, detail }) => <details key={title}>
          <summary>{title} <ChevronDown size={17} aria-hidden /></summary>
          <p className="muted">{detail}</p>
        </details>)}
      </div>
    </section>
  </>
}
