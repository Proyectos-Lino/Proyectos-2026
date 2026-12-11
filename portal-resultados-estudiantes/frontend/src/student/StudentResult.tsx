import { ArrowRight, CheckCircle2, CircleMinus, PenLine, XCircle } from 'lucide-react'
import { Link } from 'react-router'
import type { Result } from '../api/models'
import { date, score } from '../shared/format'

export function StudentResult({ result, onEdit }: { result: Result; onEdit: () => void }) {
  const { points } = result
  return <section className="result-panel" aria-label="Detalle del resultado">
    <div className="result-banner">
      <span>{[result.area, 'Tema ' + result.topic].filter(Boolean).join(' · ')}</span>
      <div className="score-columns">
        {points.officialScore !== null && <div><span>Nota oficial</span><strong>{score.format(points.officialScore)}</strong></div>}
        <div><span>Puntaje original</span><strong>{score.format(points.originalScore)}</strong></div>
      </div>
    </div>
    <div className="stat-grid">
      <div className="surface"><CheckCircle2 size={22} /><strong>{points.correct}</strong><span>Correctas</span></div>
      <div className="surface"><XCircle size={22} /><strong>{points.wrong}</strong><span>Incorrectas</span></div>
      <div className="surface"><CircleMinus size={22} /><strong>{points.blank}</strong><span>En blanco</span></div>
    </div>
    {points.automaticCorrect > 0 && <p className="muted">
      {points.automaticCorrect === 1 ? 'Una pregunta se contó como correcta para todos.' :
        points.automaticCorrect + ' preguntas se contaron como correctas para todos.'}
    </p>}
    {points.omitted > 0 && <p className="muted">La clave deja fuera {points.omitted} {points.omitted === 1 ? 'pregunta' : 'preguntas'}.</p>}
    <p className="muted">Último cálculo: {date.format(new Date(result.updatedAt))}. Gracias por usar el portal.</p>
    <div className="actions"><button className="button secondary" onClick={onEdit}><PenLine size={16} /> Editar mis respuestas</button>
      <Link className="button primary" to="/">Ir al inicio <ArrowRight size={17} /></Link></div>
  </section>
}
