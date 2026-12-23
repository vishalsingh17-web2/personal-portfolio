import type { ReactNode } from 'react'
import { motion, useTransform, type MotionValue } from 'framer-motion'
import { useProgress, useStill } from './scroll'

// Moves at its own speed while it crosses the screen; `by` is the distance in px each way.
export function Drift({ by, x = false, className, children }: { by: number; x?: boolean; className?: string; children: ReactNode }) {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLDivElement>(['start end', 'end start'])
  const shift = useTransform(progress, [0, 1], still ? [0, 0] : [by, -by])
  return <div ref={ref} className={className} style={{ position: 'relative' }}><motion.div style={x ? { x: shift } : { y: shift }}>{children}</motion.div></div>
}

// A heading that rises out of its own line the first time it is seen.
export function Rise({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <span className="rise">
      <motion.span initial={{ y: '105%' }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }}
        transition={{ duration: 0.9, delay, ease: [0.2, 0.8, 0.2, 1] }}>{children}</motion.span>
    </span>
  )
}

function Word({ progress, from, to, children }: { progress: MotionValue<number>; from: number; to: number; children: string }) {
  const opacity = useTransform(progress, [from, to], [0.62, 1]) // the dimmest still reads clearly
  return <><motion.span style={{ opacity }}>{children}</motion.span>{' '}</>
}

// A statement that lights up word by word as it is read past.
export function Statement({ children }: { children: string }) {
  const still = useStill()
  const [ref, progress] = useProgress<HTMLParagraphElement>(['start 82%', 'end 45%'])
  const words = children.split(' ')
  return (
    <p ref={ref} className="statement">
      {still ? children : words.map((word, index) => <Word key={index} progress={progress} from={index / words.length} to={Math.min(1, (index + 3) / words.length)}>{word}</Word>)}
    </p>
  )
}
