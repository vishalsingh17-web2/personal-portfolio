import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { track } from '@vercel/analytics'
import { ArrowDown, ArrowUpRight, Check, Copy, Download, Plus } from 'lucide-react'
import { education, experiences, personalInfo, projects, skills, type Experience, type Project } from '@/data/portfolio-data'
import type { View } from '@/lib/view'
import { Bridge, ProjectDiagram } from './Diagrams'
import { FormDemo } from './FormDemo'
import { SiteHeader } from './SiteHeader'
import { SocialLinks } from './SocialLinks'
import { socials } from './socials'
import './site.css'

function More({ label, children }: { label: string; children: ReactNode }) {
  return <details className="site-more"><summary><Plus size={16} aria-hidden="true" />{label}</summary><div>{children}</div></details>
}

const List = ({ items }: { items: string[] }) => <ul className="site-list">{items.map(item => <li key={item}>{item}</li>)}</ul>

function Role({ job, featured, children }: { job: Experience; featured: number[]; children?: ReactNode }) {
  const [lead, ...points] = featured.map(index => job.description[index])
  const rest = job.description.filter((_, index) => !featured.includes(index))
  return (
    <article className="role">
      <RoleHeading job={job} />
      <div>
        <p className="role-lead">{lead}</p>
        <div className={children ? 'role-body role-body-figure' : 'role-body'}>
          {children}
          <List items={points} />
        </div>
        <More label={`See all ${job.company} work`}>
          <List items={rest} />
          <p className="site-stack">{job.skills.join(', ')}</p>
        </More>
      </div>
    </article>
  )
}

function RoleHeading({ job }: { job: Experience }) {
  return (
    <header className="role-heading">
      {job.logo && <img src={job.logo} alt="" width="48" height="48" />}
      <div>
        <h3>{job.role}</h3>
        <a className="site-link" href={job.companyUrl} target="_blank" rel="noopener noreferrer">{job.company}<ArrowUpRight size={16} aria-hidden="true" /></a>
        <p>{job.duration.replace('-', 'to').replace('Present', 'now')}</p>
      </div>
    </header>
  )
}

function ProjectCard({ project }: { project: Project }) {
  const [first, ...rest] = project.highlights
  return (
    <article className="project">
      <div className="project-figure"><ProjectDiagram project={project.title} /></div>
      <div className="project-text">
        <h3>{project.title}</h3>
        <p>{project.description}.{project.title === 'Fall Detection System' && ` ${rest[0]}.`}</p>
        <p className="site-stack">{project.techStack.slice(0, 5).join(', ')}</p>
        <More label={`See how the ${project.title.split(' ').slice(-1)[0].toLowerCase()} works`}>
          <List items={[first, ...rest]} />
          {project.funfacts?.map(fact => <p key={fact} className="project-note">{fact.replace(/^-\s*/, '')}</p>)}
          {project.techStack.length > 5 && <p className="site-stack">{project.techStack.join(', ')}</p>}
        </More>
      </div>
    </article>
  )
}

const skillGroups = [
  { label: 'Mobile', categories: ['Mobile'] },
  { label: 'Web and language', categories: ['Frontend', 'Language'] },
  { label: 'Backend and state', categories: ['Backend', 'State'] },
  { label: 'Tools and testing', categories: ['Tools', 'Testing'] },
]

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
      <span className="copy-status" role="status">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Could not copy. Select the address instead.' : ''}</span>
    </>
  )
}

