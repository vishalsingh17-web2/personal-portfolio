import { renderToString } from 'react-dom/server'
import { MotionConfig } from 'framer-motion'
import PhoneApp from '@/components/phone/PhoneApp'
import { pages, pathOf, screens, siteUrl, titleOf } from '@/lib/route'

// Run by scripts/prerender.mjs at build time: every screen as HTML, with the words its <head> needs.
export const prerendered = screens.map(screen => ({
  path: pathOf(screen),
  title: titleOf(screen),
  description: pages[screen].description,
  canonical: siteUrl + pathOf(pages[screen].ownPage ? screen : 'home'),
  html: renderToString(<MotionConfig reducedMotion="user"><PhoneApp startOn={screen} /></MotionConfig>),
}))
