import { Github, Linkedin, Mail, Twitter } from 'lucide-react'
import { personalInfo } from '@/data/portfolio-data'

export const socials = [
  { label: 'GitHub', icon: Github, href: personalInfo.social.github },
  { label: 'LinkedIn', icon: Linkedin, href: personalInfo.social.linkedin },
  { label: 'Twitter', icon: Twitter, href: personalInfo.social.twitter },
  { label: 'Email', icon: Mail, href: `mailto:${personalInfo.email}` },
]