export default function PortfolioSite({ onViewChange }: { onViewChange: (view: View) => void }) {
  const [bestBuy, affinsys, ...internships] = experiences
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
        <section className="site-hero" aria-labelledby="hero-title">
          <div className="site-wrap">
            <div className="hero-copy">
              <p className="site-status">Available for work in {personalInfo.location}</p>
              <h1 id="hero-title"><span>{personalInfo.name}<i>.</i></span> <span>React Native</span> <span>engineer</span></h1>
              <p className="hero-lead">I ship features in the Best Buy app, used by millions of customers. Before that, I cut feature development time by 60% with backend-driven forms.</p>
              <div className="site-actions">
                <a className="site-btn site-btn-main" href="#projects" onClick={() => track('hero_projects_click')}>See projects<ArrowDown size={18} aria-hidden="true" /></a>
                <a className="site-btn site-btn-plain" href="/resume.pdf" download="Vishal_Resume.pdf" onClick={() => track('resume_download')}>Download resume</a>
              </div>
              <SocialLinks />
            </div>
            <button type="button" className="hero-phones" onClick={() => onViewChange('phone')} aria-label="Open the interactive phone">
              <img src="/images/phone-projects.webp" alt="" width="760" height="1300" />
              <img src="/images/phone-overview.webp" alt="" width="760" height="1300" fetchPriority="high" />
            </button>
          </div>
        </section>

        <section id="experience" className="site-section" aria-labelledby="experience-title">
          <div className="site-wrap">
            <div className="site-heading"><h2 id="experience-title">Experience</h2><p>Mobile products, from early teams to retail at scale.</p></div>
            <Role job={bestBuy} featured={[0, 6, 2, 4]}><Bridge /></Role>
            <Role job={affinsys} featured={[0, 2, 3, 5, 7]} />
            <div className="internships">
              {internships.map(job => (
                <article key={job.company}>
                  <RoleHeading job={job} />
                  <p>{job.description[0]}</p>
                  <More label={`See all ${job.company} work`}><List items={job.description.slice(1)} /><p className="site-stack">{job.skills.join(', ')}</p></More>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="forms" className="site-section site-band" aria-labelledby="forms-title">
          <div className="site-wrap">
            <div className="site-heading"><h2 id="forms-title">Forms drawn from JSON</h2><p>At Affinsys I built Project Autogen, a form builder driven by the backend. It cut development time by 60% on form-heavy work. This small version shows the idea: edit the JSON and the form follows.</p></div>
            <FormDemo />
          </div>
        </section>

        <section id="projects" className="site-section" aria-labelledby="projects-title">
          <div className="site-wrap">
            <div className="site-heading"><h2 id="projects-title">Projects</h2><p>Personal projects and experiments, from a file server to a farm sensor.</p></div>
            <div className="projects">{projects.map(project => <ProjectCard key={project.title} project={project} />)}</div>
          </div>
        </section>

        <section id="about" className="site-section site-band" aria-labelledby="about-title">
          <div className="site-wrap about">
            <div>
              <h2 id="about-title">About me</h2>
              <p className="about-lead">I build apps in React Native, Flutter, and native Android and iOS, and I have been doing it for more than three years.</p>
              <p>Outside work: chess, music, travel, and building side projects.</p>
              <div className="study">
                <h3>{study.institution}</h3>
                <p>{study.degree}, {study.duration.replace(' - ', ' to ')}</p>
                {study.achievements?.map(result => <p key={result} className="study-result">{result.replace('10.0', '10').replace(':', '')}</p>)}
              </div>
            </div>
            <dl className="skills">
              {skillGroups.map(group => (
                <div key={group.label}><dt>{group.label}</dt><dd>{skills.filter(skill => group.categories.includes(skill.category)).map(skill => skill.name).join(', ')}</dd></div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer id="contact" className="site-section closing" aria-labelledby="contact-title">
        <div className="site-wrap">
          <div>
            <div className="site-heading"><h2 id="contact-title">Contact</h2><p>Have a role or a project in mind? Email is the best way to reach me.</p></div>
            <a className="closing-email" href={`mailto:${personalInfo.email}`} onClick={() => track('contact_click', { label: 'Email' })}>{personalInfo.email}</a>
            <div className="site-actions">
              <a className="site-btn site-btn-main" href={`mailto:${personalInfo.email}`} onClick={() => track('contact_click', { label: 'Email' })}>Write an email<ArrowUpRight size={18} aria-hidden="true" /></a>
              <CopyEmail />
            </div>
          </div>
          <div className="closing-links">
            <p>{personalInfo.name} Singh, {personalInfo.location}</p>
            <nav aria-label="Elsewhere">
              {socials.slice(0, 3).map(({ label, href }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" onClick={() => track('contact_click', { label })}>{label}</a>)}
              <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" onClick={() => track('resume_view')}>Resume<Download size={15} aria-hidden="true" /></a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  )
}
