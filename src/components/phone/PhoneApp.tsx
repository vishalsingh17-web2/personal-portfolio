import { PhoneContent } from './PhoneContent'

// Phones and tablets: the phone interface fills the screen, with no 3D.
export default function PhoneApp() {
  return (
    <div
      className="fixed inset-0 bg-black"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}
    >
      <PhoneContent />
    </div>
  )
}
