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
