import { Link, Outlet, useLocation } from 'react-router'

export function Brand({ to = '/' }: { to?: string }) {
  return <Link to={to} className="brand"><img src="/portal.svg" width="40" height="40" alt="" />
    <span>Portal de resultados<small>Admisión</small></span></Link>
}

export function StudentShell() {
  const { pathname } = useLocation()
  return <div className="student-shell">
    <a className="skip-link" href="#contenido">Saltar al contenido</a>
    <header className="site-header"><div className="site-width header-inner">
      <Brand />
      {pathname === '/' && <a className="header-link" href="#examenes">Exámenes disponibles</a>}
    </div></header>
    <main id="contenido" className="site-width student-main"><Outlet /></main>
    <footer className="site-footer"><div className="site-width footer-inner"><span>Portal de resultados · Admisión</span>
      <span>Consulta basada en las respuestas que ingresas.</span></div></footer>
  </div>
}
