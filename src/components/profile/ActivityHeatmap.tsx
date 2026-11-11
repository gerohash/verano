import { useMemo } from 'react'
import { CalendarDays, Flame, Sun } from 'lucide-react'
import { buildHeatmap, type HeatmapLevel } from '../../data/profile'
import { cn } from '../../lib/cn'

const LEVEL_CLASSES: Record<HeatmapLevel, string> = {
  0: 'bg-[#151c2a]',
  1: 'bg-[#3b331d]',
  2: 'bg-[#6b5724]',
  3: 'bg-[#a58a39]',
  4: 'bg-gold',
}

const LEGEND_LEVELS: HeatmapLevel[] = [0, 1, 2, 3, 4]

interface ActivityHeatmapProps {
  seed: number
  userName: string
}

export function ActivityHeatmap({ seed, userName }: ActivityHeatmapProps) {
  const data = useMemo(() => buildHeatmap(seed), [seed])
  const averageLevel =
    data.days.reduce((total, day) => total + day.level, 0) / data.days.length

  return (
    <section className="card p-6 sm:p-7" aria-labelledby="heatmap-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Actividad</p>
          <h2
            id="heatmap-title"
            className="mt-1 text-[17px] font-semibold text-white"
          >
            Mapa de calor
          </h2>
          <p className="mt-1 text-[11px] text-muted">
            {data.activeDays === 0
              ? `Los 85 días de ${userName} están listos para empezar.`
              : `Los 85 días de ${userName}, día a día. Cada casilla es una historia.`}
          </p>
        </div>
        <span className="rounded-full border border-line bg-[#0d1320] px-2.5 py-1 text-[8.5px] font-medium uppercase tracking-[0.14em] text-muted">
          {data.activeDays === 0 ? 'Sin actividad · 85 días' : 'Temporada · 85 días'}
        </span>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center">
        <div className="min-w-0 overflow-x-auto pb-1">
          <div className="mx-auto w-full max-w-[420px]">
            <div
              role="img"
              aria-label={`Mapa de calor de ${userName}: ${data.activeDays} días activos de 85.`}
              className="mx-auto w-max"
            >
            <div className="mb-1 flex gap-[3px] sm:gap-1">
              {data.weeks.map((week, index) => (
                <div
                  key={`label-${index}`}
                  className="relative h-3 w-3 shrink-0 sm:w-5 lg:w-6"
                >
                  {week.monthLabel && (
                    <span className="absolute left-0 top-0 whitespace-nowrap text-[8px] font-medium uppercase tracking-[0.12em] text-muted">
                      {week.monthLabel}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-2 flex gap-[3px] sm:gap-1">
              {data.weeks.map((week, weekIndex) => (
                <div
                  key={`week-${weekIndex}`}
                  className="flex shrink-0 flex-col gap-[3px] sm:gap-1"
                >
                  {week.days.map((day, dayIndex) =>
                    day ? (
                      <span
                        key={day.index}
                        title={day.title}
                        className={cn(
                          'h-3 w-3 rounded-[3px] border border-white/[0.025] transition hover:ring-1 hover:ring-white/30 sm:h-5 sm:w-5 lg:h-6 lg:w-6',
                          LEVEL_CLASSES[day.level],
                        )}
                      />
                    ) : (
                      <span
                        key={`empty-${weekIndex}-${dayIndex}`}
                        aria-hidden="true"
                        className="h-3 w-3 sm:h-5 sm:w-5 lg:h-6 lg:w-6"
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[9.5px] text-muted">Cada columna es una semana.</p>
            <div className="flex items-center gap-1.5 text-[9px] text-muted">
              <span>Menos</span>
              {LEGEND_LEVELS.map((level) => (
                <span
                  key={level}
                  className={cn(
                    'h-2.5 w-2.5 rounded-[2px] border border-white/[0.025]',
                    LEVEL_CLASSES[level],
                  )}
                />
              ))}
              <span>Más</span>
            </div>
          </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line/70 bg-[#0c111c] p-4">
            <CalendarDays size={15} strokeWidth={1.7} className="text-gold" />
            <p className="mt-3 text-[9px] uppercase tracking-[0.14em] text-muted">
              Días activos
            </p>
            <p className="mt-1 text-[20px] font-semibold leading-none text-white">
              {data.activeDays}
              <span className="text-[11px] font-normal text-muted"> / 85</span>
            </p>
          </div>

          <div className="rounded-xl border border-line/70 bg-[#0c111c] p-4">
            <Flame size={15} strokeWidth={1.7} className="text-[#e08a7a]" />
            <p className="mt-3 text-[9px] uppercase tracking-[0.14em] text-muted">
              Mejor racha
            </p>
            <p className="mt-1 text-[20px] font-semibold leading-none text-white">
              {data.longestStreak}
              <span className="text-[11px] font-normal text-muted"> días</span>
            </p>
          </div>

          <div className="col-span-2 flex items-center gap-3 rounded-xl border border-line/70 bg-[#0c111c] p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-[#111622] text-gold">
              <Sun size={15} strokeWidth={1.7} />
            </span>
            <div>
              <p className="text-[9px] uppercase tracking-[0.14em] text-muted">
                Nivel de actividad
              </p>
              <p className="mt-1 text-[16px] font-semibold leading-none text-white">
                {averageLevel.toFixed(1)}
                <span className="text-[10px] font-normal text-muted"> / 4</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
