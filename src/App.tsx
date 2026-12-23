import { lazy, Suspense, useLayoutEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { Analytics } from '@vercel/analytics/react'
import { useIsDesktop, useView } from '@/lib/view'

const PhoneApp = lazy(() => import('./components/phone/PhoneApp'))
const PortfolioSite = lazy(() => import('./components/site/PortfolioSite'))
const HeroWithPhone = lazy(() => import('./components/sections/HeroWithPhone'))

// index.html shows the first screen's words while the code loads. They leave once the real page is in place.
function RemoveBootScreen() {
  useLayoutEffect(() => document.getElementById('boot')?.remove(), [])
  return null
}

function App() {
  const isDesktop = useIsDesktop()
  const [view, changeView] = useView()

  return (
    <MotionConfig reducedMotion="user">
      <Analytics />
      <Suspense fallback={null}>
        {!isDesktop ? <PhoneApp />
          : view === 'site' ? <PortfolioSite onViewChange={changeView} />
          : <HeroWithPhone onViewChange={changeView} />}
        <RemoveBootScreen />
      </Suspense>
    </MotionConfig>
  )
}

export default App
