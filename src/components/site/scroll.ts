import { useRef } from 'react'
import { useReducedMotion, useScroll, useSpring } from 'framer-motion'

type Offset = NonNullable<Parameters<typeof useScroll>[0]>['offset']

// Scrolling itself stays native. The spring only rounds off the steps of a mouse wheel and trails the scroll by
// less than a tenth of a second; anything slower looks out of step with the page.
const spring = { stiffness: 300, damping: 26, mass: 0.4, restDelta: 0.0002 }

export function useProgress<T extends HTMLElement>(offset: Offset) {
  const ref = useRef<T>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset })
  return [ref, useSpring(scrollYProgress, spring)] as const
}

export const useStill = () => useReducedMotion() ?? false
