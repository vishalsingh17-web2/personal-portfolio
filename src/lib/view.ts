import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { track } from '@vercel/analytics'
import { pathOf, type Screen } from './route'

// 'site' is the full desktop page, 'phone' is the interactive 3D phone. Narrow screens ignore both.
export type View = 'site' | 'phone'

// Loaded ahead of the switch, so the two views can cross-fade instead of flashing a blank page.
const loaders = { site: () => import('@/components/site/PortfolioSite'), phone: () => import('@/components/sections/HeroWithPhone') }
export const preloadPhoneView = () => { void loaders.phone().catch(() => {}) }

const DESKTOP = '(min-width: 1024px)'

const readView = (): View => new URLSearchParams(window.location.search).get('view') === 'mobile' ? 'phone' : 'site'

export function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP).matches)
  useEffect(() => {
    const query = window.matchMedia(DESKTOP)
    const update = () => setIsDesktop(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return isDesktop
}

// The view lives in the URL, so a link can open either one and Back returns to the last.
// The phone can be opened on a given screen.
export function useView() {
  const [view, setView] = useState(readView)
  useEffect(() => {
    const update = () => setView(readView())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  const changeView = useCallback((next: View, screen: Screen = 'home') => {
    if (next === readView()) return
    const url = new URL(window.location.href)
    url.hash = ''
    url.pathname = pathOf(next === 'phone' ? screen : 'home')
    if (next === 'phone') url.searchParams.set('view', 'mobile')
    else url.searchParams.delete('view')
    window.history.pushState({}, '', url)
    track('view_switch', { view: next })
    const show = () => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      flushSync(() => setView(next))
    }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    void loaders[next]().catch(() => {}).then(() => {
      if (document.startViewTransition && !calm) document.startViewTransition(show)
      else show()
    })
  }, [])
  return [view, changeView] as const
}
