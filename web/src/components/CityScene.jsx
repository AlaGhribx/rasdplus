import { useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useLocale } from '../context/contexts'
import useOnScreen from '../hooks/useOnScreen'
import { PIN_PATH, STATUSES } from '../lib/status'

const PAUSED_KEY = 'rasdplus.scene-paused'

// Storage can be blocked by the browser: the button then works for the current visit only.
const readPaused = () => {
  try {
    return localStorage.getItem(PAUSED_KEY) === '1'
  } catch {
    return false
  }
}

const savePaused = (paused) => {
  try {
    localStorage.setItem(PAUSED_KEY, paused ? '1' : '0')
  } catch {
    // Nothing to do: the choice is only not remembered.
  }
}

/** Dome on its drum, standing on the roof line `y`. */
function Dome({ x, y, r, className }) {
  return (
    <g className={className}>
      <path d={`M${x - r} ${y}a${r} ${r} 0 0 1 ${r * 2} 0Z`} />
      <path d={`M${x - 1.5} ${y - r - 8}h3v10h-3Z`} />
    </g>
  )
}

/** Opening with a round top; `y` is its base. */
function Arch({ x, y, width, height, className }) {
  const r = width / 2
  return <path d={`M${x - r} ${y}v${r - height}a${r} ${r} 0 0 1 ${width} 0V${y}Z`} className={className} />
}

function Palm({ x, y, height }) {
  const top = y - height
  return (
    <g>
      <path d={`M${x} ${y}q8 ${-height / 2} 2 ${-height}`} className="stroke-sand-deep" strokeWidth="8" strokeLinecap="round" />
      <g transform={`translate(${x + 2} ${top})`} className="fill-neutral-500">
        <path d="M0 2C-14-16-34-16-46 4-30-4-14-2 0 6Z" />
        <path d="M0 2C14-16 34-16 46 4 30-4 14-2 0 6Z" />
        <path d="M0 2C-20-6-38 8-40 30-28 14-14 8 0 8Z" className="fill-neutral-600" />
        <path d="M0 2C20-6 38 8 40 30 28 14 14 8 0 8Z" className="fill-neutral-600" />
        <path d="M0 4C-14-10-20-26-12-40-6-26 0-14 2 2Z" />
        <path d="M0 4C14-10 22-24 16-38 6-26 0-14-2 2Z" className="fill-neutral-400" />
      </g>
    </g>
  )
}

/** Pin of one state. The three are stacked on the lamp and only the resolved one shows without animation. */
function StoryPin({ status, className }) {
  const { color, glyph, glyphColor } = STATUSES[status]
  return (
    <g className={className}>
      <path d={PIN_PATH} style={{ fill: color }} stroke="#fff" strokeWidth="2" />
      <g className="origin-center [transform-box:fill-box] rtl:-scale-x-100">
        <path transform="translate(8 8.5) scale(1.17)" d={glyph} style={{ stroke: glyphColor }} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  )
}

/**
 * Decorative: the town hall and one object for each municipal service (lamp, pothole, bin, pipe).
 * The drawing is the end of the story: the lamp works again and its pin is resolved.
 * The `scene-*` classes animate that story in index.css, while the scene is on screen and the visitor has not paused it.
 */
