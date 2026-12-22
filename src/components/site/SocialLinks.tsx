import { track } from '@vercel/analytics'
import { socials } from './socials'

export function SocialLinks() {
  return (
    <div className="site-socials">
      {socials.map(({ label, icon: Icon, href }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
          onClick={() => track('desktop_social_click', { platform: label })}><Icon size={20} aria-hidden="true" /></a>
      ))}
    </div>
  )
}
