import { ArrowRight, Plus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { adminApi } from '../api/admin'
import type { ExamStatus } from '../api/models'
import { ErrorMessage, Pagination } from '../shared/Feedback'
import { date } from '../shared/format'
import { useDebounced, useResource } from '../shared/useResource'
import { ExamEditor } from './ExamEditor'

export const statuses = { DRAFT: 'Borrador', OPEN: 'Habilitado', CLOSED: 'Cerrado' } as const

export function ExamList() {
  const navigate = useNavigate()
  const [create, setCreate] = useState(false)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ExamStatus | ''>('')
  const [page, setPage] = useState(0)
  const settled = useDebounced(search)
  const load = useCallback(() => adminApi.exams({ search: settled, status: status || undefined, page }), [settled, status, page])
  const exams = useResource(load)
  return <>
    <header className="admin-page-heading"><div><h1>Exámenes</h1><p>Configura convocatorias, carga sus claves y habilita la consulta.</p></div>
      <button className="button primary" onClick={() => setCreate(true)}><Plus size={18} /> Nuevo examen</button></header>
    <section className="surface data-panel">
      <div className="filters"><label className="field"><span>Buscar examen</span><input type="search" placeholder="Nombre del examen"
        value={search} onChange={event => { setSearch(event.target.value); setPage(0) }} /></label>
        <label className="field"><span>Estado</span><select aria-label="Estado" value={status} onChange={event => { setStatus(event.target.value as ExamStatus | ''); setPage(0) }}>
          <option value="">Todos los estados</option>{Object.entries(statuses).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
        </select></label></div>
      <ErrorMessage text={exams.error} />
      {exams.pending && <p className="loading" role="status">Cargando exámenes…</p>}
      {!exams.pending && exams.data && <>
        <div className="table-wrap"><table aria-label="Listado de exámenes"><thead><tr><th>Examen</th><th>Estado</th><th>Preguntas</th><th>Apertura</th><th>Acción</th></tr></thead>
          <tbody>{exams.data.items.map(exam => <tr key={exam.id}><td><strong>{exam.title}</strong></td>
            <td><span className={'badge ' + exam.status.toLowerCase()}>{statuses[exam.status]}</span></td>
            <td>{exam.questionCount}</td><td>{exam.opensAt ? date.format(new Date(exam.opensAt)) : 'Sin fecha programada'}</td>
            <td><Link className="inline-link" to={'/admin/examenes/' + exam.id}>Gestionar <ArrowRight size={15} /></Link></td></tr>)}
            {exams.data.items.length === 0 && <tr><td colSpan={5} className="table-empty">No hay exámenes con estos filtros.</td></tr>}</tbody></table></div>
        <Pagination {...exams.data} onPage={setPage} />
      </>}
    </section>
    {create && <ExamEditor onClose={() => setCreate(false)} onSaved={result => {
      setCreate(false)
      void navigate('/admin/examenes/' + result.exam.id)
    }} />}
  </>
}
