import { Component, useEffect, useRef, type ReactNode } from 'react'
import { PhoneContent, type PhoneContentHandle } from '@/components/phone/PhoneContent'

// Same portfolio UI in a plain CSS frame, for browsers that cannot run the 3D phone.
export function FlatPhone({ projectsRequest }: { projectsRequest: number }) {
  const phoneRef = useRef<PhoneContentHandle>(null)
  useEffect(() => {
    if (projectsRequest > 0) phoneRef.current?.openProjects()
  }, [projectsRequest])

  return <div className="phone-flat"><PhoneContent ref={phoneRef} isDesktop /></div>
}

// Catches a failed 3D download, model load, or WebGL start without losing the page.
export class PhoneErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}
