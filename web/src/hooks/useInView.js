import { useEffect, useRef, useState } from 'react'

/**
 * Tells when an element enters the screen, once.
 * `phase` stays null until the observer answers, then is 'waiting' (below the screen) and 'seen'.
 * Hide content only while it is 'waiting': if the observer fails, everything remains visible.
 */
export default function useInView() {
  const ref = useRef(null)
  const [phase, setPhase] = useState(null)

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Already scrolled past, for instance after a jump to an anchor: nothing left to reveal.
        const seen = entry.isIntersecting || entry.boundingClientRect.bottom < 0
        setPhase(seen ? 'seen' : 'waiting')
        if (seen) observer.disconnect()
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return [ref, phase]
}
