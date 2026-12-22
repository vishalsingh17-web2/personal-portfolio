import { useEffect, useRef } from 'react'
import { cancelFrame, frame, useMotionValue, useReducedMotion, useScroll, type MotionValue } from 'framer-motion'

type Offset = NonNullable<Parameters<typeof useScroll>[0]>['offset']

// Scrolling itself stays native. This only rounds off the steps of a mouse wheel: two short, even filters that
// trail the scroll by about 70 ms. A spring restarts on every scroll event, which shows as uneven steps.
const LAG = 35
function useFollow(value: MotionValue<number>) {
  const followed = useMotionValue(value.get())
  useEffect(() => {
    let first = value.get()
    let second = first
    let running = false
    let last = 0
    const tick = () => {
      // The screen's own clock. The library's is read a little earlier or later in each frame, which shows.
      const now = Number(document.timeline.currentTime)
      const delta = Math.min(50, now - last)
      last = now
      const target = value.get()
      const share = 1 - Math.exp(-delta / LAG)
      first += (target - first) * share
      second += (first - second) * share
      if (Math.abs(target - second) < 0.00005) {
        first = second = target
        running = false
        cancelFrame(tick)
      }
      followed.set(second)
    }
    const start = () => {
      if (running) return
      running = true
      last = Number(document.timeline.currentTime)
      frame.update(tick, true)
    }
    start()
    const stop = value.on('change', start)
    return () => { stop(); cancelFrame(tick) }
  }, [value, followed])
  return followed
}

export function useProgress<T extends HTMLElement>(offset: Offset) {
  const ref = useRef<T>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset })
  return [ref, useFollow(scrollYProgress)] as const
}

export const useStill = () => useReducedMotion() ?? false
