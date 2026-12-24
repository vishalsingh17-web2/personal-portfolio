// One queue for the files of every scene. The scenes near the screen share it: a few frames spread over each scene
// come first, then every second frame, and the in-between ones last, so a quick scroll never waits for those.
export interface Entry { index: number; rank: number; later: boolean } // later: only after the first scroll
export interface Scene { near: boolean; queue: Entry[]; get: (index: number) => Promise<void> }

const AT_ONCE = 16
const scenes = new Set<Scene>()
let running = 0
let scrolled = false

export function pump() {
  while (running < AT_ONCE) {
    let best: Scene | undefined
    for (const scene of scenes) {
      const entry = scene.queue[0]
      if (!scene.near || !entry || (entry.later && !scrolled)) continue
      if (!best || entry.rank < best.queue[0].rank) best = scene
    }
    const entry = best?.queue.shift()
    if (!best || !entry) return
    running++
    void best.get(entry.index).finally(() => { running--; pump() })
  }
}

export function join(scene: Scene) {
  scenes.add(scene)
  if (!scrolled) {
    scrolled = window.scrollY > 0
    window.addEventListener('scroll', start, { passive: true })
  }
  return () => {
    scenes.delete(scene)
    if (!scenes.size) window.removeEventListener('scroll', start)
  }
}

function start() {
  scrolled = true
  window.removeEventListener('scroll', start)
  pump()
}
