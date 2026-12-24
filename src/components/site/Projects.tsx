import { useRef } from 'react'
import { motion, useTransform } from 'framer-motion'
import { track } from '@vercel/analytics'
import { ArrowUpRight, Plus } from 'lucide-react'
import { projects, type Project } from '@/data/portfolio-data'
import { Details } from './Details'
import { List, Tags } from './lists'
import { Rise } from './motion'
import { useElementProgress, useStill } from './scroll'
import { projectStory } from './story'

// A tall picture that moves a little slower than the page. Panels never overlap, so every title and button stays in reach.
function Panel({ project }: { project: Project }) {
  const still = useStill()
  const panel = useRef<HTMLElement>(null)
  const progress = useElementProgress(panel, ['start end', 'end start'])
  const imageY = useTransform(progress, [0, 1], ['-7%', '7%'])
  const story = projectStory[project.title]
  return (
    <article ref={panel} className="panel" data-light={story.light}>
      <picture>
        <source srcSet={`/images/${story.image}.avif`} type="image/avif" />
        <motion.img src={`/images/${story.image}.webp`} alt="" width="2000" height="1250" loading="lazy" decoding="async" style={still ? undefined : { y: imageY, scale: 1.16 }} />
      </picture>
      <div className="panel-text">
        {project.year && <p className="panel-year">{project.year}</p>}
        <h3>{project.title}</h3>
        <p>{story.text}</p>
        <div className="panel-links">
          <Details title={project.title} className="site-more" label={<><Plus size={18} aria-hidden="true" />How {story.short} works</>}>
            <p className="details-lead">{project.description}.</p>
            <dl className="case">
              <dt>My part</dt><dd>{project.part}</dd>
              <dt>Problem</dt><dd>{project.problem}</dd>
              <dt>Approach</dt><dd>{project.approach}</dd>
              <dt>Outcome</dt><dd>{project.outcome}</dd>
            </dl>
            <List items={project.highlights} />
            {project.note && <p className="details-note">{project.note}</p>}
            <Tags items={project.techStack} />
          </Details>
          {project.github && <a className="site-more" href={project.github} target="_blank" rel="noopener noreferrer" onClick={() => track('project_link_click', { project: project.title, type: 'github' })}><ArrowUpRight size={18} aria-hidden="true" />View code<span className="sr-only"> for {project.title}</span></a>}
        </div>
      </div>
    </article>
  )
}

export function Projects() {
  return (
    <section id="projects" className="site-section" aria-labelledby="projects-title">
      <div className="site-wrap site-heading"><h2 id="projects-title"><Rise>Side projects</Rise></h2><p>Three things I built outside work, each with the details one click away.</p></div>
      <div className="panels">{projects.map(project => <Panel key={project.title} project={project} />)}</div>
    </section>
  )
}
