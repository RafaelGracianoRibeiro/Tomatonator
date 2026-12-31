import {
  TOMATO_STYLES,
  type TomatoArtStyleId,
} from '../engine/tomatoStyles'
import { cn } from '../lib/cn'

interface TomatoStyleSelectorProps {
  value: TomatoArtStyleId
  disabled?: boolean
  onChange: (style: TomatoArtStyleId) => void
}

function TomatoStyleMiniPreview({ style }: { style: TomatoArtStyleId }) {
  switch (style) {
    case 'realistic':
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="tom-real-grad" cx="35%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#ff7854" />
              <stop offset="35%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
          </defs>
          <ellipse cx="12" cy="13.5" rx="8.5" ry="7.4" fill="url(#tom-real-grad)" />
          <ellipse
            cx="9"
            cy="10.8"
            rx="2.3"
            ry="1.1"
            transform="rotate(-24 9 10.8)"
            fill="#ffffff"
            fillOpacity="0.65"
          />
          <path
            d="M12 4.5V7.5M12 7.5L8.2 6.5L10.3 8.8L12 7.5ZM12 7.5L15.8 6.5L13.7 8.8L12 7.5Z"
            stroke="#16a34a"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="#15803d"
          />
        </svg>
      )

    case 'cartoon':
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <ellipse
            cx="12"
            cy="13.6"
            rx="8"
            ry="6.8"
            fill="#ff2a2a"
            stroke="#18181b"
            strokeWidth="2.1"
          />
          <ellipse
            cx="8.8"
            cy="11.2"
            rx="2.1"
            ry="1.1"
            transform="rotate(-25 8.8 11.2)"
            fill="#ffffff"
          />
          <path
            d="M12 4.2L12.6 6.8L16 6.2L13.6 8.4L12 7.4L10.4 8.4L8 6.2L11.4 6.8Z"
            fill="#22c55e"
            stroke="#18181b"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      )

    case 'pixel':
      return (
        <svg
          viewBox="0 0 12 12"
          shapeRendering="crispEdges"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <rect x="5" y="1" width="2" height="2" fill="#22c55e" />
          <rect x="3" y="2" width="2" height="1" fill="#15803d" />
          <rect x="7" y="2" width="2" height="1" fill="#15803d" />
          <rect x="3" y="3" width="6" height="1" fill="#26070a" />
          <rect x="2" y="4" width="1" height="5" fill="#26070a" />
          <rect x="9" y="4" width="1" height="5" fill="#26070a" />
          <rect x="3" y="9" width="6" height="1" fill="#26070a" />
          <rect x="3" y="4" width="6" height="5" fill="#ef233c" />
          <rect x="4" y="5" width="1" height="1" fill="#ffffff" />
          <rect x="7" y="7" width="2" height="2" fill="#991b1b" />
        </svg>
      )

    case 'comic':
      return (
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <polygon
            points="12,1.5 14.5,5.2 19.5,3.8 18.2,8.5 22.5,11.5 18.5,14.5 20.2,19.5 15.2,18.2 12,22.2 8.8,18.2 3.8,19.5 5.5,14.5 1.5,11.5 5.8,8.5 4.5,3.8 9.5,5.2"
            fill="#facc15"
            stroke="#09090b"
            strokeWidth="1.4"
            strokeLinejoin="miter"
          />
          <circle
            cx="12"
            cy="12.4"
            r="5.2"
            fill="#e11d48"
            stroke="#09090b"
            strokeWidth="1.7"
          />
          <polygon points="8.7,11.2 11.4,8.6 12.2,9.8 9.6,12.2" fill="#ffffff" />
          <circle cx="14.2" cy="14.2" r="0.8" fill="#09090b" />
          <circle cx="12.2" cy="15.1" r="0.8" fill="#09090b" />
        </svg>
      )
  }
}

export function TomatoStyleSelector({
  value,
  disabled = false,
  onChange,
}: TomatoStyleSelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          Estilo do tomate
        </span>
        <span className="text-xs text-muted-foreground">
          {TOMATO_STYLES.find((s) => s.id === value)?.label}
        </span>
      </div>

      <div
        role="group"
        aria-label="Estilo artístico do tomate"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
      >
        {TOMATO_STYLES.map((option) => {
          const isSelected = option.id === value
          return (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              title={option.description}
              onClick={() => onChange(option.id)}
              className={cn(
                'inline-flex h-9 items-center justify-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                'disabled:pointer-events-none disabled:opacity-50',
                isSelected
                  ? 'border-accent/60 bg-accent-subtle text-foreground'
                  : 'border-border bg-surface text-muted-foreground hover:border-border-strong hover:bg-surface-subtle hover:text-foreground',
              )}
            >
              <TomatoStyleMiniPreview style={option.id} />
              <span className="truncate">{option.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
