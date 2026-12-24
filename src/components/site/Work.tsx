import { useTransform } from 'framer-motion'
import { ArrowUpRight, Plus } from 'lucide-react'
import { experiences, type Experience } from '@/data/portfolio-data'
import { Details } from './Details'
import { List, Tags } from './lists'
import { Sequence } from './Sequence'
import { Drift, Rise } from './motion'
import { useProgress, useStill } from './scroll'
import { work, type Story } from './story'

function JobHeader({ job }: { job: Experience }) {
  return (
    <>
      <div>
        {job.logo && <img src={job.logo} alt="" width="52" height="52" />}
        <h3><a href={job.companyUrl} target="_blank" rel="noopener noreferrer">{job.company}<ArrowUpRight size={26} aria-hidden="true" /></a></h3>
      </div>
      <div>
        <p className="job-role">{job.role}, {job.type.toLowerCase()}<br />{job.duration}</p>
        <p className="job-lead">{work[job.company]?.lead ?? job.description[0]}</p>
        {job.apps && <p className="job-apps">{job.apps.map(app => <a key={app.label} href={app.href} target="_blank" rel="noopener noreferrer">{app.label}<ArrowUpRight size={16} aria-hidden="true" /></a>)}</p>}
        <Details title={`${job.role} at ${job.company}`} className="site-more" label={<><Plus size={18} aria-hidden="true" />Everything I did at {job.company}</>}>
          <List items={job.description} />
          <Tags items={job.skills} />
        </Details>
      </div>
    </>
  )
}

// One statement under the scene that acts it out. The scene plays as it crosses the screen.
function Act({ story }: { story: Story }) {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLElement>(['start end', 'end start'])
  const frames = useTransform(progress, [0.16, 0.7], [0, 1])
  return (
    <article ref={ref} className="act">
      <Sequence name={story.scene} count={59} dense={story.dense} width={1040} height={832} progress={frames} still={still ? 58 : undefined} />
      <h4>{story.title}</h4>
      <p>{story.text}</p>
    </article>
  )
}

export function Work() {
  const recent = experiences.filter(job => work[job.company]?.stories.length)
  const earlier = experiences.filter(job => !work[job.company]?.stories.length)
  return (
    <section id="work" className="site-section" aria-labelledby="work-title">
      <div className="site-wrap">
        <div className="site-heading"><h2 id="work-title"><Rise>My work so far</Rise></h2><p>An internship, three years of client apps, and now one very large shop.</p></div>
        {recent.map(job => (
          <div key={job.company} className="job" data-company={job.company}>
            <Drift by={30} className="job-head"><header><JobHeader job={job} /></header></Drift>
            <div className="acts">{work[job.company].stories.map(story => <Act key={story.scene} story={story} />)}</div>
          </div>
        ))}
        <div className="earlier">
          {earlier.map(job => <Drift key={job.company} by={24}><article><JobHeader job={job} /></article></Drift>)}
        </div>
      </div>
    </section>
  )
}
