import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity as ActivityIcon, ArrowUpRight, RefreshCw } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import {
  formatActivityRelativeTime,
  type ActivityEvent,
} from '../../data/activity'
import { useActivityFeed } from '../../hooks/useActivityFeed'
import { cn } from '../../lib/cn'
import { Avatar } from '../ui/Avatar'

function activityCopy(event: ActivityEvent, assignedToName?: string) {
  switch (event.kind) {
    case 'mission':
      return (
        <>
          completó la misión{' '}
          <span className="text-white">“{event.title}”</span>
        </>
      )
    case 'mission-created':
      return (
        <>
          {assignedToName
            ? `creó una misión personal para ${assignedToName}: `
            : 'creó una nueva misión: '}
          <span className="text-white">“{event.title}”</span>
        </>
      )
    case 'achievement':
      return (
        <>
          desbloqueó el logro{' '}
          <span className="text-white">“{event.title}”</span>
        </>
      )
    case 'archive':
      return (
        <>
          subió un recuerdo al Archivo:{' '}
          <span className="text-white">“{event.title}”</span>
        </>
      )
  }
}

function EventMeta({ event, now }: { event: ActivityEvent; now: number }) {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9.5px] text-muted">
      <span>{formatActivityRelativeTime(event.occurredAt, now)}</span>

      {event.kind !== 'archive' && event.xp > 0 ? (
        <>
          <span className="text-white/20">·</span>
          <span className="text-gold">+{event.xp} XP</span>
        </>
      ) : null}

      {event.kind !== 'archive' && event.points > 0 ? (
        <>
          <span className="text-white/20">·</span>
          <span className="text-fog">+{event.points} pts</span>
        </>
      ) : null}

      {event.kind === 'archive' && event.mediaType ? (
        <>
          <span className="text-white/20">·</span>
          <span className="text-[#7cb8e8]">{event.mediaType}</span>
        </>
      ) : null}
    </div>
  )
}

export function ActivityFeed() {
  const { users } = useAuth()
  const { events, loading, error, live, refresh } = useActivityFeed()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(interval)
  }, [])

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="activity-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="activity-title"
              className="text-[15.5px] font-semibold text-white"
            >
              Actividad en vivo
            </h2>

            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.14em]',
                live
                  ? 'border-mint/20 bg-mint/[0.06] text-mint'
                  : 'border-line bg-[#111622] text-muted',
              )}
            >
              <span
                className="relative flex h-1.5 w-1.5"
                aria-hidden="true"
              >
                {live ? (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60" />
                ) : null}
                <span
                  className={cn(
                    'relative inline-flex h-1.5 w-1.5 rounded-full',
                    live ? 'bg-mint' : 'bg-muted',
                  )}
                />
              </span>
              {live ? 'En vivo' : 'Conectando'}
            </span>
          </div>

          <p className="mt-1 text-[10.5px] text-muted">
            Bitácora del grupo · últimos 15 movimientos
          </p>
        </div>

        <ActivityIcon
          size={17}
          strokeWidth={1.6}
          className="mt-0.5 text-muted"
        />
      </div>

      {loading && events.length === 0 ? (
        <div className="mt-4 space-y-2" aria-hidden="true">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="flex gap-3 px-2 py-2">
              <span className="h-7 w-7 shrink-0 animate-pulse rounded-full bg-line" />
              <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                <span className="block h-2.5 w-3/4 animate-pulse rounded bg-line" />
                <span className="block h-2 w-1/3 animate-pulse rounded bg-line/70" />
              </div>
            </div>
          ))}
        </div>
      ) : error && events.length === 0 ? (
        <div
          className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-line bg-[#0c111c] px-4 py-7 text-center"
          role="alert"
        >
          <p className="max-w-md text-[11.5px] leading-relaxed text-muted">
            {error}
          </p>
          <button
            type="button"
            onClick={refresh}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[10.5px] font-medium text-fog transition hover:border-warmLine hover:text-white"
          >
            <RefreshCw size={12} />
            Reintentar
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-line bg-[#0c111c] px-4 py-8 text-center">
          <ActivityIcon
            size={20}
            strokeWidth={1.6}
            className="text-muted/50"
          />
          <p className="mt-3 text-[12px] font-medium text-white">
            La bitácora está esperando
          </p>
          <p className="mt-1 max-w-md text-[10.5px] leading-relaxed text-muted">
            Cuando alguien cree o complete una misión, gane un logro o suba
            un recuerdo, va a aparecer acá.
          </p>
        </div>
      ) : (
        <ol className="-mx-2 mt-4 max-h-[360px] space-y-0.5 overflow-y-auto overscroll-contain pr-1 sm:max-h-[420px]">
          {events.map((event) => {
            const actor = users.find(
              (member) => member.profileId === event.actorProfileId,
            )
            const assignedTo = event.assignedToProfileId
              ? users.find(
                  (member) => member.profileId === event.assignedToProfileId,
                )
              : undefined
            const assignedToName = event.assignedToProfileId
              ? (assignedTo?.name ?? 'un integrante')
              : undefined

            return (
              <li key={event.id}>
                <Link
                  to={event.href}
                  className="group flex gap-3 rounded-xl px-2 py-3 transition hover:bg-white/[0.025]"
                >
                  {actor ? (
                    <Avatar user={actor} size="xs" />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-[#0d1320] text-[10px] text-muted">
                      ?
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                      <span className="font-medium text-white">
                        {actor?.name ?? 'Alguien'}
                      </span>{' '}
                      {activityCopy(event, assignedToName)}
                    </p>
                    <EventMeta event={event} now={now} />
                  </div>

                  <ArrowUpRight
                    size={12}
                    className="mt-1 shrink-0 text-muted opacity-0 transition group-hover:opacity-100"
                  />
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
