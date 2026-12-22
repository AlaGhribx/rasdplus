import useInView from '../hooks/useInView'

/** Lets its content rise once, when it scrolls into view. Content already on screen does not move. */
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children }) {
  const [ref, phase] = useInView()
  return (
    <Tag ref={ref} data-phase={phase} className={`reveal ${className}`} style={{ '--reveal-delay': `${delay}ms` }}>
      {children}
    </Tag>
  )
}
