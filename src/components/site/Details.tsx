import { useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

// A native dialog: it traps focus, closes on Escape and returns focus to the button by itself.
export function Details({ title, label, className, children }: { title: string; label: ReactNode; className?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>{label}</button>
      <dialog ref={dialog} className="details" aria-label={title} onClick={event => { if (event.target === dialog.current) dialog.current?.close() }}>
        <div>
          <header>
            <h2>{title}</h2>
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><X size={22} aria-hidden="true" /></button>
          </header>
          {children}
        </div>
      </dialog>
    </>
  )
}
