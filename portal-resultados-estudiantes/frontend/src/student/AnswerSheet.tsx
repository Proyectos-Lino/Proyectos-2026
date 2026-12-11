import { ChevronLeft, ChevronRight, ListChecks, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { blank } from '../shared/format'

const pageSize = 10

export function AnswerSheet({ answers, alternatives, automaticCredit, onAnswer, onReview, onBack }: {
  answers: string; alternatives: string; automaticCredit: boolean; onAnswer: (index: number, value: string) => void
  onReview: () => void; onBack: () => void
}) {
  const [page, setPage] = useState(0)
  const section = useRef<HTMLHeadingElement>(null)
  const totalPages = Math.ceil(answers.length / pageSize)
  const from = page * pageSize
  const to = Math.min(from + pageSize, answers.length)
  const done = [...answers].filter(answer => answer !== blank).length

  function changePage(next: number) {
    setPage(next)
    section.current?.focus()
  }

  return <div className="sheet-layout">
    <section className="surface answer-sheet">
      <header className="sheet-header">
        <div><h2 ref={section} tabIndex={-1}>Preguntas {from + 1}–{to}</h2>
          <p className="muted">{automaticCredit ? 'Deja sin marcar las preguntas que respondiste en blanco. Las que dan crédito automático cuentan como correctas.' :
            'Una pregunta sin alternativa se contará como respuesta en blanco.'}</p></div>
        <label className="page-select"><span>Ir a</span><select aria-label="Ir a" value={page} onChange={event => changePage(Number(event.target.value))}>
          {Array.from({ length: totalPages }, (_, index) => <option key={index} value={index}>
            {index * pageSize + 1}–{Math.min((index + 1) * pageSize, answers.length)}</option>)}
        </select></label>
      </header>
      <div className="question-list">{answers.slice(from, to).split('').map((answer, offset) => {
        const index = from + offset
        return <div className="question-row" key={index}>
          <span className="question-number" aria-hidden>{String(index + 1).padStart(2, '0')}</span>
          <div className="bubbles" role="group" aria-label={'Pregunta ' + (index + 1)}>
            {[...alternatives].map(letter => <button type="button" key={letter} className="bubble"
              aria-label={'Alternativa ' + letter} aria-pressed={answer === letter}
              onClick={() => onAnswer(index, answer === letter ? blank : letter)}>{letter}</button>)}
          </div>
          {answer !== blank && <button type="button" className="icon-button clear-answer" title="Dejar en blanco"
            aria-label={'Dejar pregunta ' + (index + 1) + ' en blanco'} onClick={() => onAnswer(index, blank)}><RotateCcw size={15} /></button>}
        </div>
      })}</div>
      <nav className="sheet-pages" aria-label="Bloques de preguntas">
        <button className="button secondary" type="button" disabled={page === 0} onClick={() => changePage(page - 1)}><ChevronLeft size={17} /> Anterior</button>
        <span>{page + 1} de {totalPages}</span>
        <button className="button secondary" type="button" disabled={page + 1 === totalPages} onClick={() => changePage(page + 1)}>Siguiente <ChevronRight size={17} /></button>
      </nav>
    </section>
    <aside className="surface sheet-summary">
      <span className="step-icon"><ListChecks size={21} aria-hidden /></span>
      <h2>Tu avance</h2>
      <div className="progress-count"><strong>{done}</strong><span> de {answers.length} marcadas</span></div>
      <progress value={done} max={answers.length} aria-label="Preguntas marcadas" />
      <p className="muted">{answers.length - done} sin marcar</p>
      <button className="button primary" type="button" onClick={onReview}>Revisar y obtener resultado</button>
      <button className="button text-button" type="button" onClick={onBack}>Cambiar tema</button>
    </aside>
  </div>
}
