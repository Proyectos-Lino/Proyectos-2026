import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import '@fontsource-variable/dm-sans'
import '@fontsource/instrument-serif/latin-400.css'
import './styles/base.css'
import './styles/student.css'
import { HomePage } from './student/HomePage'
import { ConsultationPage } from './student/ConsultationPage'
import { StudentShell } from './student/StudentShell'

const Admin = lazy(() => import('./admin/AdminApp'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<StudentShell />}>
          <Route index element={<HomePage />} />
          <Route path="consulta/:id" element={<ConsultationPage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
        <Route path="admin/*" element={<Suspense fallback={<p className="loading">Cargando administración…</p>}><Admin /></Suspense>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
