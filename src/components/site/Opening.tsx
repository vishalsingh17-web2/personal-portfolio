import { useEffect } from 'react'
import { easeInOut, easeOut, motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { track } from '@vercel/analytics'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { personalInfo } from '@/data/portfolio-data'
import type { Screen } from '@/lib/route'
import { ResumeLinks } from './ResumeLinks'
import { Sequence } from './Sequence'
import { useProgress, useStill } from './scroll'

const ease = [0.2, 0.8, 0.2, 1] as const

// Where the lit screen's rows sit in the last frame of the turn, in percent of the picture.
const rows: { screen: Screen; label: string; top: number }[] = [
  { screen: 'experience', label: 'Experience', top: 23.4 },
  { screen: 'projects', label: 'Projects', top: 30.5 },
  { screen: 'resume', label: 'Resume', top: 37.6 },
  { screen: 'about', label: 'About Me', top: 50.3 },
  { screen: 'education', label: 'Education', top: 57.4 },
  { screen: 'contact', label: 'Contact', top: 64.5 },
]

// The phone turns from its back to its lit screen, ending where the Mobile view begins.
export function Opening({ onOpenPhone, onPhoneIntent }: { onOpenPhone: (screen?: Screen) => void; onPhoneIntent: () => void }) {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLElement>(['start start', 'end end'])
  const turn = useTransform(progress, [0.02, 0.76], [0, 1])
  const phoneX = useTransform(progress, [0, 0.5], ['25vw', '0vw'], { ease: easeInOut })
  const phoneY = useTransform(progress, [0, 0.5], ['3vh', '1.5vh'], { ease: easeInOut })
  const phoneScale = useTransform(progress, [0, 0.8], [1.12, 0.94], { ease: easeInOut })
  const introX = useTransform(progress, [0, 0.3], ['0vw', '-14vw'])
  const introOpacity = useTransform(progress, [0.15, 0.22], [1, 0]) // quick, so the words are never left half faded
  const introEvents = useTransform(progress, value => value > 0.15 ? 'none' : 'auto')
  const introVisible = useTransform(progress, value => value > 0.22 ? 'hidden' : 'visible')
  const leftX = useTransform(progress, [0.24, 0.62, 1], ['-52vw', '0vw', '3vw'], { ease: easeOut })
  const rightX = useTransform(progress, [0.24, 0.62, 1], ['52vw', '0vw', '-3vw'], { ease: easeOut })
  const outroOpacity = useTransform(progress, [0.7, 0.74], [0, 1])
  const outroY = useTransform(progress, [0.7, 0.84], [30, 0])
  const outroVisible = useTransform(progress, value => value < 0.7 ? 'hidden' : 'visible')
  const rowsVisible = useTransform(progress, value => value < 0.78 ? 'hidden' : 'visible')
  const boardY = useTransform(progress, [0, 1], ['0%', '-22%'])

  // The phone leans a little towards the cursor.
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const spring = { stiffness: 60, damping: 18 }
  const leanX = useSpring(pointerX, spring)
  const leanY = useSpring(pointerY, spring)
  useEffect(() => {
    if (still || !window.matchMedia('(pointer: fine)').matches) return
    const move = (event: PointerEvent) => {
      pointerX.set((event.clientX / window.innerWidth - 0.5) * 34)
      pointerY.set((event.clientY / window.innerHeight - 0.5) * 24)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [still, pointerX, pointerY])

  return (
    <section ref={ref} className="opening" data-still={still} aria-labelledby="hero-title">
      <div className="opening-stage">
        <motion.div className="board" style={still ? undefined : { y: boardY }} aria-hidden="true" />

        {!still && (
          <p className="opening-words" aria-hidden="true">
            <motion.span style={{ x: leftX }}>I build</motion.span>
            <motion.span style={{ x: rightX }}>mobile apps</motion.span>
          </p>
        )}

        <motion.div className="opening-phone" style={still ? { x: '25vw' } : { x: phoneX, y: phoneY, scale: phoneScale }}>
          <motion.div style={{ x: leanX, y: leanY }}>
            <motion.div className="opening-turn" initial={{ opacity: 0, y: 90 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.3, delay: 0.1, ease }}>
              <Sequence name="turn" count={95} dense={189} width={1100} height={1400} progress={turn} still={still ? 94 : undefined} />
              <motion.div className="opening-rows" style={{ visibility: still ? 'visible' : rowsVisible }}>
                {rows.map(({ screen, label, top }) => <button key={screen} type="button" style={{ top: `${top}%` }} aria-label={`Open ${label} on the phone`} onClick={() => onOpenPhone(screen)} onPointerEnter={onPhoneIntent} onFocus={onPhoneIntent} />)}
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>

        <motion.div className="site-wrap opening-intro" style={still ? undefined : { x: introX, opacity: introOpacity, pointerEvents: introEvents, visibility: introVisible }}>
          {/* These words are already on screen from index.html, so they do not animate in again. */}
          <p className="site-status">{personalInfo.name}, {personalInfo.title}</p>
          <h1 id="hero-title">
            <span>Hi, I’m</span> <span>{personalInfo.firstName}.</span>
          </h1>
          <p className="opening-lead">{personalInfo.proof} I live in Bengaluru, and away from the keyboard it’s chess, music and travel.</p>
          <div className="site-actions">
            <a className="site-btn site-btn-main" href="#work" onClick={() => track('hero_projects_click')}>See my work<ArrowDown size={18} aria-hidden="true" /></a>
            <ResumeLinks />
          </div>
        </motion.div>

        <motion.div className="opening-outro" style={still ? undefined : { opacity: outroOpacity, y: outroY, visibility: outroVisible }}>
          <p>This phone works. Tap a row, or open it to look around.</p>
          <button type="button" className="site-btn site-btn-plain" onClick={() => onOpenPhone()} onPointerEnter={onPhoneIntent} onFocus={onPhoneIntent}>Try the phone<ArrowRight size={18} aria-hidden="true" /></button>
        </motion.div>
      </div>
    </section>
  )
}
