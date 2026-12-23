import { useRef, useState, type ReactNode } from 'react'
import { ArrowDown, X } from 'lucide-react'

// A native dialog: it traps focus, closes on Escape and returns focus to the button by itself.
export function Details({ title, label, className, children }: { title: string; label: ReactNode; className?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [more, setMore] = useState(false)
  const measure = () => {
    const box = dialog.current
    if (box) setMore(box.scrollHeight - box.scrollTop - box.clientHeight > 24)
  }
  const open = () => {
    dialog.current?.showModal()
    dialog.current?.scrollTo({ top: 0, behavior: 'instant' })
    measure()
  }
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={open}>{label}</button>
      <dialog ref={dialog} className="details" aria-label={title} onScroll={measure} onClick={event => { if (event.target === dialog.current) dialog.current?.close() }}>
        <div>
          <header>
            <h2>{title}</h2>
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><X size={22} aria-hidden="true" /></button>
          </header>
          {children}
        </div>
        <p className="details-more" data-show={more} aria-hidden="true"><span>Scroll for more<ArrowDown size={16} /></span></p>
      </dialog>
    </>
  )
}
