import { BookOpen, LayoutDashboard, LogOut, Users } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router'
import { adminApi } from '../api/admin'
import { message } from '../api/client'
import { ErrorMessage } from '../shared/Feedback'
import { useResource } from '../shared/useResource'
import { Brand } from '../student/StudentShell'
import { ExamList } from './ExamList'
import { ExamDetail } from './ExamDetail'
import { StudentList } from './StudentList'
import '../styles/admin.css'

export default function AdminApp() {
  const session = useResource(adminApi.session)
  const [error, setError] = useState<string | null>(null)
  if (!session.data && session.pending) return <p className="loading" role="status">Comprobando sesión…</p>
  if (!session.data) return <AdminLogin onSignedIn={session.reload} />
  return <div className="admin-shell">
    <a className="skip-link" href="#administracion">Saltar al contenido</a>
    <header className="site-header"><div className="site-width header-inner"><Brand />
      <button className="button secondary" onClick={() => {
        setError(null)
        void adminApi.logout().then(session.reload, cause => setError(message(cause)))
      }}><LogOut size={17} /> Cerrar sesión</button></div></header>
    <div className="site-width admin-layout">
      <aside className="admin-sidebar"><div className="sidebar-title"><LayoutDashboard size={17} /> Administración</div>
        <nav aria-label="Administración">
          <NavLink to="/admin/examenes"><BookOpen size={19} /> Exámenes</NavLink>
          <NavLink to="/admin/estudiantes"><Users size={19} /> Estudiantes</NavLink>
        </nav>
        <small>Sesión de {session.data.username}</small>
      </aside>
      <main className="admin-main" id="administracion"><ErrorMessage text={error} />
        <Routes>
          <Route index element={<Navigate to="/admin/examenes" replace />} />
          <Route path="examenes" element={<ExamList />} />
          <Route path="examenes/:id" element={<ExamDetail />} />
          <Route path="estudiantes" element={<StudentList />} />
          <Route path="*" element={<Navigate to="/admin/examenes" replace />} />
        </Routes>
      </main>
    </div>
  </div>
}

function AdminLogin({ onSignedIn }: { onSignedIn: () => void }) {
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return <main className="admin-login">
    <Brand />
    <form className="surface login-card" onSubmit={event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      setError(null)
      setWorking(true)
      void adminApi.login(String(fields.get('username')), String(fields.get('password')))
        .then(onSignedIn, cause => setError(message(cause))).finally(() => setWorking(false))
    }}>
      <h1>Acceso administrativo</h1>
      <p className="muted">Gestiona exámenes, claves y consultas de estudiantes.</p>
      <label className="field"><span>Usuario</span><input name="username" autoComplete="username" required maxLength={150} /></label>
      <label className="field"><span>Contraseña</span><input name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
      <ErrorMessage text={error} />
      <button className="button primary" disabled={working}>{working ? 'Ingresando…' : 'Iniciar sesión'}</button>
    </form>
  </main>
}
