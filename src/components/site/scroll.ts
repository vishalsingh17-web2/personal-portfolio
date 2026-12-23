import { useEffect, useRef, type RefObject } from 'react'
import { cancelFrame, frame, useMotionValue, useReducedMotion, type MotionValue } from 'framer-motion'

type Edge = `${'start' | 'end'} ${'start' | 'end' | `${number}%`}`
type Offset = readonly [Edge, Edge]

// Where an element sits in the page when nothing is stuck. A sticky one reports where it is stuck, so its place
// comes from its parent and the siblings before it.
function place(element: HTMLElement): number {
  if (getComputedStyle(element).position !== 'sticky' || !element.parentElement) return element.getBoundingClientRect().top + window.scrollY
  let top = place(element.parentElement)
  for (let before = element.previousElementSibling; before; before = before.previousElementSibling) top += (before as HTMLElement).offsetHeight
  return top
}

// One listener for the whole page. Positions are measured when the layout changes, not while scrolling: reading
// them in every frame costs more than everything else the page does.
const tracked = new Set<{ measure: () => void; update: (y: number) => void }>()
const updateAll = () => {
  const y = window.scrollY
  tracked.forEach(item => item.update(y))
}
const measureAll = () => {
  tracked.forEach(item => item.measure())
  updateAll()
}
let resized: ResizeObserver | undefined
function track(item: { measure: () => void; update: (y: number) => void }) {
  if (!tracked.size) {
    window.addEventListener('scroll', updateAll, { passive: true })
    window.addEventListener('resize', measureAll)
    resized = new ResizeObserver(measureAll)
    resized.observe(document.body)
  }
  tracked.add(item)
  item.measure()
  item.update(window.scrollY)
  return () => {
    tracked.delete(item)
    if (tracked.size) return
    window.removeEventListener('scroll', updateAll)
    window.removeEventListener('resize', measureAll)
    resized?.disconnect()
  }
}

// 0 when the element's first edge meets the first line on the screen, 1 when the second pair meets.
export function useElementProgress(ref: RefObject<HTMLElement | null>, [from, to]: Offset) {
  const progress = useMotionValue(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    let start = 0
    let end = 1
    const measure = () => {
      const top = place(element)
      const at = (edge: Edge) => {
        const [own, screen] = edge.split(' ')
        const line = screen === 'start' ? 0 : screen === 'end' ? 1 : parseFloat(screen) / 100
        return top + (own === 'end' ? element.offsetHeight : 0) - line * window.innerHeight
      }
      start = at(from)
      end = at(to)
    }
    return track({ measure, update: y => progress.set(Math.min(1, Math.max(0, (y - start) / (end - start || 1)))) })
  }, [ref, from, to, progress])
  return progress
}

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
  return [ref, useFollow(useElementProgress(ref, offset))] as const
}

export const useStill = () => useReducedMotion() ?? false
