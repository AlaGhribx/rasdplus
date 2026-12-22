const BRAND = '/assets/brand'

/** Wordmark of the brand kit, black or white, always with a red "+". */
export default function Logo({ onDark = false, className = 'h-9' }) {
  return (
    <img
      src={onDark ? `${BRAND}/one-color/rasd-logo-23-white.svg` : `${BRAND}/D-black-red/rasd-logo-23.svg`}
      alt="Rasd+"
      width="612"
      height="200"
      className={`logo w-auto ${className}`}
    />
  )
}
