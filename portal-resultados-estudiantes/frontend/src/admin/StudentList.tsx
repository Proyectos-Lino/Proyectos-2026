import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { adminApi } from '../api/admin'
import { ErrorMessage, Pagination } from '../shared/Feedback'
import { date, score } from '../shared/format'
import { useDebounced, useResource } from '../shared/useResource'

const examsList = () => adminApi.exams({ size: 100 })

export function StudentList() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const numeric = Number(params.get('exam'))
  const exam = Number.isSafeInteger(numeric) && numeric > 0 ? numeric : undefined
  const settled = useDebounced(search)
  const exams = useResource(examsList)
  const load = useCallback(() => adminApi.students({ search: settled, exam, page }), [settled, exam, page])
  const students = useResource(load)
  return <>
    <header className="admin-page-heading"><div><h1>Estudiantes</h1>
      <p>Consulta los datos registrados y el resultado vigente de cada estudiante por examen.</p></div></header>
    <section className="surface data-panel">
      <div className="filters">
        <label className="field"><span>Buscar estudiante</span><input type="search" placeholder="DNI, nombre, correo o carrera"
          value={search} onChange={event => { setSearch(event.target.value); setPage(0) }} /></label>
        <label className="field"><span>Examen</span><select aria-label="Examen" value={exam ?? ''} onChange={event => {
          setPage(0)
          setParams(event.target.value ? { exam: event.target.value } : {})
        }}><option value="">Todos los exámenes</option>
          {exam && !exams.data?.items.some(item => item.id === exam) && <option value={exam}>Examen seleccionado</option>}
          {exams.data?.items.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      </div>
      <ErrorMessage text={students.error} />
      {students.pending && <p className="loading" role="status">Cargando estudiantes…</p>}
      {!students.pending && students.data && <>
        <div className="table-wrap"><table aria-label="Resultados por estudiante"><thead><tr><th>Estudiante</th><th>DNI</th><th>Contacto</th><th>Carrera</th><th>Examen</th>
          <th>Puntaje</th><th>Nota oficial</th><th>Última consulta</th></tr></thead>
          <tbody>{students.data.items.map(student => <tr key={student.examId + ':' + student.dni}>
            <td><strong>{student.givenNames} {student.familyNames}</strong></td><td>{student.dni}</td>
            <td><span>{student.email}</span><small>{student.phone}</small></td><td>{student.career}</td>
            <td>{student.exam}<small>{[student.area, 'Tema ' + student.topic].filter(Boolean).join(' · ')}</small></td>
            <td>{score.format(student.originalScore)}</td>
            <td>{student.officialScore === null ? '—' : score.format(student.officialScore)}</td>
            <td>{date.format(new Date(student.updatedAt))}</td>
          </tr>)}
          {students.data.items.length === 0 && <tr><td className="table-empty" colSpan={8}>No hay consultas completadas con estos filtros.</td></tr>}
          </tbody></table></div>
        <Pagination {...students.data} onPage={setPage} />
      </>}
    </section>
  </>
}
