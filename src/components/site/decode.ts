type Reply = MessageEvent<{ id: number; bitmap?: ImageBitmap }>
const waiting = new Map<number, { file: Blob; resolve: (bitmap: ImageBitmap | PromiseLike<ImageBitmap>) => void; reject: () => void }>()
let workers: Worker[] | undefined
let count = 0

// Browsers without workers, or a worker that fails to start, decode on the page instead.
function start() {
  try {
    return Array.from({ length: 2 }, () => {
      const worker = new Worker(new URL('./decode.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: Reply) => {
        const job = waiting.get(data.id)
        waiting.delete(data.id)
        if (data.bitmap) job?.resolve(data.bitmap)
        else job?.reject()
      }
      worker.onerror = () => {
        workers = []
        waiting.forEach(job => job.resolve(createImageBitmap(job.file)))
        waiting.clear()
      }
      return worker
    })
  } catch {
    return []
  }
}

export function decode(file: Blob): Promise<ImageBitmap> {
  workers ??= start()
  if (!workers.length) return createImageBitmap(file)
  const id = ++count
  const worker = workers[id % workers.length]
  return new Promise((resolve, reject) => {
    waiting.set(id, { file, resolve, reject })
    worker.postMessage({ id, file })
  })
}

// Tried once, on a tiny black square. Some browsers show AVIF pictures but cannot decode them here.
let avif: Promise<boolean> | undefined
const SAMPLE = 'AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAAeAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAABAAAAAQAAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAmbWRhdAoLAgAABVV//Gr5gEAyDxAA8AI//hhDAAAIAYtKDw=='
export function canReadAvif() {
  return avif ??= decode(new Blob([Uint8Array.from(atob(SAMPLE), letter => letter.charCodeAt(0))], { type: 'image/avif' }))
    .then(bitmap => { bitmap.close(); return true }, () => false)
}
