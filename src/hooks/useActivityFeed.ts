import { useCallback, useEffect, useRef, useState } from 'react'
import type { ActivityEvent } from '../data/activity'
import type { ArchiveMediaType } from '../data/archive'
import { useAuth } from '../context/AuthContext'
import { supabase, supabaseErrorMessage } from '../lib/supabase'

interface MissionStateRow {
  mission_id: string
  user_id: string
  completed_at: string | null
}

interface MissionLookupRow {
  id: string
  title: string
  points: number
  xp: number
  created_at: string | null
  created_by: string | null
  assigned_to: string | null
}

interface AchievementAwardRow {
  achievement_id: string
  user_id: string
  awarded_at: string
}

interface AchievementLookupRow {
  id: string
  title: string
  points: number
  xp: number
}

interface ArchiveRow {
  id: string
  title: string
  author_id: string
  created_at: string
  type: string
}

const FEED_LIMIT = 15

/**
 * Combina los últimos movimientos de misiones, logros y Archivo.
 * No existe una tabla `activity_logs`, así que se consultan las fuentes
 * originales y se normalizan en una sola lista.
 */
async function fetchActivityFeed(): Promise<ActivityEvent[]> {
  const client = supabase
  if (!client) throw new Error('Supabase no está configurado.')

  const [missionStates, missions, awards, achievements, archive] =
    await Promise.all([
      client
        .from('mission_states')
        .select('mission_id, user_id, completed_at')
        .eq('status', 'done')
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(FEED_LIMIT),
      client
        .from('missions')
        .select('id, title, points, xp, created_at, created_by, assigned_to'),
      client
        .from('achievement_awards')
        .select('achievement_id, user_id, awarded_at')
        .order('awarded_at', { ascending: false })
        .limit(FEED_LIMIT),
      client.from('achievements').select('id, title, points, xp'),
      client
        .from('archive_items')
        .select('id, title, author_id, created_at, type')
        .order('created_at', { ascending: false })
        .limit(FEED_LIMIT),
    ])

  const error =
    missionStates.error ??
    missions.error ??
    awards.error ??
    achievements.error ??
    archive.error

  if (error) throw error

  const missionRows = (missionStates.data ?? []) as MissionStateRow[]
  const missionLookup = new Map(
    ((missions.data ?? []) as MissionLookupRow[]).map((mission) => [
      mission.id,
      mission,
    ]),
  )
  const awardRows = (awards.data ?? []) as AchievementAwardRow[]
  const achievementLookup = new Map(
    ((achievements.data ?? []) as AchievementLookupRow[]).map(
      (achievement) => [achievement.id, achievement],
    ),
  )
  const archiveRows = (archive.data ?? []) as ArchiveRow[]

  const events: ActivityEvent[] = []

  for (const row of missionRows) {
    if (!row.completed_at) continue
    const mission = missionLookup.get(row.mission_id)

    events.push({
      id: `mission-${row.mission_id}-${row.user_id}`,
      kind: 'mission',
      actorProfileId: row.user_id,
      occurredAt: row.completed_at,
      title: mission?.title ?? 'Misión eliminada',
      xp: mission?.xp ?? 0,
      points: mission?.points ?? 0,
      href: '/misiones',
    })
  }

  for (const mission of missionLookup.values()) {
    if (!mission.created_by || !mission.created_at) continue

    events.push({
      id: `mission-created-${mission.id}`,
      kind: 'mission-created',
      actorProfileId: mission.created_by,
      occurredAt: mission.created_at,
      title: mission.title,
      xp: 0,
      points: 0,
      assignedToProfileId: mission.assigned_to ?? undefined,
      href: '/misiones',
    })
  }

  for (const row of awardRows) {
    const achievement = achievementLookup.get(row.achievement_id)

    events.push({
      id: `achievement-${row.achievement_id}-${row.user_id}`,
      kind: 'achievement',
      actorProfileId: row.user_id,
      occurredAt: row.awarded_at,
      title: achievement?.title ?? 'Logro eliminado',
      xp: achievement?.xp ?? 0,
      points: achievement?.points ?? 0,
      href: '/logros',
    })
  }

  for (const row of archiveRows) {
    events.push({
      id: `archive-${row.id}`,
      kind: 'archive',
      actorProfileId: row.author_id,
      occurredAt: row.created_at,
      title: row.title,
      xp: 0,
      points: 0,
      mediaType: row.type as ArchiveMediaType,
      href: '/archivo',
    })
  }

  return events
    .sort((a, b) => {
      const aTime = new Date(a.occurredAt).getTime()
      const bTime = new Date(b.occurredAt).getTime()
      return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime)
    })
    .slice(0, FEED_LIMIT)
}

interface UseActivityFeedResult {
  events: ActivityEvent[]
  loading: boolean
  error: string | null
  /** `true` cuando el canal Realtime está suscripto. */
  live: boolean
  refresh: () => void
}

export function useActivityFeed(): UseActivityFeedResult {
  const { user } = useAuth()
  const profileId = user?.profileId?.trim() || null

  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(false)
  const requestId = useRef(0)

  const loadFeed = useCallback(
    async (silent = false) => {
      if (!profileId || !supabase) {
        setEvents([])
        setError(null)
        setLoading(false)
        return
      }

      const currentRequest = ++requestId.current
      if (!silent) setLoading(true)

      try {
        const nextEvents = await fetchActivityFeed()
        if (currentRequest !== requestId.current) return

        setEvents(nextEvents)
        setError(null)
      } catch (loadError) {
        if (currentRequest !== requestId.current) return

        setError(
          supabaseErrorMessage(
            loadError,
            'No pudimos cargar la actividad del grupo.',
          ),
        )
      } finally {
        if (currentRequest === requestId.current) setLoading(false)
      }
    },
    [profileId],
  )

  useEffect(() => {
    if (!profileId || !supabase) {
      setEvents([])
      setError(null)
      setLoading(false)
      return
    }

    void loadFeed()
  }, [loadFeed, profileId])

  useEffect(() => {
    if (!profileId || !supabase) {
      setLive(false)
      return
    }

    const client = supabase
    let active = true
    setLive(false)

    const refreshFeed = () => {
      if (active) void loadFeed(true)
    }

    const channel = client
      .channel('verano-activity')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mission_states' },
        refreshFeed,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'achievement_awards' },
        refreshFeed,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'archive_items' },
        refreshFeed,
      )
      .on(
        'postgres_changes',
        // Las misiones nuevas se muestran como “creó una nueva misión”.
        { event: 'INSERT', schema: 'public', table: 'missions' },
        refreshFeed,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'missions' },
        refreshFeed,
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'missions' },
        refreshFeed,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'achievements' },
        refreshFeed,
      )
      .subscribe((status) => {
        if (active) setLive(status === 'SUBSCRIBED')
      })

    return () => {
      active = false
      void client.removeChannel(channel)
    }
  }, [loadFeed, profileId])

  const refresh = useCallback(() => {
    void loadFeed()
  }, [loadFeed])

  return { events, loading, error, live, refresh }
}
