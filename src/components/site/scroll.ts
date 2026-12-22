import { useRef } from 'react'
import { useReducedMotion, useScroll, useSpring, type MotionValue } from 'framer-motion'

type Offset = NonNullable<Parameters<typeof useScroll>[0]>['offset']

// Scrolling itself stays native; the spring only takes the steps out of a mouse wheel.
export const useSmooth = (value: MotionValue<number>) => useSpring(value, { stiffness: 170, damping: 34, mass: 0.4, restDelta: 0.0005 })

export function useProgress<T extends HTMLElement>(offset: Offset) {
  const ref = useRef<T>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset })
  return [ref, useSmooth(scrollYProgress)] as const
}

export const useStill = () => useReducedMotion() ?? false
