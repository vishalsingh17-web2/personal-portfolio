import { type ReactNode } from 'react'
import { motion, useTransform } from 'framer-motion'
import { ArrowUpRight, Plus } from 'lucide-react'
import { experiences, type Experience } from '@/data/portfolio-data'
import { Details } from './Details'
import { List, Tags } from './lists'
import { Sequence } from './Sequence'
import { Drift, Rise } from './motion'
import { useProgress, useStill } from './scroll'
import { work } from './story'

function JobHeader({ job }: { job: Experience }) {
  return (
    <>
      {job.logo && <img src={job.logo} alt="" width="52" height="52" />}
      <h3><a href={job.companyUrl} target="_blank" rel="noopener noreferrer">{job.company}<ArrowUpRight size={26} aria-hidden="true" /></a></h3>
      <p className="job-role">{job.role}, {job.duration.replace('-', 'to').replace('Present', 'now')}</p>
      <p className="job-lead">{work[job.company]?.lead ?? job.description[0]}</p>
      <Details title={`${job.role} at ${job.company}`} className="site-more" label={<><Plus size={18} aria-hidden="true" />Everything I did at {job.company}</>}>
        <List items={job.description} />
        <Tags items={job.skills} />
      </Details>
    </>
  )
}

// Text brightens as it reaches the middle of the screen.
function Chapter({ children }: { children: ReactNode }) {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLDivElement>(['start 92%', 'end 12%'])
  const opacity = useTransform(progress, [0, 0.24, 0.76, 1], [0.12, 1, 1, 0.12])
  const y = useTransform(progress, [0, 0.4], [60, 0])
  return <div ref={ref} className="chapter"><motion.div style={still ? undefined : { opacity, y }}>{children}</motion.div></div>
}

function PinnedJob({ job, sequence }: { job: Experience; sequence: string }) {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLElement>(['start end', 'end start'])
  const frames = useTransform(progress, [0.14, sequence === 'layers' ? 0.62 : 0.46], [0, 1])
  const y = useTransform(progress, [0, 1], ['9%', '-9%'])
  const scale = useTransform(progress, [0.1, 0.5, 0.95], [0.92, 1, 1.07])
  const glow = useTransform(progress, [0.05, 0.45, 0.9], [0.25, 1, 0.35])
  return (
    <article ref={ref} className="job" data-company={job.company}>
      <div className="job-text">
        <Chapter><JobHeader job={job} /></Chapter>
        {work[job.company].stories.map(({ title, text }) => <Chapter key={title}><h4>{title}</h4><p>{text}</p></Chapter>)}
      </div>
      <div className="job-stage">
        <motion.div className="job-glow" style={still ? undefined : { opacity: glow }} aria-hidden="true" />
        <motion.div style={still ? undefined : { y, scale }}>
          <Sequence name={sequence} count={36} width={1200} height={1114} progress={frames} still={still ? 35 : undefined} />
        </motion.div>
      </div>
    </article>
  )
}

export function Work() {
  const pinned = experiences.filter(job => work[job.company]?.sequence)
  const earlier = experiences.filter(job => !work[job.company]?.sequence)
  return (
    <section id="work" className="site-section" aria-labelledby="work-title">
      <div className="site-wrap">
        <div className="site-heading"><h2 id="work-title"><Rise>My work so far</Rise></h2><p>Two internships, three years of client apps, and now one very large shop.</p></div>
        {pinned.map(job => <PinnedJob key={job.company} job={job} sequence={work[job.company].sequence!} />)}
        <div className="earlier">
          {earlier.map((job, index) => <Drift key={job.company} by={index ? 70 : 24}><article><JobHeader job={job} /></article></Drift>)}
        </div>
      </div>
    </section>
  )
}
