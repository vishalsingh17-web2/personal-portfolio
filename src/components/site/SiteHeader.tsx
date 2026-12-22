import { Monitor, Smartphone } from 'lucide-react'
import { personalInfo } from '@/data/portfolio-data'
import { preloadPhoneView, type View } from '@/lib/view'
import './chrome.css'

const views = [
  { id: 'site', label: 'Desktop', icon: Monitor },
  { id: 'phone', label: 'Mobile', icon: Smartphone },
] as const

const links = ['Work', 'Projects', 'About', 'Contact']

// Shared by both desktop-size views, so the switch never moves when it is used.
export function SiteHeader({ view, onViewChange }: { view: View; onViewChange: (view: View) => void }) {
  return (
    <header className="site-nav" data-view={view}>
      <div className="site-wrap">
        {view === 'site' && <a className="skip-link" href="#top">Skip to content</a>}
        <a className="site-logo" href={view === 'site' ? '#top' : '/'} aria-label={`${personalInfo.name}, home`}>
          {personalInfo.name}<span>.</span>
        </a>
        {view === 'site' && (
          <nav aria-label="Sections">
            {links.map(link => <a key={link} href={`#${link.toLowerCase()}`}>{link}</a>)}
          </nav>
        )}
        <div className="view-switch" role="group" aria-label="Choose a view">
          <span className="view-switch-thumb" aria-hidden="true" />
          {views.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={view === id} onPointerEnter={preloadPhoneView} onClick={() => onViewChange(id)}>
              <Icon size={16} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}
