import { personalInfo } from '@/data/portfolio-data'

// Every screen of the phone layout has its own address. vercel.json serves the page at each of them.
export const screens = ['home', 'experience', 'projects', 'resume', 'about', 'education', 'contact'] as const
export type Screen = typeof screens[number]

export const readScreen = (): Screen => screens.find(screen => screen === window.location.pathname.replace(/\/+$/, '').slice(1)) ?? 'home'
export const pathOf = (screen: Screen) => screen === 'home' ? '/' : `/${screen}`

// The desktop page shows the same content as sections, so the same links work there.
export const sectionOf: Record<Screen, string> = { home: 'top', experience: 'work', projects: 'projects', resume: 'top', about: 'about', education: 'about', contact: 'contact' }

export const siteTitle = `${personalInfo.name} - ${personalInfo.title}`
