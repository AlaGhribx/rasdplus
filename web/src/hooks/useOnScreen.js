import { useEffect, useRef, useState } from 'react'

/** True while the element is on screen and the tab is visible. For the first appearance only, see useInView. */
export default function useOnScreen() {
  const ref = useRef(null)
  const [onScreen, setOnScreen] = useState(false)

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined
    let inside = false
    const update = () => setOnScreen(inside && !document.hidden)
    const observer = new IntersectionObserver((entries) => {
      inside = entries.at(-1).isIntersecting
      update()
    })
    observer.observe(ref.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  return [ref, onScreen]
}
