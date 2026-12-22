import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { track } from '@vercel/analytics'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Copy, Plus } from 'lucide-react'
import { education, experiences, personalInfo, projects, skills, type Experience, type Project } from '@/data/portfolio-data'
import type { View } from '@/lib/view'
import { ChessPuzzle } from './ChessPuzzle'
import { Details } from './Details'
import { SiteHeader } from './SiteHeader'
import { socials } from './socials'
import { projectStory, work } from './story'
import './site.css'

const List = ({ items }: { items: string[] }) => <ul className="site-list">{items.map(item => <li key={item}>{item}</li>)}</ul>
const Tags = ({ items }: { items: string[] }) => <ul className="tags">{items.map(item => <li key={item}>{item}</li>)}</ul>
const Picture = ({ name }: { name: string }) => <img src={`/images/${name}.webp`} alt="" width="1440" height="1080" loading="lazy" decoding="async" />

function Job({ job }: { job: Experience }) {
  const story = work[job.company]
  return (
    <article className="job" data-company={job.company}>
      <div className="job-top">
        <header>
          {job.logo && <img src={job.logo} alt="" width="56" height="56" />}
          <h3><a href={job.companyUrl} target="_blank" rel="noopener noreferrer">{job.company}<ArrowUpRight size={24} aria-hidden="true" /></a></h3>
          <p className="job-role">{job.role}, {job.duration.replace('-', 'to').replace('Present', 'now')}</p>
          <p className="job-lead">{story?.lead ?? job.description[0]}</p>
          <Details title={`${job.role} at ${job.company}`} className="site-more" label={<><Plus size={18} aria-hidden="true" />Everything I did at {job.company}</>}>
            <List items={job.description} />
            <Tags items={job.skills} />
          </Details>
        </header>
        {story?.image && <Picture name={story.image} />}
      </div>
      {!!story?.stories.length && (
        <div className="job-stories">
          {story.stories.map(({ title, text }) => <section key={title}><h4>{title}</h4><p>{text}</p></section>)}
        </div>
      )}
    </article>
  )
}

function ProjectCard({ project }: { project: Project }) {
  const story = projectStory[project.title]
  return (
    <article className="project" data-picture={story?.image}>
      <h3>
        <Details title={project.title} label={<>{project.title}<Plus size={22} aria-hidden="true" /></>}>
          <p className="details-lead">{project.description}.</p>
          {project.funfacts?.map(fact => <p key={fact} className="details-note">{fact.replace(/^-\s*/, '')}</p>)}
          <List items={project.highlights} />
          <Tags items={project.techStack} />
        </Details>
      </h3>
      <p>{story?.text ?? project.description}</p>
      {story && <Picture name={story.image} />}
    </article>
  )
}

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
        <section className="site-hero" aria-labelledby="hero-title">
          <div className="site-wrap">
            <div className="hero-copy">
              <h1 id="hero-title"><span>Hi, I’m {personalInfo.name}.</span> <span>I build</span> <span>mobile apps.</span></h1>
              <p className="hero-lead">I’m a React Native engineer in Bengaluru, working on the Best Buy app that millions of people use. Away from the keyboard it’s chess, music and travel.</p>
              <div className="site-actions">
                <a className="site-btn site-btn-main" href="#work" onClick={() => track('hero_projects_click')}>See my work<ArrowDown size={18} aria-hidden="true" /></a>
                <a className="site-btn site-btn-plain" href="/resume.pdf" download="Vishal_Resume.pdf" onClick={() => track('resume_download')}>Download resume</a>
              </div>
              <p className="site-status">Available for work</p>
            </div>
            <button type="button" className="hero-picture" onClick={() => onViewChange('phone')}>
              <img src="/images/hero.webp" alt="A phone wearing headphones, beside a chess knight, a suitcase and a seedling" width="1800" height="1400" fetchPriority="high" />
              <span>Try the phone<ArrowRight size={18} aria-hidden="true" /></span>
            </button>
          </div>
        </section>

        <section id="work" className="site-section" aria-labelledby="work-title">
          <div className="site-wrap">
            <div className="site-heading"><h2 id="work-title">My work so far</h2><p>Two internships, three years of client apps, and now one very large shop.</p></div>
            <div className="jobs">{experiences.map(job => <Job key={job.company} job={job} />)}</div>
          </div>
        </section>

        <section id="projects" className="site-section" aria-labelledby="projects-title">
          <div className="site-wrap">
            <div className="site-heading"><h2 id="projects-title">Side projects</h2><p>Personal projects and experiments. Open one to see how it works.</p></div>
            <div className="projects">{projects.map(project => <ProjectCard key={project.title} project={project} />)}</div>
          </div>
        </section>

        <section id="about" className="site-section" aria-labelledby="about-title">
          <div className="site-wrap about">
            <div>
              <h2 id="about-title">A bit about me</h2>
              <p className="about-lead">I’ve been making apps for more than three years, in React Native, Flutter, and native Android and iOS. I like the kind that help a business and make people’s lives better.</p>
              <h3>What I work with</h3>
              <Tags items={skills.map(skill => skill.name)} />
              <h3>Where I studied</h3>
              <p>{study.institution}. {study.degree}, {study.duration.replace(' - ', ' to ')}, with a {study.achievements?.[0].replace(':', ' of').replace(' / 10.0', ' out of 10')}.</p>
            </div>
            <div className="about-chess">
              <h3>I also play chess. Your move.</h3>
              <ChessPuzzle />
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="closing" aria-labelledby="contact-title">
        <div className="site-wrap">
          <div className="closing-top">
            <div>
              <h2 id="contact-title">Say hello</h2>
              <p>Got a role, a project or a chess rematch in mind? Write to me at <a href={`mailto:${personalInfo.email}`}>{personalInfo.email}</a>.</p>
              <div className="site-actions">
                <a className="site-btn site-btn-main" href={`mailto:${personalInfo.email}`} onClick={() => track('contact_click', { label: 'Email' })}>Write an email<ArrowUpRight size={18} aria-hidden="true" /></a>
                <CopyEmail />
              </div>
            </div>
            <Picture name="letter" />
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
    </div>
  )
}
