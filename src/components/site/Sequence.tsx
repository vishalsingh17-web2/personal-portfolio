import { useEffect, useRef } from 'react'
import { useMotionValueEvent, type MotionValue } from 'framer-motion'
import { canReadAvif, decode as decodeFile } from './decode'
import { join, pump, type Scene } from './loader'

const AHEAD = 12 // decoded frames kept in the direction of travel
const BEHIND = 5
const VERSION = 1 // Browsers keep frames for a year. Raise this after rendering a scene again.
const url = (name: string, index: number, type: string) => `/images/${name}/${String(index).padStart(2, '0')}.${type}?v=${VERSION}`

// Plays pre-rendered Blender frames as `progress` runs from 0 to 1. Files are fetched when the canvas
// comes near (see loader.ts), and only the frames around the current one stay decoded.
// The in-between frames wait for the first scroll, so they do not weigh on opening the page.
// `dense` is the number of AVIF frames, for scenes that have them. Browsers that cannot read AVIF get the `count` WebP ones.
export function Sequence({ name, count, dense, width, height, progress, still, className }: {
  name: string; count: number; dense?: number; width: number; height: number; progress: MotionValue<number>; still?: number; className?: string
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
    const asked = new Set<number>()
    const abort = new AbortController()
    let current = -1
    let position = 0
    let drawn = -1
    let near = false
    let forward = true
    let total = count
    let type = 'webp'
    let stride = 1 // every second frame is enough when the scene passes quickly
    const wanted = (index: number) => {
      if (index % stride) return false
      const ahead = forward ? index - current : current - index
      return ahead <= AHEAD && ahead >= -BEHIND
    }

    // Between two frames both are mixed, so slow playback has no visible steps.
    const draw = () => {
      let low = Math.floor(position)
      if (stride > 1 && !frames.has(low)) low -= low % stride
      const high = frames.has(low + 1) ? low + 1 : low + stride
      const a = frames.get(low)
      const b = frames.get(high)
      const share = (position - low) / (high - low)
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
      const before = position
      position = still === undefined ? Math.min(1, Math.max(0, value)) * (total - 1) : Math.round(still * (total - 1) / (count - 1))
      stride = type === 'avif' && Math.abs(position - before) > 1.2 ? 2 : 1
      const next = Math.round(position)
      if (next === current) return draw()
      forward = next > current
      current = next
      update()
    }
    const get = async (index: number) => {
      try {
        const response = await fetch(url(name, index, type), { signal: abort.signal })
        if (response.ok) { files[index] = await response.blob(); if (wanted(index) || !frames.size) update() }
      } catch { /* Asked for again the next time the scene comes near. */ }
      asked.delete(index)
    }
    const scene: Scene = { near: false, queue: [], get: index => { asked.add(index); return get(index) } }
    const load = async () => {
      if (dense && type === 'webp' && await canReadAvif()) {
        total = dense
        type = 'avif'
        show.current(progress.get())
      }
      if (abort.signal.aborted) return
      const first = type === 'avif' ? 4 : 2
      const steps = still !== undefined ? [] : [16, 8, 4, 2, 1]
      const order = steps.flatMap((step, rank) => Array.from({ length: total }, (_, index) => ({ index, rank, later: index % first > 0 })).filter(({ index }) => index % step === 0 && (!rank || index % steps[rank - 1])))
      scene.queue = [{ index: current, rank: -1, later: false }, ...order.filter(({ index }) => index !== current)].filter(({ index }) => !files[index] && !asked.has(index))
      pump()
    }
    show.current(progress.get())
    const observer = new IntersectionObserver(([entry]) => {
      const was = near
      near = scene.near = entry.isIntersecting
      if (near && !was) { drawn = -1; void load() }
      update()
    }, { rootMargin: '120% 0px' })
    const leave = join(scene)
    observer.observe(element)
    return () => {
      abort.abort()
      observer.disconnect()
      leave()
      show.current = () => {}
      frames.forEach(frame => frame.close())
    }
  }, [name, count, dense, width, height, progress, still])

  return <canvas ref={canvas} className={className} width={width} height={height} aria-hidden="true" />
}
