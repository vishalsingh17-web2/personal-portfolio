import { lazy, Suspense, useState, useCallback } from 'react'
import { MotionConfig } from 'framer-motion'
import { Analytics } from '@vercel/analytics/react'
import { useIsDesktop, useView } from '@/lib/view'

const PhoneApp = lazy(() => import('./components/phone/PhoneApp'))
const PortfolioSite = lazy(() => import('./components/site/PortfolioSite'))
const HeroWithPhone = lazy(() => import('./components/sections/HeroWithPhone'))
const SplashScreen = lazy(() =>
  import('./components/visuals/SplashScreen').then((module) => ({
    default: module.SplashScreen,
  }))
)

function App() {
  const isDesktop = useIsDesktop()
  const [view, changeView] = useView()
  // The desktop page opens straight away; only the phone layouts have a splash.
  const [showSplash, setShowSplash] = useState(!isDesktop || view === 'phone')
  const handleSplashComplete = useCallback(() => setShowSplash(false), [])

  return (
    <MotionConfig reducedMotion="user">
      <Analytics />
      <Suspense fallback={<div className="h-[100dvh] w-screen bg-[#030712] lg:bg-[#164334]" />}>
        {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
        {!isDesktop ? <PhoneApp />
          : view === 'site' ? <PortfolioSite onViewChange={changeView} />
          : <HeroWithPhone onViewChange={changeView} />}
      </Suspense>
    </MotionConfig>
  )
}

export default App
