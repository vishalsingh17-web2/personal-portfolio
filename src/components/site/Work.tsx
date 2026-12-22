import { easeIn, easeOut, motion, useTransform } from 'framer-motion'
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
        <p className="job-role">{job.role}, {job.duration.replace('-', 'to').replace('Present', 'now')}</p>
        <p className="job-lead">{work[job.company]?.lead ?? job.description[0]}</p>
        <Details title={`${job.role} at ${job.company}`} className="site-more" label={<><Plus size={18} aria-hidden="true" />Everything I did at {job.company}</>}>
          <List items={job.description} />
          <Tags items={job.skills} />
        </Details>
      </div>
    </>
  )
}

// Slows to a stop where the act starts to hold, and eases away again when it lets go.
const settle = { ease: [easeOut, (t: number) => t, easeIn] }

// One statement and the scene that acts it out. Both hold still together while the scene plays.
function Act({ story }: { story: Story }) {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLElement>(['start end', 'end start'])
  // The act holds the screen from 0.3 to 0.7 of its way across. The scene starts once it holds and ends before it lets go.
  const frames = useTransform(progress, [0.3, 0.66], [0, 1])
  const textY = useTransform(progress, [0.05, 0.3, 0.7, 0.95], [90, 0, 0, -60], settle)
  const textOpacity = useTransform(progress, [0.1, 0.26, 0.76, 0.92], [0, 1, 1, 0])
  const sceneY = useTransform(progress, [0.04, 0.3, 0.7, 1], ['9%', '0%', '0%', '-9%'], settle)
  const sceneScale = useTransform(progress, [0.04, 0.3, 0.7, 1], [0.92, 1, 1.01, 1.04], settle)
  return (
    <article ref={ref} className="act">
      <div className="act-stage">
        <motion.div className="act-text" style={still ? undefined : { y: textY, opacity: textOpacity }}><h4>{story.title}</h4><p>{story.text}</p></motion.div>
        <motion.div className="act-scene" style={still ? undefined : { y: sceneY, scale: sceneScale }}>
          <Sequence name={story.scene} count={59} width={1040} height={832} progress={frames} still={still ? 58 : undefined} />
        </motion.div>
      </div>
    </article>
  )
}

export function Work() {
  const recent = experiences.filter(job => work[job.company]?.stories.length)
  const earlier = experiences.filter(job => !work[job.company]?.stories.length)
  return (
    <section id="work" className="site-section" aria-labelledby="work-title">
      <div className="site-wrap">
        <div className="site-heading"><h2 id="work-title"><Rise>My work so far</Rise></h2><p>Two internships, three years of client apps, and now one very large shop.</p></div>
        {recent.map(job => (
          <div key={job.company} className="job" data-company={job.company}>
            <Drift by={30} className="job-head"><header><JobHeader job={job} /></header></Drift>
            {work[job.company].stories.map(story => <Act key={story.scene} story={story} />)}
          </div>
        ))}
        <div className="earlier">
          {earlier.map((job, index) => <Drift key={job.company} by={index ? 70 : 24}><article><JobHeader job={job} /></article></Drift>)}
        </div>
      </div>
    </section>
  )
}
