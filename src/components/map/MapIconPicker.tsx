import { MAP_ICONS, type MapIconFile } from '../../data/map'
import { cn } from '../../lib/cn'

interface MapIconPickerProps {
  value: MapIconFile
  onChange: (icon: MapIconFile) => void
  className?: string
}

export function MapIconPicker({
  value,
  onChange,
  className,
}: MapIconPickerProps) {
  return (
    <div
      role="group"
      aria-label="Ícono del mapa"
      className={cn('grid grid-cols-4 gap-2 sm:grid-cols-7', className)}
    >
      {MAP_ICONS.map((option) => {
        const active = value === option.file
        return (
          <button
            key={option.file}
            type="button"
            aria-pressed={active}
            title={`${option.label} · ${option.description}`}
            onClick={() => onChange(option.file)}
            className={cn(
              'flex min-w-0 flex-col items-center gap-1 rounded-xl border px-1.5 py-2 transition',
              active
                ? 'bg-white/[0.06]'
                : 'border-line/70 bg-[#0a0f19] hover:border-[#2a3648] hover:bg-white/[0.03]',
            )}
            style={{
              borderColor: active ? option.color : undefined,
              boxShadow: active ? `0 0 0 1px ${option.color}33, 0 0 22px -12px ${option.color}` : undefined,
            }}
          >
            <img
              src={`/map-icons/${option.file}`}
              alt=""
              className="h-8 w-8 object-contain"
              draggable={false}
            />
            <span
              className={cn(
                'w-full truncate text-center text-[8.5px] font-semibold leading-tight',
                active ? 'text-white' : 'text-muted',
              )}
            >
              {option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
