import { createContext, useContext, useState, useEffect, useRef, forwardRef, useImperativeHandle, type AnchorHTMLAttributes, type ReactNode } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { track } from '@vercel/analytics'
import {
  ChevronLeft, ChevronRight, MapPin, ExternalLink, Briefcase, FolderKanban,
  Mail, FileText, Github, Linkedin, Code2, Download, ArrowUpRight,
  GraduationCap, User, Copy, Check, ChevronDown,
} from 'lucide-react'
import { personalInfo, experiences, projects, skillGroups, education } from '@/data/portfolio-data'
import { XIcon } from '@/components/icons'
import { pathOf, readScreen, siteTitle, titleOf, type Screen } from '@/lib/route'
import { haptic } from '@/lib/utils'
import { EmphasizedText } from './EmphasizedText'
import { ExperienceCard } from './ExperienceCard'

// framed: drawn inside the showcase phone, which has a status bar. A real phone already has its own.
// from: the screen the visitor just left, so focus can follow them. Empty on arrival.
const Phone = createContext<{ framed: boolean; from?: Screen }>({ framed: false })

function StatusBar() {
  const [time, setTime] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <div className="ios-status" aria-hidden="true">
      <span>{time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false })}</span>
      <div className="ios-status-signals">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect y="8" width="3" height="4" rx=".6" /><rect x="5" y="5" width="3" height="7" rx=".6" />
          <rect x="10" y="2" width="3" height="10" rx=".6" /><rect x="15" width="3" height="12" rx=".6" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M1 3.5Q8-2 15 3.5M3.5 6Q8 2.5 12.5 6M6 8.5Q8 7 10 8.5" /><circle cx="8" cy="11" r=".8" fill="currentColor" stroke="none" />
        </svg>
        <span className="ios-battery"><span /></span>
      </div>
    </div>
  )
}

// A real link, so it can be followed without JavaScript, by search engines, or into a new tab. A plain press changes the screen in place.
function ScreenLink({ to, onOpen, ...props }: { to: Screen; onOpen: () => void } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const search = typeof window === 'undefined' ? '' : window.location.search
  return <a {...props} href={pathOf(to) + search} draggable={false} onClick={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    onOpen()
  }} />
}

const pageIllustrations: Record<string, string> = {
  'About Me': 'about',
  Experience: 'experience',
  Projects: 'projects',
  Resume: 'resume',
  Education: 'education',
  Contact: 'contact',
}

function ScreenLayout({ title, subtitle, onBack, heading = true, children }: {
  title: string; subtitle?: string; onBack?: () => void; heading?: boolean; children: ReactNode
}) {
  const [scrolled, setScrolled] = useState(false)
  const { framed, from } = useContext(Phone)
  const screen = useRef<HTMLElement>(null)
  // Changing screens removes the button that was pressed, so focus moves on: to the new heading, or back to the row it came from.
  useEffect(() => {
    if (from) screen.current?.querySelector<HTMLElement>(onBack ? 'h1' : `[data-screen="${from}"]`)?.focus({ preventScroll: !!onBack })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on arrival
  }, [])
  return (
    <section ref={screen} className="ios-screen" aria-label={title} data-page={title} data-framed={framed}>
      {framed && <StatusBar />}
      <nav className="ios-navigation" aria-label="Screen navigation" data-scrolled={scrolled && !!onBack}>
        {onBack && <ScreenLink to="home" className="ios-back" onOpen={onBack} aria-label={`Go back from ${title}`}><ChevronLeft size={25} strokeWidth={2.5} />Back</ScreenLink>}
        {onBack && <span className="ios-navigation-title" aria-hidden="true">{scrolled ? title : ''}</span>}
      </nav>
      <div className="ios-scroll" onScroll={event => setScrolled(event.currentTarget.scrollTop > 56)}>
        <div className="ios-content">
          {heading && <header className="ios-page-heading">
            <div className="ios-title-row"><h1 tabIndex={-1}>{title}</h1>{pageIllustrations[title] && <img src={`/illustrations/${pageIllustrations[title]}.svg`} className="ios-page-illustration" alt="" width="52" height="56" />}</div>
            {subtitle && <p>{subtitle}</p>}
          </header>}
          {children}
        </div>
      </div>
      {framed && <div className="ios-home-area" aria-hidden="true"><span /></div>}
    </section>
  )
}

