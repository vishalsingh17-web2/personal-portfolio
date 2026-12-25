import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, useTransform } from 'framer-motion'
import { track } from '@vercel/analytics'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { education, personalInfo, skillGroups } from '@/data/portfolio-data'
import { readScreen, sectionOf, siteTitle, type Screen } from '@/lib/route'
import { preloadPhoneView, type View } from '@/lib/view'
import { ChessPuzzle } from './ChessPuzzle'
import { Tags } from './lists'
import { Drift, Rise, Statement } from './motion'
import { useProgress, useStill } from './scroll'
import { Opening } from './Opening'
import { Projects } from './Projects'
import { ResumeLinks } from './ResumeLinks'
import { SiteHeader } from './SiteHeader'
import { socials } from './socials'
import { Work } from './Work'
import './site.css'

function CopyEmail() {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(personalInfo.email)
      setState('copied')
      track('email_copy')
    } catch { setState('failed') }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2500)
  }
  return (
    <>
      <button type="button" className="site-btn site-btn-plain" onClick={() => void copy()}>
        {state === 'copied' ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}Copy address
      </button>
      <span role="status">{state === 'copied' ? 'Copied' : state === 'failed' ? `Could not copy. It is ${personalInfo.email}` : ''}</span>
    </>
  )
}

function ChessBand() {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLDivElement>(['start end', 'end start'])
  const y = useTransform(progress, [0, 1], ['-14%', '14%'])
  const scale = useTransform(progress, [0, 1], [1.24, 1.12])
  return (
    <div ref={ref} className="chess-band">
      <picture>
        <source srcSet="/images/chess.avif" type="image/avif" />
        <motion.img src="/images/chess.webp" alt="A white rook facing a black king behind its pawns" width="2000" height="1250" loading="lazy" decoding="async" style={still ? undefined : { y, scale }} />
      </picture>
    </div>
  )
}

// The card-white end sheet slides up over the page.
function Closing() {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLElement>(['start end', 'end end'])
  const titleX = useTransform(progress, [0, 1], ['30vw', '0vw'])
  const boardY = useTransform(progress, [0, 1], ['0%', '-16%'])
  return (
    <footer ref={ref} id="contact" className="closing" aria-labelledby="contact-title">
      <motion.div className="board" style={still ? undefined : { y: boardY }} aria-hidden="true" />
      <div className="site-wrap">
        <motion.h2 id="contact-title" style={still ? undefined : { x: titleX }}>Say hello</motion.h2>
        <p>Got a role, a project or a chess rematch in mind? Write to me at <a href={`mailto:${personalInfo.email}`}>{personalInfo.email}</a>.</p>
        <div className="site-actions">
          <a className="site-btn site-btn-main" href={`mailto:${personalInfo.email}`} onClick={() => track('contact_click', { label: 'Email' })}>Write an email<ArrowUpRight size={18} aria-hidden="true" /></a>
          <CopyEmail />
        </div>
        <p className="closing-replies">{personalInfo.replies}.</p>
        <div className="closing-links">
          <div className="closing-resume"><ResumeLinks /></div>
          <nav aria-label="Elsewhere">
            {socials.slice(0, 4).map(({ label, href }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" onClick={() => track('contact_click', { label })}>{label}</a>)}
          </nav>
        </div>
      </div>
    </footer>
  )
}

export default function PortfolioSite({ onViewChange }: { onViewChange: (view: View, screen?: Screen) => void }) {
  const [study] = education

  // The phone layouts lock the page; this one scrolls.
  useLayoutEffect(() => {
    document.documentElement.dataset.view = 'site'
    return () => { delete document.documentElement.dataset.view }
  }, [])
  // The page renders after the browser has already looked for the link's target.
  useEffect(() => {
    // A link to a phone screen, such as /projects, opens the matching section here.
    if (readScreen() !== 'home') {
      window.history.replaceState({}, '', `/${window.location.search}#${sectionOf[readScreen()]}`)
      document.title = siteTitle
    }
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return (
    <div className="site">
      <SiteHeader view="site" onViewChange={onViewChange} />
      <main id="top" tabIndex={-1}>
        <Opening onOpenPhone={screen => onViewChange('phone', screen)} onPhoneIntent={preloadPhoneView} />
        <Work />
        <Projects />
        <section id="about" className="site-section" aria-labelledby="about-title">
          <div className="site-wrap">
            <h2 id="about-title"><Rise>A bit about me</Rise></h2>
            <Statement>{personalInfo.bio.join(' ')}</Statement>
          </div>
          <ChessBand />
          <div className="site-wrap about">
            <Drift by={36} className="about-facts">
              <img className="about-photo" src="/images/vishal.jpg" alt={personalInfo.name} width="440" height="440" loading="lazy" />
              <h3>What I work with</h3>
              <dl className="about-skills">{skillGroups.map(group => <div key={group.label}><dt>{group.label}</dt><dd><Tags items={group.items} /></dd></div>)}</dl>
              <h3>Where I studied</h3>
              <p>{study.institution}. {study.degree}, {study.duration}, with a GPA of {study.gpa.replace(' / ', ' out of\u00a0')}.</p>
            </Drift>
            <div className="about-chess">
              <h3>And one for fun: a chess puzzle</h3>
              <p>I play chess when I’m not working. This one takes a single move. Press the piece, then the square.</p>
              <ChessPuzzle />
            </div>
          </div>
        </section>
      </main>
      <Closing />
    </div>
  )
}
