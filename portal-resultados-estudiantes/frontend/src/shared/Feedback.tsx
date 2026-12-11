import { AlertCircle, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

export function ErrorMessage({ text }: { text: string | null }) {
  return text && <p className="error" role="alert"><AlertCircle size={18} aria-hidden />{text}</p>
}

export function Modal({ title, children, onClose, busy = false }: {
  title: string; children: ReactNode; onClose: () => void; busy?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])
  return <dialog ref={dialog} className="modal" aria-labelledby="modal-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <header className="modal-header">
      <h2 id="modal-title">{title}</h2>
      <button className="icon-button" type="button" aria-label="Cerrar ventana" disabled={busy} onClick={onClose}><X size={20} /></button>
    </header>
    <div className="modal-body">{children}</div>
  </dialog>
}

export function Pagination({ total, page, size, onPage }: { total: number; page: number; size: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size))
  return <nav className="pagination" aria-label="Paginación de resultados">
    <span>{total} {total === 1 ? 'registro' : 'registros'} · Página {page + 1} de {pages}</span>
    <button type="button" className="icon-button" aria-label="Página anterior" disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft size={20} /></button>
    <button type="button" className="icon-button" aria-label="Página siguiente" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={20} /></button>
  </nav>
}