function Group({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  return (
    <section className="ios-section">
      {title && <h2 className="ios-section-label">{title}</h2>}
      <div className="ios-group">{children}</div>
      {footer && <p className="ios-section-footer">{footer}</p>}
    </section>
  )
}

const menuItems = [
  { screen: 'experience', label: 'Experience', detail: 'My career so far', icon: Briefcase },
  { screen: 'projects', label: 'Projects', detail: 'Things I’ve built', icon: FolderKanban },
  { screen: 'resume', label: 'Resume', detail: 'View or download', icon: FileText },
  { screen: 'about', label: 'About Me', detail: 'Background & skills', icon: User },
  { screen: 'education', label: 'Education', detail: 'Academic background', icon: GraduationCap },
  { screen: 'contact', label: 'Contact', detail: 'Get in touch', icon: Mail },
] as const

function HomeScreen({ navigate }: { navigate: (screen: Screen) => void }) {
  const { framed } = useContext(Phone)
  return (
    <ScreenLayout title="Overview" heading={framed}>
      {!framed && <section className="ios-group ios-hero">
        <div className="ios-hero-top">
          <img src="/images/vishal.jpg" alt="" width="72" height="72" />
          <div><h1>{personalInfo.name}</h1><p className="ios-hero-title">{personalInfo.title}</p></div>
        </div>
        <p className="ios-hero-proof">{personalInfo.proof}</p>
        <p className="ios-hero-place"><MapPin size={14} aria-hidden="true" />{personalInfo.location}</p>
        <div className="ios-hero-actions">
          <ScreenLink to="experience" className="ios-primary-action" onOpen={() => navigate('experience')}><Briefcase size={18} aria-hidden="true" />See experience</ScreenLink>
          <a className="ios-secondary-action" href={personalInfo.resume} target="_blank" rel="noopener noreferrer" onClick={() => track('resume_view')}><FileText size={18} aria-hidden="true" />View resume</a>
          <ScreenLink to="contact" className="ios-secondary-action" onOpen={() => navigate('contact')}><Mail size={18} aria-hidden="true" />Contact</ScreenLink>
        </div>
      </section>}
      {['Work', 'More about me'].map((label, groupIndex) => (
        <Group title={label} key={label}>
          {menuItems.slice(groupIndex * 3, groupIndex * 3 + 3).map(item => (
            <ScreenLink key={item.screen} to={item.screen} data-screen={item.screen} className="ios-menu-row" data-featured={item.screen === 'experience' || item.screen === 'projects'} onOpen={() => navigate(item.screen)} aria-label={item.label}>
              <span className="ios-menu-icon"><item.icon size={19} strokeWidth={1.8} /></span>
              <span className="ios-menu-text"><span>{item.label}</span><small>{item.detail}</small></span>
              <ChevronRight size={17} className="ios-chevron" />
            </ScreenLink>
          ))}
        </Group>
      ))}
    </ScreenLayout>
  )
}

function AboutScreen({ onBack }: { onBack: () => void }) {
  return (
    <ScreenLayout title="About Me" onBack={onBack}>
      <Group title="Introduction">
        <div className="ios-prose ios-about">
          <img src="/images/vishal.jpg" alt={personalInfo.name} width="96" height="96" />
          {personalInfo.bio.map(sentence => <p key={sentence}>{sentence}</p>)}
        </div>
      </Group>
      <Group title="What I work with">
        {skillGroups.map(group => <div className="ios-detail-row" key={group.label}><h3>{group.label}</h3><p>{group.items.join(', ')}</p></div>)}
      </Group>
      <Group title="Beyond the screen"><p className="ios-prose">Chess, music, travel, and building side projects.</p></Group>
    </ScreenLayout>
  )
}

function Contributions({ items, emphasisLimit }: { items: string[]; emphasisLimit?: number }) {
  return <ul className="ios-contributions">{items.map(item => <li key={item}><EmphasizedText text={item} limit={emphasisLimit} /></li>)}</ul>
}

function MoreDetails({ label, children }: { label: string; children: ReactNode }) {
  return <details className="ios-disclosure"><summary>{label}<ChevronDown size={16} /></summary><div className="ios-disclosure-content">{children}</div></details>
}

function ExperienceScreen({ onBack }: { onBack: () => void }) {
  return (
    <ScreenLayout title="Experience" subtitle="Mobile apps, from an early internship to Best Buy." onBack={onBack}>
      <div className="ios-career-list">
        {experiences.map((exp, index) => <ExperienceCard key={exp.company} experience={exp} current={index === 0} />)}
      </div>
    </ScreenLayout>
  )
}

function ProjectsScreen({ onBack }: { onBack: () => void }) {
  return (
    <ScreenLayout title="Projects" subtitle="Three things I built outside work." onBack={onBack}>
      <div className="ios-projects">
        {projects.map(project => (
          <article className="ios-group ios-project" key={project.title}>
            <h2>{project.title}</h2>
            <p className="ios-project-meta">{[project.year, project.part].filter(Boolean).join(' · ')}</p>
            <dl className="ios-case">
              <dt>Problem</dt><dd>{project.problem}</dd>
              <dt>Approach</dt><dd>{project.approach}</dd>
              <dt>Outcome</dt><dd><EmphasizedText text={project.outcome} /></dd>
            </dl>
            {project.github && <a className="ios-project-link" href={project.github} target="_blank" rel="noopener noreferrer" onClick={() => track('project_link_click', { project: project.title, type: 'github' })}><Github size={18} aria-hidden="true" />View code<span className="sr-only"> for {project.title}</span><ArrowUpRight size={16} aria-hidden="true" /></a>}
            <MoreDetails label="What went into it">
              <Contributions items={project.highlights} />
              {project.note && <p className="ios-project-note">{project.note}</p>}
              <h3 className="ios-small-heading">Built with</h3><p className="ios-stack">{project.techStack.join(', ')}</p>
            </MoreDetails>
          </article>
        ))}
      </div>
    </ScreenLayout>
  )
}

function ResumeScreen({ onBack }: { onBack: () => void }) {
  return (
    <ScreenLayout title="Resume" subtitle="A clear overview of my background." onBack={onBack}>
      <div className="ios-resume-actions">
        <a href={personalInfo.resume} target="_blank" rel="noopener noreferrer" className="ios-primary-action" onClick={() => track('resume_view')}><FileText size={18} />View resume<ArrowUpRight size={16} /></a>
        <a href={personalInfo.resume} download={personalInfo.resumeFile} className="ios-secondary-action" onClick={() => track('resume_download')}><Download size={18} />Download PDF</a>
      </div>
      <Group title="Experience">
        {experiences.map(exp => <div className="ios-resume-row" key={exp.company}><h3>{exp.role}</h3><p>{exp.company}, {exp.type.toLowerCase()}</p><span>{exp.duration}</span></div>)}
      </Group>
      <Group title="Education">
        {education.map(edu => <div className="ios-resume-row" key={edu.degree}><h3>{edu.institution}</h3><p>{edu.degree}</p><span>{edu.duration}</span></div>)}
      </Group>
      <Group title="Core skills"><p className="ios-prose">{skillGroups.slice(0, 2).flatMap(group => group.items).join(', ')}</p></Group>
      <p className="ios-section-footer">Open the PDF for the full resume.</p>
    </ScreenLayout>
  )
}

function ContactScreen({ onBack }: { onBack: () => void }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personalInfo.email)
      setCopyState('copied')
      haptic([10, 20, 10])
      track('email_copy')
    } catch { setCopyState('failed') }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopyState('idle'), 2500)
  }
  const socialLinks = [
    { label: 'LinkedIn', description: 'Professional profile', icon: Linkedin, href: personalInfo.social.linkedin },
    { label: 'GitHub', description: 'Code & side projects', icon: Github, href: personalInfo.social.github },
    { label: 'LeetCode', description: 'Problem solving', icon: Code2, href: personalInfo.social.leetcode },
    { label: 'X', description: '@vishal_17_', icon: XIcon, href: personalInfo.social.x },
  ]
  return (
    <ScreenLayout title="Contact" subtitle="Have a role or a project in mind? Let’s talk." onBack={onBack}>
      <Group title="Email">
        <div className="ios-email-card"><Mail size={23} /><a href={`mailto:${personalInfo.email}`} onClick={() => track('contact_click', { label: 'Email' })}>{personalInfo.email}</a><p>{personalInfo.replies}.</p></div>
        <div className="ios-email-actions"><a href={`mailto:${personalInfo.email}`} onClick={() => track('contact_click', { label: 'Email' })}>Write an email<ArrowUpRight size={16} /></a><button onClick={() => void copyEmail()} aria-label="Copy email address">{copyState === 'copied' ? <Check size={16} /> : <Copy size={16} />}{copyState === 'copied' ? 'Copied' : 'Copy'}</button></div>
      </Group>
      <div className="ios-copy-status" role="status">{copyState === 'failed' ? 'Couldn’t copy. Select the email address above to send a message.' : copyState === 'copied' ? 'Email address copied.' : ''}</div>
      <Group title="Elsewhere">
        {socialLinks.map(social => <a className="ios-menu-row" key={social.label} href={social.href} target="_blank" rel="noopener noreferrer" onClick={() => track('contact_click', { label: social.label })}><span className="ios-social-icon"><social.icon size={21} /></span><span className="ios-menu-text"><span>{social.label}</span><small>{social.description}</small></span><ExternalLink size={15} className="ios-chevron" /></a>)}
      </Group>
    </ScreenLayout>
  )
}

