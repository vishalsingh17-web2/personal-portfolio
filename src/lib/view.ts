import { useCallback, useEffect, useState } from 'react'
import { track } from '@vercel/analytics'

// 'site' is the full desktop page, 'phone' is the interactive 3D phone. Narrow screens ignore both.
export type View = 'site' | 'phone'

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
export function useView() {
  const [view, setView] = useState(readView)
  useEffect(() => {
    const update = () => setView(readView())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  const changeView = useCallback((next: View) => {
    if (next === readView()) return
    const url = new URL(window.location.href)
    url.hash = ''
    if (next === 'phone') url.searchParams.set('view', 'mobile')
    else url.searchParams.delete('view')
    window.history.pushState({}, '', url)
    window.scrollTo({ top: 0, behavior: 'instant' })
    track('view_switch', { view: next })
    setView(next)
  }, [])
  return [view, changeView] as const
}
