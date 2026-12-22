import { useRef, type FocusEvent } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Plus } from 'lucide-react'
import { projects, type Project } from '@/data/portfolio-data'
import { Details } from './Details'
import { List, Tags } from './lists'
import { Rise } from './motion'
import { useSmooth, useStill } from './scroll'
import { projectStory } from './story'

// Each picture fills the screen, moves slower than the page, and is covered by the next one.
function Panel({ project, index, last }: { project: Project; index: number; last: boolean }) {
  const still = useStill()
  const slot = useRef<HTMLDivElement>(null)
  const { scrollYProgress: entering } = useScroll({ target: slot, offset: ['start end', 'start start'] })
  const { scrollYProgress: leaving } = useScroll({ target: slot, offset: ['start start', 'end start'] })
  const enter = useSmooth(entering)
  const leave = useSmooth(leaving)
  const imageY = useTransform(enter, [0, 1], ['-16%', '0%'])
  const imageScale = useTransform(enter, [0, 1], [1.18, 1.02])
  const textY = useTransform(enter, [0.35, 1], [140, 0])
  const scale = useTransform(leave, [0, 1], [1, 0.92])
  const shade = useTransform(leave, [0, 1], [0, 0.72])
  const story = projectStory[project.title]
  // Keyboard focus can land on a panel that a later one still covers, so go to where this one is on top.
  const reveal = (event: FocusEvent) => {
    const stack = slot.current?.parentElement
    if (!still && stack && event.target.matches('.site-more:focus-visible')) window.scrollTo({ top: stack.getBoundingClientRect().top + window.scrollY + index * slot.current!.offsetHeight, behavior: 'instant' })
  }
  return (
    <div ref={slot} className="panel-slot" onFocus={reveal}>
      <motion.article className="panel" data-light={story.light} style={still || last ? undefined : { scale }}>
        <motion.img src={`/images/${story.image}.webp`} alt="" width="2000" height="1250" loading="lazy" decoding="async" style={still ? undefined : { y: imageY, scale: imageScale }} />
        <motion.div className="site-wrap panel-text" style={still ? undefined : { y: textY }}>
          <h3>{project.title}</h3>
          <p>{story.text}</p>
          <Details title={project.title} className="site-more" label={<><Plus size={18} aria-hidden="true" />How {story.short} works</>}>
            <p className="details-lead">{project.description}.</p>
            {project.funfacts?.map(fact => <p key={fact} className="details-note">{fact.replace(/^-\s*/, '')}</p>)}
            <List items={project.highlights} />
            <Tags items={project.techStack} />
          </Details>
        </motion.div>
        {!last && <motion.div className="panel-shade" style={{ opacity: still ? 0 : shade }} aria-hidden="true" />}
      </motion.article>
    </div>
  )
}

export function Projects() {
  return (
    <section id="projects" className="site-section" aria-labelledby="projects-title">
      <div className="site-wrap site-heading"><h2 id="projects-title"><Rise>Side projects</Rise></h2><p>Personal projects and experiments, each with the details one click away.</p></div>
      <div className="panels">{projects.map((project, index) => <Panel key={project.title} project={project} index={index} last={index === projects.length - 1} />)}</div>
    </section>
  )
}