function EducationScreen({ onBack }: { onBack: () => void }) {
  return (
    <ScreenLayout title="Education" onBack={onBack}>
      {education.map(edu => <div key={edu.degree}>
        <section className="ios-group ios-study-card">
          <div className="ios-study-top"><span className="ios-eyebrow">UNDERGRADUATE</span></div>
          <h2>{edu.institution}</h2>
          <p className="ios-study-degree">{edu.degree}</p>
          <div className="ios-study-period"><span>Study period</span><strong>{edu.duration}</strong></div>
        </section>
        <Group title="Academic result"><div className="ios-study-result"><span>Grade point average</span><strong>{edu.gpa}</strong></div></Group>
      </div>)}
    </ScreenLayout>
  )
}

export interface PhoneContentHandle {
  openProjects: () => void
}

export const PhoneContent = forwardRef<PhoneContentHandle, { isDesktop?: boolean; startOn?: Screen }>(function PhoneContent({ isDesktop = false, startOn }, ref) {
  const [{ screen: currentScreen, from }, setCurrent] = useState<{ screen: Screen; from?: Screen }>(() => ({ screen: startOn ?? readScreen() }))
  const [direction, setDirection] = useState(1)
  const reduceMotion = useReducedMotion()
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    document.title = titleOf(currentScreen)
    return () => { document.title = siteTitle }
  }, [currentScreen])
  const show = (screen: Screen) => {
    setDirection(screen === 'home' ? -1 : 1)
    setCurrent(current => current.screen === screen ? current : { screen, from: current.screen })
  }
  const navigate = (screen: Screen) => {
    if (currentScreen === screen) return
    haptic(10)
    track('screen_view', { screen, surface: isDesktop ? 'desktop-phone' : 'mobile-phone' })
    window.history.pushState({ inside: true }, '', pathOf(screen) + window.location.search)
    show(screen)
  }
  useImperativeHandle(ref, () => ({ openProjects: () => navigate('projects') }))
  const goBack = () => {
    if (currentScreen === 'home') return
    haptic([8, 20, 8])
    track('screen_back', { from: currentScreen })
    // Someone who arrived on a shared link has nothing to go back to here.
    if (window.history.state?.inside) return window.history.back()
    window.history.replaceState({}, '', '/' + window.location.search)
    show('home')
  }
  useEffect(() => {
    const update = () => show(readScreen())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  return (
    <div className="portfolio-surface"
      onTouchStart={event => {
        const touch = event.touches[0]
        const left = event.currentTarget.getBoundingClientRect().left
        touchStart.current = touch && touch.clientX - left < 24 ? { x: touch.clientX, y: touch.clientY } : null
      }}
      onTouchEnd={event => {
        const start = touchStart.current
        const touch = event.changedTouches[0]
        if (start && touch && touch.clientX - start.x > 90 && Math.abs(touch.clientY - start.y) < 60) goBack()
        touchStart.current = null
      }} onTouchCancel={() => { touchStart.current = null }}>
      <Phone.Provider value={{ framed: isDesktop, from }}>
      <AnimatePresence mode="wait" custom={direction} initial={false}>
        <motion.div key={currentScreen} custom={direction}
          variants={{ initial: (dir: number) => ({ x: reduceMotion ? 0 : dir > 0 ? '12%' : '-8%', opacity: 0 }), animate: { x: 0, opacity: 1 }, exit: (dir: number) => ({ x: reduceMotion ? 0 : dir > 0 ? '-8%' : '12%', opacity: 0 }) }}
          initial="initial" animate="animate" exit="exit" transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }} className="ios-screen-container">
          {currentScreen === 'home' && <HomeScreen navigate={navigate} />}
          {currentScreen === 'about' && <AboutScreen onBack={goBack} />}
          {currentScreen === 'experience' && <ExperienceScreen onBack={goBack} />}
          {currentScreen === 'projects' && <ProjectsScreen onBack={goBack} />}
          {currentScreen === 'education' && <EducationScreen onBack={goBack} />}
          {currentScreen === 'resume' && <ResumeScreen onBack={goBack} />}
          {currentScreen === 'contact' && <ContactScreen onBack={goBack} />}
        </motion.div>
      </AnimatePresence>
      </Phone.Provider>
    </div>
  )
})

export default PhoneContent
