import { track } from '@vercel/analytics'
import { ArrowUpRight, Download } from 'lucide-react'
import { personalInfo } from '@/data/portfolio-data'

export function ResumeLinks() {
  return (
    <>
      <a className="site-btn site-btn-plain" href={personalInfo.resume} target="_blank" rel="noopener noreferrer" onClick={() => track('resume_view')}>View resume<ArrowUpRight size={18} aria-hidden="true" /></a>
      <a className="site-btn site-btn-plain" href={personalInfo.resume} download={personalInfo.resumeFile} onClick={() => track('resume_download')}>Download PDF<Download size={18} aria-hidden="true" /></a>
    </>
  )
}
