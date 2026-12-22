import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, useTransform } from 'framer-motion'
import { track } from '@vercel/analytics'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { education, personalInfo, skills } from '@/data/portfolio-data'
import { preloadPhoneView, type View } from '@/lib/view'
import { ChessPuzzle } from './ChessPuzzle'
import { Tags } from './lists'
import { Drift, Rise, Statement } from './motion'
import { useProgress, useStill } from './scroll'
import { Opening } from './Opening'
import { Projects } from './Projects'
import { Sequence } from './Sequence'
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
      <motion.img src="/images/chess.webp" alt="A white rook facing a black king behind its pawns" width="2000" height="1250" loading="lazy" decoding="async" style={still ? undefined : { y, scale }} />
    </div>
  )
}

function Closing() {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLElement>(['start end', 'end end'])
  const glowY = useTransform(progress, [0, 1], ['55%', '0%'])
  const titleX = useTransform(progress, [0, 1], ['22vw', '0vw'])
  const phoneY = useTransform(progress, [0, 1], ['50%', '0%'])
  const phoneTurn = useTransform(progress, [0, 1], [0.35, 1])
  return (
    <footer ref={ref} id="contact" className="closing" aria-labelledby="contact-title">
      <motion.div className="dusk" style={still ? undefined : { y: glowY }} aria-hidden="true" />
      <motion.div className="closing-phone" style={still ? undefined : { y: phoneY }}>
        <Sequence name="turn" count={48} width={1100} height={1400} progress={phoneTurn} still={still ? 47 : undefined} />
      </motion.div>
      <div className="site-wrap">
        <motion.h2 id="contact-title" style={still ? undefined : { x: titleX }}>Say hello</motion.h2>
        <p>Got a role, a project or a chess rematch in mind? Write to me at <a href={`mailto:${personalInfo.email}`}>{personalInfo.email}</a>.</p>
        <div className="site-actions">
          <a className="site-btn site-btn-main" href={`mailto:${personalInfo.email}`} onClick={() => track('contact_click', { label: 'Email' })}>Write an email<ArrowUpRight size={18} aria-hidden="true" /></a>
          <CopyEmail />
        </div>
        <div className="closing-links">
          <p>{personalInfo.name} Singh, {personalInfo.location}</p>
          <nav aria-label="Elsewhere">
            {socials.slice(0, 3).map(({ label, href }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" onClick={() => track('contact_click', { label })}>{label}</a>)}
            <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" onClick={() => track('resume_view')}>Resume</a>
          </nav>
        </div>
      </div>
    </footer>
  )
}

export default function PortfolioSite({ onViewChange }: { onViewChange: (view: View) => void }) {
  const [study] = education

  // The phone layouts lock the page; this one scrolls.
  useLayoutEffect(() => {
    document.documentElement.dataset.view = 'site'
    return () => { delete document.documentElement.dataset.view }
  }, [])
  // The page renders after the browser has already looked for the link's target.
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return (
    <div className="site">
      <SiteHeader view="site" onViewChange={onViewChange} />
      <main id="top" tabIndex={-1}>
        <Opening onOpenPhone={() => onViewChange('phone')} onPhoneIntent={preloadPhoneView} />
        <Work />
        <Projects />
        <section id="about" className="site-section" aria-labelledby="about-title">
          <div className="site-wrap">
            <h2 id="about-title"><Rise>A bit about me</Rise></h2>
            <Statement>I’ve been making apps for more than three years, in React Native, Flutter, and native Android and iOS. I like the kind that help a business and make people’s lives better.</Statement>
          </div>
          <ChessBand />
          <div className="site-wrap about">
            <Drift by={36} className="about-facts">
              <h3>What I work with</h3>
              <Tags items={skills.map(skill => skill.name)} />
              <h3>Where I studied</h3>
              <p>{study.institution}. {study.degree}, {study.duration.replace(' - ', ' to ')}, with a {study.achievements?.[0].replace(':', ' of').replace(' / 10.0', ' out of\u00a010')}.</p>
            </Drift>
            <div className="about-chess">
              <h3>I also play chess. Your move.</h3>
              <ChessPuzzle />
            </div>
          </div>
        </section>
      </main>
      <Closing />
    </div>
  )
}
