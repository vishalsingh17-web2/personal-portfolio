import type { Screen } from '@/lib/route'
import { PhoneContent } from './PhoneContent'

// Phones and tablets: the phone interface fills the screen, with no 3D. startOn is set when the pages are built.
export default function PhoneApp({ startOn }: { startOn?: Screen }) {
  return (
    <div
      className="fixed inset-0 bg-black"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}
    >
      <PhoneContent startOn={startOn} />
    </div>
  )
}
