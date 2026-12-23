import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { track } from '@vercel/analytics'
import { ArrowRight } from 'lucide-react'
import { personalInfo } from '@/data/portfolio-data'
import { FlatPhone, PhoneErrorBoundary } from '@/components/visuals/FlatPhone'
import { SiteHeader } from '@/components/site/SiteHeader'
import { SocialLinks } from '@/components/site/SocialLinks'
import { supportsWebGL } from '@/lib/webgl'
import type { View } from '@/lib/view'

const DesktopPhone = lazy(() => import('@/components/visuals/DesktopPhone'))

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.5 },
})

// The mobile view at desktop sizes: the interactive 3D phone, centred at full height.
export default function HeroWithPhone({ onViewChange }: { onViewChange: (view: View) => void }) {
  const [webgl] = useState(supportsWebGL)
  const shouldReduceMotion = useReducedMotion() ?? false
  const [projectsRequest, setProjectsRequest] = useState(0)
  const spotlightRef = useRef<HTMLDivElement>(null)

  // Mouse spotlight tracking
  useEffect(() => {
    if (shouldReduceMotion) return
    const handleMouseMove = (e: MouseEvent) => {
      if (spotlightRef.current) {
        spotlightRef.current.style.left = `${e.clientX}px`
        spotlightRef.current.style.top = `${e.clientY}px`
        spotlightRef.current.style.opacity = '1'
      }
    }
    const handleMouseLeave = () => {
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = '0'
      }
    }
    window.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseleave', handleMouseLeave)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [shouldReduceMotion])

  return (
    <div className="phone-view">
      <SiteHeader view="phone" onViewChange={onViewChange} />
      {/* Mouse spotlight glow */}
      <div
        ref={spotlightRef}
        className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300"
        style={{
          zIndex: 1,
          opacity: 0,
          width: '600px',
          height: '600px',
          background: 'radial-gradient(circle, rgba(243,236,218,0.07) 0%, rgba(243,236,218,0.03) 30%, transparent 70%)',
          filter: 'blur(30px)',
        }}
      />

      <div className="board" aria-hidden="true" />

      <main className="site-wrap phone-view-grid">
        <motion.div {...rise(0.2)} className="phone-view-intro">
          <p className="site-status">{personalInfo.location}</p>
          <h1>{personalInfo.name}<span>.</span></h1>
          <h2>{personalInfo.title}</h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.7, ease: 'easeOut' }}
          className="phone-view-stage"
        >
          {webgl ? (
            <PhoneErrorBoundary fallback={<FlatPhone projectsRequest={projectsRequest} />}>
              {/* A flat phone with the same content stands in, and works, until the 3D one is ready. */}
              <Suspense fallback={<FlatPhone projectsRequest={projectsRequest} />}>
                <DesktopPhone projectsRequest={projectsRequest} />
              </Suspense>
            </PhoneErrorBoundary>
          ) : <FlatPhone projectsRequest={projectsRequest} />}
        </motion.div>

        <motion.div {...rise(0.35)} className="phone-view-aside">
          <p>{personalInfo.proof}</p>
          <button
            type="button"
            className="site-btn site-btn-main"
            onClick={() => {
              track('hero_projects_click')
              setProjectsRequest(request => request + 1)
            }}
          >
            View projects <ArrowRight size={18} aria-hidden="true" />
          </button>
          <SocialLinks />
          <p className="phone-view-hint">Choose a section on the phone to explore my work.</p>
        </motion.div>
      </main>
    </div>
  )
}
