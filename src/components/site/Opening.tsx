import { useEffect } from 'react'
import { easeInOut, easeOut, motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { track } from '@vercel/analytics'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { personalInfo } from '@/data/portfolio-data'
import { Sequence } from './Sequence'
import { usePaced, useProgress, useStill } from './scroll'

const ease = [0.2, 0.8, 0.2, 1] as const
const enter = (delay: number) => ({ initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay, ease } })

// The phone turns from its back to its lit screen, ending where the Mobile view begins.
export function Opening({ onOpenPhone, onPhoneIntent }: { onOpenPhone: () => void; onPhoneIntent: () => void }) {
  const still = useStill()
  const [ref, scrolled] = useProgress<HTMLElement>(['start start', 'end end'])
  // Everything here shares one pace, so the words, the phone and its turn stay together.
  const progress = usePaced(scrolled, 3.4, 1000)
  const turn = useTransform(progress, [0.02, 0.76], [0, 1])
  const phoneX = useTransform(progress, [0, 0.5], ['25vw', '0vw'], { ease: easeInOut })
  const phoneY = useTransform(progress, [0, 0.5], ['3vh', '1.5vh'], { ease: easeInOut })
  const phoneScale = useTransform(progress, [0, 0.8], [1.12, 0.94], { ease: easeInOut })
  const introX = useTransform(progress, [0, 0.3], ['0vw', '-14vw'])
  const introOpacity = useTransform(progress, [0.06, 0.24], [1, 0])
  const introEvents = useTransform(progress, value => value > 0.2 ? 'none' : 'auto')
  const introVisible = useTransform(progress, value => value > 0.24 ? 'hidden' : 'visible')
  const leftX = useTransform(progress, [0.24, 0.62, 1], ['-52vw', '0vw', '3vw'], { ease: easeOut })
  const rightX = useTransform(progress, [0.24, 0.62, 1], ['52vw', '0vw', '-3vw'], { ease: easeOut })
  const outroOpacity = useTransform(progress, [0.7, 0.82], [0, 1])
  const outroY = useTransform(progress, [0.7, 0.84], [30, 0])
  const outroVisible = useTransform(progress, value => value < 0.7 ? 'hidden' : 'visible')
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
            <motion.div initial={{ opacity: 0, y: 90 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.3, delay: 0.1, ease }}>
              <Sequence name="turn" count={95} width={1100} height={1400} progress={turn} still={still ? 94 : undefined} />
            </motion.div>
          </motion.div>
        </motion.div>

        <motion.div className="site-wrap opening-intro" style={still ? undefined : { x: introX, opacity: introOpacity, pointerEvents: introEvents, visibility: introVisible }}>
          <motion.p {...enter(0.35)} className="site-status">Available for work</motion.p>
          <h1 id="hero-title">
            <span className="rise"><motion.span initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ duration: 1, ease }}>Hi, I’m</motion.span></span>{' '}
            <span className="rise"><motion.span initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ duration: 1, delay: 0.09, ease }}>{personalInfo.name}.</motion.span></span>
          </h1>
          {/* Slides without fading, so the browser can count it as shown straight away. */}
          <motion.p {...enter(0)} initial={{ y: 28 }} className="opening-lead">I build mobile apps. I’m a React Native engineer in Bengaluru, working on the Best Buy app that millions of people use. Away from the keyboard it’s chess, music and travel.</motion.p>
          <motion.div {...enter(0.42)} className="site-actions">
            <a className="site-btn site-btn-main" href="#work" onClick={() => track('hero_projects_click')}>See my work<ArrowDown size={18} aria-hidden="true" /></a>
            <a className="site-btn site-btn-plain" href="/resume.pdf" download="Vishal_Resume.pdf" onClick={() => track('resume_download')}>Download resume</a>
          </motion.div>
        </motion.div>

        <motion.div className="opening-outro" style={still ? undefined : { opacity: outroOpacity, y: outroY, visibility: outroVisible }}>
          <p>This phone works. Everything on this page is inside it too.</p>
          <button type="button" className="site-btn site-btn-plain" onClick={onOpenPhone} onPointerEnter={onPhoneIntent} onFocus={onPhoneIntent}>Try the phone<ArrowRight size={18} aria-hidden="true" /></button>
        </motion.div>
      </div>
    </section>
  )
}
