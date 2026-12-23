// Turns picture files into bitmaps away from the page, so decoding never holds up a frame.
const scope = self as unknown as { onmessage: (event: MessageEvent<{ id: number; file: Blob }>) => void; postMessage(message: unknown, transfer?: Transferable[]): void }
scope.onmessage = async ({ data: { id, file } }) => {
  try {
    const bitmap = await createImageBitmap(file)
    scope.postMessage({ id, bitmap }, [bitmap])
  } catch {
    scope.postMessage({ id })
  }
}
