import { personalInfo } from '@/data/portfolio-data'

// Every screen of the phone layout has its own address. scripts/prerender.mjs writes a page for each of them.
export const screens = ['home', 'experience', 'projects', 'resume', 'about', 'education', 'contact'] as const
export type Screen = typeof screens[number]

// No address to read while the pages are being built.
export const readScreen = (): Screen => typeof window === 'undefined' ? 'home' : screens.find(screen => screen === window.location.pathname.replace(/\/+$/, '').slice(1)) ?? 'home'
export const pathOf = (screen: Screen) => screen === 'home' ? '/' : `/${screen}`

// The desktop page shows the same content as sections, so the same links work there.
export const sectionOf: Record<Screen, string> = { home: 'top', experience: 'work', projects: 'projects', resume: 'top', about: 'about', education: 'about', contact: 'contact' }

export const siteUrl = 'https://vishalsingh.vercel.app'
export const siteTitle = `${personalInfo.name} - ${personalInfo.title}`

// What search engines and link previews show for each address. ownPage: listed in search by itself; the rest point to the home page.
export const pages: Record<Screen, { name?: string; description: string; ownPage?: boolean }> = {
  home: { description: `${personalInfo.name}, React Native and mobile engineer in Bengaluru, working on the Best Buy app, which serves more than 50 million users.`, ownPage: true },
  experience: { name: 'Experience', description: `Where ${personalInfo.name} has worked: React Native, Swift and Kotlin on the Best Buy app, three years of client apps at Affinsys AI, and Flutter at TreeVed.`, ownPage: true },
  projects: { name: 'Projects', description: `Side projects by ${personalInfo.name}: a personal cloud server first run on an Android phone, fall detection from motion sensors, and IoT smart farming.`, ownPage: true },
  about: { name: 'About', description: `About ${personalInfo.name}, a mobile engineer in Bengaluru with more than four years in React Native, Flutter, and native Android and iOS.`, ownPage: true },
  resume: { name: 'Resume', description: `The resume of ${personalInfo.name}, React Native and mobile engineer in Bengaluru, to view or download.` },
  education: { name: 'Education', description: `${personalInfo.name} studied Electronics and Communication Engineering at VIT, Vellore.` },
  contact: { name: 'Contact', description: `Write to ${personalInfo.name}, React Native and mobile engineer in Bengaluru.` },
}
export const titleOf = (screen: Screen) => pages[screen].name ? `${pages[screen].name} - ${siteTitle.replace(' - ', ', ')}` : siteTitle
