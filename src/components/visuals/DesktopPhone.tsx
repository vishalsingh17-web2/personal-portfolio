import { useEffect, useRef, useState } from 'react'
import { IPhone3D } from './IPhone3D'
import { PhoneContent, type PhoneContentHandle } from '@/components/phone/PhoneContent'

// This module is only requested after the desktop layout is selected.
export default function DesktopPhone({ projectsRequest }: { projectsRequest: number }) {
  const phoneRef = useRef<PhoneContentHandle>(null)
  const [reading, setReading] = useState(false)
  useEffect(() => {
    if (projectsRequest > 0) phoneRef.current?.openProjects()
  }, [projectsRequest])

  return <IPhone3D reading={reading}><PhoneContent ref={phoneRef} isDesktop onScreenChange={screen => setReading(screen !== 'home')} /></IPhone3D>
}
