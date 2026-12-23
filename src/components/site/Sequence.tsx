import { useEffect, useRef } from 'react'
import { useMotionValueEvent, type MotionValue } from 'framer-motion'
import { decode as decodeFile } from './decode'

const AHEAD = 12 // decoded frames kept in the direction of travel
const BEHIND = 5
const url = (name: string, index: number) => `/images/${name}/${String(index).padStart(2, '0')}.webp`

// Plays pre-rendered Blender frames as `progress` runs from 0 to 1. Files are fetched when the canvas
// comes near, every eighth frame first, and only the frames around the current one stay decoded.
// The in-between frames wait for the first scroll, so they do not weigh on opening the page.
export function Sequence({ name, count, width, height, progress, still, className }: {
  name: string; count: number; width: number; height: number; progress: MotionValue<number>; still?: number; className?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const show = useRef<(value: number) => void>(() => {})
  useMotionValueEvent(progress, 'change', value => show.current(value))

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    const files: (Blob | undefined)[] = []
    const frames = new Map<number, ImageBitmap>()
    const decoding = new Set<number>()
    const abort = new AbortController()
    let current = -1
    let position = 0
    let drawn = -1
    let near = false
    let forward = true
    const wanted = (index: number) => {
      const ahead = forward ? index - current : current - index
      return ahead <= AHEAD && ahead >= -BEHIND
    }

    // Between two frames both are mixed, so slow playback has no visible steps.
    const draw = () => {
      const low = Math.floor(position)
      const a = frames.get(low)
      const b = frames.get(low + 1)
      const share = position - low
      if (a && (b || share < 0.01)) {
        if (drawn === position) return
        drawn = position
        context.clearRect(0, 0, width, height)
        context.globalAlpha = 1 - share
        context.drawImage(a, 0, 0, width, height)
        if (b && share >= 0.01) {
          context.globalCompositeOperation = 'lighter'
          context.globalAlpha = share
          context.drawImage(b, 0, 0, width, height)
          context.globalCompositeOperation = 'source-over'
        }
        context.globalAlpha = 1
        return
      }
      let best = -1
      for (const index of frames.keys()) if (best < 0 || Math.abs(index - position) < Math.abs(best - position)) best = index
      const frame = frames.get(best)
      if (!frame || best === drawn) return
      drawn = best
      context.clearRect(0, 0, width, height)
      context.drawImage(frame, 0, 0, width, height)
    }
    const decode = async (index: number) => {
      const file = files[index]
      if (!file || frames.has(index) || decoding.has(index)) return
      decoding.add(index)
      try {
        const frame = await decodeFile(file)
        if (abort.signal.aborted || !near || !wanted(index)) frame.close()
        else { frames.set(index, frame); draw() }
      } catch { /* A damaged frame is skipped; its neighbours stand in. */ }
      decoding.delete(index)
    }
    const update = () => {
      for (const [index, frame] of frames) {
        if (near && wanted(index)) continue
        frame.close()
        frames.delete(index)
      }
      if (!near) return
      draw()
      for (let step = 0; step <= AHEAD; step++) for (const index of [current + step, current - step]) if (wanted(index)) void decode(index)
    }
    show.current = value => {
      position = still ?? Math.min(1, Math.max(0, value)) * (count - 1)
      const next = Math.round(position)
      if (next === current) return draw()
      forward = next > current
      current = next
      update()
    }
    const load = async () => {
      const order = still !== undefined ? [still] : [current, ...[8, 4, 2, 1].flatMap(step => Array.from({ length: count }, (_, i) => i).filter(i => i % step === 0))]
      const queue = [...new Set(order)].filter(index => !files[index])
      let scrolled = window.scrollY > 0
      const next = async (): Promise<void> => {
        if (!scrolled && queue[0] % 2) {
          await new Promise(resolve => window.addEventListener('scroll', resolve, { once: true, signal: abort.signal }))
          scrolled = true
        }
        const index = queue.shift()
        if (index === undefined) return
        try {
          const response = await fetch(url(name, index), { signal: abort.signal })
          if (response.ok) { files[index] = await response.blob(); if (wanted(index) || !frames.size) update() }
        } catch { if (abort.signal.aborted) return }
        return next()
      }
      await Promise.all(Array.from({ length: 6 }, next))
    }
    show.current(progress.get())
    const observer = new IntersectionObserver(([entry]) => {
      const was = near
      near = entry.isIntersecting
      if (near && !was) { drawn = -1; void load() }
      update()
    }, { rootMargin: '120% 0px' })
    observer.observe(element)
    return () => {
      abort.abort()
      observer.disconnect()
      show.current = () => {}
      frames.forEach(frame => frame.close())
    }
  }, [name, count, width, height, progress, still])

  return <canvas ref={canvas} className={className} width={width} height={height} aria-hidden="true" />
}