export default function CityScene({ className = '' }) {
  const { t } = useLocale()
  const [ref, onScreen] = useOnScreen()
  const [paused, setPaused] = useState(readPaused)
  const Icon = paused ? Play : Pause

  const toggle = () => {
    savePaused(!paused)
    setPaused(!paused)
  }

  return (
    <div className={`relative w-full ${className}`}>
      <svg ref={ref} data-playing={onScreen && !paused} viewBox="0 70 640 396" fill="none" aria-hidden="true" className="scene h-auto w-full rtl:-scale-x-100">
        <defs>
          <linearGradient id="lamp-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--color-sand-light)" stopOpacity="0.6" />
            <stop offset="1" stopColor="var(--color-sand-light)" stopOpacity="0.04" />
          </linearGradient>
          <radialGradient id="lamp-halo">
            <stop offset="0" stopColor="var(--color-sand-light)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--color-sand-light)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Night sky */}
        <path d="M72 380a260 260 0 0 1 520 0Z" className="fill-neutral-800" />
        <g className="fill-neutral-400">
          <circle cx="150" cy="222" r="1.5" /><circle cx="250" cy="196" r="1.5" /><circle cx="418" cy="158" r="2" /><circle cx="472" cy="214" r="1.5" /><circle cx="384" cy="204" r="1.5" />
        </g>

        {/* Low houses */}
        <Palm x={50} y={380} height={136} />
        <g className="fill-sand-deep">
          <path d="M46 318h84v62H46Z" /><Dome x={72} y={318} r={22} /><Dome x={112} y={318} r={14} />
          <path d="M506 306h70v74h-70Z" /><Dome x={541} y={306} r={27} />
        </g>
        <g className="fill-sand-dark">
          <path d="M566 332h60v48h-60Z" /><Dome x={596} y={332} r={21} />
          <path d="M42 314h92v6H42ZM502 302h78v6h-78ZM562 328h68v6h-68Z" />
        </g>
        <Arch x={72} y={380} width={20} height={38} className="fill-neutral-900" />
        <Arch x={111} y={358} width={13} height={20} className="fill-sand-light" />
        <Arch x={528} y={380} width={20} height={40} className="fill-neutral-900" />
        <Arch x={555} y={350} width={13} height={22} className="fill-sand-light" />
        <Arch x={602} y={366} width={13} height={19} className="fill-neutral-900" />
        <Palm x={474} y={380} height={150} />

        {/* Town hall */}
        <path d="M318.5 78h3v56h-3Z" className="fill-neutral-300" />
        <path d="M321.5 80h40l-9 12 9 12h-40Z" className="scene-flag fill-brand" />
        <path d="M274 180a46 50 0 0 1 92 0Z" className="fill-sand-light" />
        <path d="M320 130a46 50 0 0 1 46 50h-24c0-24-8-42-22-50Z" className="fill-sand" />
        <path d="M278 180h84v24h-84Z" className="fill-sand" />
        <path d="M270 176h100v7H270Z" className="fill-sand-deep" />
        {[292, 311, 329, 348].map((x) => <Arch key={x} x={x} y={201} width={9} height={14} className="fill-neutral-900" />)}
        <path d="M206 246h228v128H206Z" className="fill-sand" />
        <path d="M200 238h240v10H200Z" className="fill-sand-deep" />
        <path d="M262 212h116v162H262Z" className="fill-sand-light" />
        <path d="M254 203h132v11H254Z" className="fill-sand-deep" />
        <Dome x={228} y={238} r={17} className="fill-sand-light" />
        <Dome x={412} y={238} r={17} className="fill-sand-light" />
        {[290, 320, 350].map((x) => <Arch key={x} x={x} y={262} width={16} height={30} className="fill-neutral-800" />)}
        <path d="M262 274h116v5H262Z" className="fill-sand" />
        {[221, 247, 393, 419].map((x) => (
          <g key={x}>
            <Arch x={x} y={374} width={21} height={86} className="fill-sand-deep" />
            <Arch x={x} y={346} width={13} height={48} className="fill-neutral-800" />
          </g>
        ))}
        <Arch x={320} y={374} width={56} height={86} className="fill-sand-deep" />
        <Arch x={320} y={374} width={42} height={76} className="fill-neutral-800" />
        <path d="M319 300h2v74h-2Z" className="fill-sand-deep" />
        <circle cx="313" cy="342" r="2.5" className="fill-sand-light" /><circle cx="327" cy="342" r="2.5" className="fill-sand-light" />
        <path d="M272 368h96v6h-96ZM262 374h116v8H262Z" className="fill-neutral-300" />

        {/* Pavement and street */}
        <rect y="380" width="640" height="14" rx="4" className="fill-neutral-500" />
        <rect y="392" width="640" height="72" rx="8" className="fill-neutral-700" />
        <path d="M20 429h36M92 429h36M452 429h36M524 429h36M596 429h24" className="stroke-neutral-400" strokeWidth="4" strokeLinecap="round" />

        {/* Roads: a pothole in the far lane, behind the van */}
        <g transform="translate(389 411) scale(0.8) translate(-389 -432)">
          <path d="M352 431c4-9 20-12 36-11 18-4 36 2 38 10 3 9-14 14-32 13-20 4-46-2-42-12Z" className="fill-neutral-500" />
          <path d="M360 432c4-6 18-8 30-7 14-3 28 1 29 6 1 6-12 8-26 8-16 2-36-1-33-7Z" className="fill-ink" />
          <path d="M352 431l-14-5-8 5M425 428l12-6 7 3M392 443l4 9" className="stroke-ink" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* Waste: a full bin */}
        <path d="M444 352c-2-11 8-17 15-13 5-9 19-7 20 4 8 0 9 7 7 11Z" className="fill-neutral-600" />
        <path d="M440 352h46l-5 36h-36Z" className="fill-neutral-300" />
        <path d="M436 347h54v7h-54Z" className="fill-neutral-400" />
        <path d="M454 360l1 21M463 360v21M472 360l-1 21" className="stroke-neutral-500" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="450" cy="389" r="4.5" className="fill-ink" /><circle cx="476" cy="389" r="4.5" className="fill-ink" />

        {/* Water: a leaking pipe */}
        <path d="M548 388v-14q0-9 9-9h40q9 0 9 9v14" className="stroke-neutral-300" strokeWidth="11" />
        <path d="M541 378h14v7h-14ZM599 378h14v7h-14ZM571 357h12v16h-12Z" className="fill-neutral-400" />
        <path d="M577 357v-9M568 347h18" className="stroke-brand" strokeWidth="4" strokeLinecap="round" />
        <path d="M590 374c4 6 5 8 5 10a5 5 0 0 1-10 0c0-2 1-4 5-10Z" className="scene-drip fill-white" />
        <ellipse cx="588" cy="399" rx="24" ry="5" className="fill-neutral-400" />

        {/* Lighting: the repaired lamp. Everything that shines goes out together. */}
        <g className="scene-light">
          <path d="M178 240h34l44 158H134Z" fill="url(#lamp-beam)" />
          <ellipse cx="195" cy="398" rx="62" ry="9" className="fill-sand-light" opacity="0.28" />
          <circle cx="195" cy="238" r="46" fill="url(#lamp-halo)" />
        </g>
        <path d="M156 388V244q0-18 18-18h14" className="stroke-neutral-300" strokeWidth="6" strokeLinecap="round" />
        <path d="M148 376h16l3 14h-22Z" className="fill-neutral-300" />
        <path d="M182 224h26l8 14h-42Z" className="fill-neutral-300" />
        <path d="M178 238h34a17 9 0 0 1-34 0Z" className="fill-neutral-600" />
        <path d="M178 238h34a17 9 0 0 1-34 0Z" className="scene-light fill-white" />

        {/* The municipal van, parked under the lamp */}
        <g transform="translate(0 8)">
          <g className="scene-van">
            <ellipse cx="240" cy="442" rx="66" ry="6" className="fill-ink" opacity="0.5" />
            <g className="scene-van-body">
              <path d="M180 418c0-7 4-10 11-11l13-20c2-4 5-6 10-6h78c6 0 9 3 9 9v46a4 4 0 0 1-4 4H184a4 4 0 0 1-4-4Z" className="fill-white" />
              <path d="M180 418h121v10H180Z" className="fill-sand" />
              <path d="M203 407l9-14c1-2 3-3 5-3h10v17ZM233 390h20v17h-20Z" className="fill-neutral-800" />
              <path d="M230 386v50M258 386v50" className="stroke-neutral-300" strokeWidth="2" />
              <path d="M180 430h7v6h-7Z" className="fill-sand-light" />
              <path d="M216 370h82M216 377h82M226 370v7M240 370v7M254 370v7M268 370v7M282 370v7" className="stroke-sand-deep" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="270" cy="404" r="7" className="fill-sand" />
            </g>
            {[208, 274].map((x) => (
              <g key={x} className="scene-wheel">
                <circle cx={x} cy="439" r="12" className="fill-ink" />
                <circle cx={x} cy="439" r="5" className="fill-neutral-300" />
                <path d={`M${x - 8} 439h16M${x} 431v16`} className="stroke-neutral-500" strokeWidth="1.5" strokeLinecap="round" />
              </g>
            ))}
          </g>
        </g>

        {/* The report, from received to resolved */}
        <g transform="translate(168.75 153) scale(1.75)">
          <StoryPin status="received" className="scene-pin-received opacity-0" />
          <StoryPin status="in_progress" className="scene-pin-progress opacity-0" />
          <StoryPin status="resolved" className="scene-pin-resolved" />
        </g>
      </svg>
      <button type="button" onClick={toggle} aria-label={t(paused ? 'playAnimation' : 'pauseAnimation')} className="group absolute end-0 top-0 flex size-11 items-center justify-center rounded-lg focus-visible:-outline-offset-2 motion-reduce:hidden print:hidden">
        <span className="flex size-7 items-center justify-center rounded-full bg-ink/80 text-neutral-200 ring-1 ring-white/30 transition-colors group-hover:bg-ink group-hover:text-white">
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
      </button>
    </div>
  )
}
