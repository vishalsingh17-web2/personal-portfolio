import { Code2, Github, Linkedin, Mail } from 'lucide-react'
import { personalInfo } from '@/data/portfolio-data'
import { XIcon } from '@/components/icons'

export const socials = [
  { label: 'GitHub', icon: Github, href: personalInfo.social.github },
  { label: 'LinkedIn', icon: Linkedin, href: personalInfo.social.linkedin },
  { label: 'LeetCode', icon: Code2, href: personalInfo.social.leetcode },
  { label: 'X', icon: XIcon, href: personalInfo.social.x },
  { label: 'Email', icon: Mail, href: `mailto:${personalInfo.email}` },
]
