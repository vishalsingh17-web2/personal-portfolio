import { useEffect, useRef } from 'react'
import { cancelFrame, frame, useMotionValue, useReducedMotion, useScroll, useSpring, type FrameData, type MotionValue } from 'framer-motion'

type Offset = NonNullable<Parameters<typeof useScroll>[0]>['offset']

// Scrolling itself stays native; the spring only takes the steps out of a mouse wheel.
export const useSmooth = (value: MotionValue<number>) => useSpring(value, { stiffness: 110, damping: 32, mass: 0.5, restDelta: 0.0005 })

// Follows `value`, but never faster than a full run in `seconds`: a quick flick of the scroll starts the
// motion and it plays out calmly. It picks up speed and slows down gently, and rests on whole `steps`.
export function usePaced(value: MotionValue<number>, seconds: number, steps: number) {
  const paced = useMotionValue(value.get())
  useEffect(() => {
    let speed = 0
    let running = false
    const tick = ({ delta }: FrameData) => {
      const dt = Math.min(delta, 34) / 1000
      const target = Math.round(value.get() * steps) / steps
      const gap = target - paced.get()
      const limit = 1 / seconds
      speed += (Math.max(-limit, Math.min(limit, gap * 5)) - speed) * Math.min(1, dt * 9)
      if (Math.abs(gap) < 0.0008 && Math.abs(speed) < 0.02) {
        paced.set(target)
        speed = 0
        running = false
        cancelFrame(tick)
      } else paced.set(Math.max(0, Math.min(1, paced.get() + speed * dt)))
    }
    const start = () => {
      if (running) return
      running = true
      frame.update(tick, true)
    }
    start()
    const stop = value.on('change', start)
    return () => { stop(); cancelFrame(tick) }
  }, [value, paced, seconds, steps])
  return paced
}

export function useProgress<T extends HTMLElement>(offset: Offset) {
  const ref = useRef<T>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset })
  return [ref, useSmooth(scrollYProgress)] as const
}

export const useStill = () => useReducedMotion() ?? false
