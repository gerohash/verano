import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  iconForMission,
  normalizeAssignedUserIds,
  resolveMissionForUser,
  type Mission,
  type MissionDraft,
  type MissionIcon,
  type MissionProgress,
  type MissionUserState,
  type MissionValidationRequest,
  type MissionValidationStatus,
  type MissionView,
} from '../data/missions'
import type { User } from '../data/users'
import {
  defaultMapIconForCategory,
  normalizeMapIcon,
} from '../data/map'
import {
  isStoragePath,
  resolveMediaUrl,
  uploadMedia,
} from '../lib/supabaseMedia'
import { supabase } from '../lib/supabase'
import { sendPushNotification } from '../lib/pushNotifications'
import { useAuth } from './AuthContext'

interface MissionStateRow {
  user_id: string
  status: 'progress' | 'done'
  validation_status: MissionValidationStatus | null
  completed_at: string | null
  completed_on: string | null
}

interface MissionRow {
  id: string
  title: string
  description: string | null
  category: MissionDraft['category']
  type: MissionDraft['type']
  is_group: boolean
  is_duo: boolean | null
  points: number
  xp: number
  cover_url: string | null
  icon: string
  progress: MissionProgress | null
  meta: string | null
  assigned_to: string | null
  assigned_user_ids: string[] | null
  requires_validation: boolean
  location_lat: number | null
  location_lng: number | null
  location_name: string | null
  map_icon: string | null
  group_completed: boolean
  group_completed_at: string | null
  group_completed_on: string | null
  group_completed_by: string | null
  created_at: string
  mission_states?: MissionStateRow[]
}

interface MissionsContextValue {
  /** Colección completa sin resolver, usada para derivar el progreso de todos. */
  allMissions: Mission[]
  /** Misiones resueltas para el usuario logueado. */
  missions: MissionView[]
  /** Vuelve a leer las misiones desde Supabase. */
  refreshMissions: () => Promise<Mission[]>
  createMission: (draft: MissionDraft) => Promise<Mission>
  updateMission: (id: string, draft: MissionDraft) => Promise<void>
  deleteMission: (id: string) => Promise<void>
  /** Pasa una misión disponible a “En proceso” para el usuario activo. */
  startMission: (id: string) => Promise<boolean>
  /** Marca una misión en proceso como completada para el usuario activo. */
  completeMission: (id: string) => Promise<MissionView | null>
  /** Aprueba la entrega de otro integrante y acredita su XP. */
  approveMission: (
    id: string,
    completerProfileId: string,
  ) => Promise<MissionView | null>
}

function completionLabel(date = new Date()) {
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
  })
    .format(date)
    .replace('.', '')
}

function completionLabelFromValue(
  text: string | null | undefined,
  fallbackIso: string | null | undefined,
) {
  if (text) return text
  if (!fallbackIso) return undefined
  const date = new Date(fallbackIso)
  return Number.isNaN(date.getTime()) ? undefined : completionLabel(date)
}

const MissionsContext = createContext<MissionsContextValue | null>(null)

function newMissionId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `mission-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function profileSlug(users: User[], profileId: string | null): string | undefined {
  if (!profileId) return undefined
  return users.find((member) => member.profileId === profileId)?.id
}

function nullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function sameStringSet(
  left: string[] | null | undefined,
  right: string[] | null | undefined,
) {
  const normalize = (values: string[] | null | undefined) =>
    [...(values ?? [])].sort().join('|')
  return normalize(left) === normalize(right)
}

async function mapMissionRow(
  row: MissionRow,
  users: User[],
  states?: MissionStateRow[],
): Promise<Mission> {
  const rawStates = states ?? row.mission_states ?? []
  const userStates: Record<string, MissionUserState> = {}
  const pendingValidations: MissionValidationRequest[] = []

  for (const state of rawStates) {
    if (state.status !== 'progress' && state.status !== 'done') continue
    const member = users.find((item) => item.profileId === state.user_id)
    const slug = member?.id ?? state.user_id
    const validationStatus: MissionValidationStatus =
      state.validation_status === 'pending' ? 'pending' : 'approved'
    const completedOn = completionLabelFromValue(
      state.completed_on,
      state.completed_at,
    )

    userStates[slug] = {
      status: state.status,
      validationStatus,
      completedOn,
    }

    if (state.status === 'done' && validationStatus === 'pending') {
      pendingValidations.push({
        profileId: state.user_id,
        slug: member?.id,
        name: member?.name ?? 'Un integrante',
        completedOn,
      })
    }
  }

  const assignedMember = row.assigned_to
    ? users.find((member) => member.profileId === row.assigned_to)
    : undefined

  const assignedUserIds =
    normalizeAssignedUserIds(row.assigned_user_ids, users) ??
    (assignedMember ? [assignedMember.id] : null)

  const rawCover = row.cover_url ?? undefined
  const coverPath = isStoragePath(rawCover) ? rawCover : undefined
  const coverUrl = await resolveMediaUrl(rawCover)

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    category: row.category,
    type: row.type,
    isGroup: row.is_group,
    isDuo: Boolean(row.is_duo),
    points: row.points,
    xp: row.xp,
    assignedTo: row.assigned_to,
    assignedUserIds,
    requiresValidation: row.requires_validation,
    locationLat: nullableNumber(row.location_lat),
    locationLng: nullableNumber(row.location_lng),
    locationName: row.location_name ?? '',
    mapIcon: normalizeMapIcon(
      row.map_icon,
      defaultMapIconForCategory(row.category),
    ),
    icon: row.icon as MissionIcon,
    createdAt: row.created_at,
    coverUrl,
    coverPath,
    progress: row.progress ?? undefined,
    meta: row.meta ?? undefined,
    userStates,
    pendingValidations,
    assignedToName: assignedMember?.name,
    assignedToSlug: assignedMember?.id,
    groupCompleted: row.group_completed,
    groupCompletedOn: completionLabelFromValue(
      row.group_completed_on,
      row.group_completed_at,
    ),
    groupCompletedBy: profileSlug(users, row.group_completed_by),
  }
}

async function fetchMissions(users: User[]): Promise<Mission[]> {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const { data, error } = await supabase
    .from('missions')
    .select('*, mission_states(*)')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)

  const rows = (data ?? []) as unknown as MissionRow[]
  return Promise.all(rows.map((row) => mapMissionRow(row, users)))
}

export function MissionsProvider({ children }: { children: ReactNode }) {
  const { user, users, refreshProgress } = useAuth()
  const [storedMissions, setStoredMissions] = useState<Mission[]>([])

  const loadMissions = useCallback(async () => {
    if (!user || !supabase) {
      setStoredMissions([])
      return []
    }

    const next = await fetchMissions(users)
    setStoredMissions(next)
    return next
  }, [user, users])

  useEffect(() => {
    if (!user || !supabase) {
      setStoredMissions([])
      return
    }

    void loadMissions().catch(() => setStoredMissions([]))
  }, [loadMissions, user])

  useEffect(() => {
    if (!supabase || !user) return

    const client = supabase
    const channel = client
      .channel('verano-missions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'missions' },
        () => void loadMissions().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mission_states' },
        () => void loadMissions().catch(() => undefined),
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [loadMissions, user])

  const missions = useMemo(
    () => storedMissions.map((mission) => resolveMissionForUser(mission, user?.id)),
    [storedMissions, user?.id],
  )

  const createMission = useCallback(
    async (draft: MissionDraft) => {
      if (!supabase || !user) throw new Error('No hay una sesión activa.')

      const id = newMissionId()
      const assignedUserIds = normalizeAssignedUserIds(
        draft.assignedUserIds,
        users,
      )
      let coverValue: string | null = null

      if (draft.coverFile) {
        coverValue = await uploadMedia(
          draft.coverFile,
          `${user.profileId}/missions`,
        )
      } else if (draft.coverUrl) {
        coverValue = draft.coverUrl
      }

      const { data, error } = await supabase
        .from('missions')
        .insert({
          id,
          title: draft.title,
          description: draft.description,
          category: draft.category,
          type: draft.type,
          is_group: draft.isGroup,
          is_duo: Boolean(draft.isDuo),
          points: draft.points,
          xp: draft.xp,
          assigned_to: draft.assignedTo,
          assigned_user_ids: assignedUserIds,
          requires_validation: draft.requiresValidation,
          location_lat: draft.locationLat,
          location_lng: draft.locationLng,
          location_name: draft.locationName.trim() || null,
          map_icon: normalizeMapIcon(
            draft.mapIcon,
            defaultMapIconForCategory(draft.category),
          ),
          cover_url: coverValue,
          icon: iconForMission(draft),
          created_by: user.profileId,
        })
        .select('*')
        .single()

      if (error) throw new Error(error.message)

      const created = await mapMissionRow(
        data as unknown as MissionRow,
        users,
        [],
      )
      await loadMissions()

      void sendPushNotification({
        title: 'Nueva misión en verano.',
        body: draft.title,
        url: '/misiones',
        excludeUser: user.name,
      }).catch(() => undefined)

      return created
    },
    [loadMissions, user, users],
  )

  const updateMission = useCallback(
    async (id: string, draft: MissionDraft) => {
      if (!supabase || !user) throw new Error('No hay una sesión activa.')

      const existing = storedMissions.find((mission) => mission.id === id)
      const nextAssignedUserIds = normalizeAssignedUserIds(
        draft.assignedUserIds,
        users,
      )
      const assignmentChanged =
        existing !== undefined &&
        (existing.assignedTo !== draft.assignedTo ||
          !sameStringSet(existing.assignedUserIds, nextAssignedUserIds) ||
          Boolean(existing.isDuo) !== Boolean(draft.isDuo))
      let nextCover: string | null | undefined = undefined

      if (draft.coverFile) {
        nextCover = await uploadMedia(
          draft.coverFile,
          `${user.profileId}/missions`,
        )
      } else if (!draft.coverUrl) {
        nextCover = null
      } else if (existing && draft.coverUrl === existing.coverUrl) {
        nextCover = existing.coverPath ?? existing.coverUrl ?? null
      } else {
        nextCover = draft.coverUrl
      }

      const payload: Record<string, unknown> = {
        title: draft.title,
        description: draft.description,
        category: draft.category,
        type: draft.type,
        is_group: draft.isGroup,
        is_duo: Boolean(draft.isDuo),
        points: draft.points,
        xp: draft.xp,
        assigned_to: draft.assignedTo,
        assigned_user_ids: nextAssignedUserIds,
        requires_validation: draft.requiresValidation,
        location_lat: draft.locationLat,
        location_lng: draft.locationLng,
        location_name: draft.locationName.trim() || null,
        map_icon: normalizeMapIcon(
          draft.mapIcon,
          defaultMapIconForCategory(draft.category),
        ),
        cover_url: nextCover,
        icon:
          existing &&
          existing.category === draft.category &&
          existing.isGroup === draft.isGroup &&
          Boolean(existing.isDuo) === Boolean(draft.isDuo)
            ? existing.icon
            : iconForMission(draft),
      }

      if (!draft.isGroup) {
        payload.group_completed = false
        payload.group_completed_at = null
        payload.group_completed_on = null
        payload.group_completed_by = null
      }

      const { error } = await supabase.from('missions').update(payload).eq('id', id)
      if (error) throw new Error(error.message)

      if (assignmentChanged) {
        const { error: resetError } = await supabase
          .from('mission_states')
          .delete()
          .eq('mission_id', id)
        if (resetError) throw new Error(resetError.message)
      }

      await loadMissions()
      await refreshProgress()
    },
    [loadMissions, refreshProgress, storedMissions, user],
  )

  const deleteMission = useCallback(
    async (id: string) => {
      if (!supabase) throw new Error('Supabase no está configurado.')

      const { error } = await supabase.from('missions').delete().eq('id', id)
      if (error) throw new Error(error.message)

      await loadMissions()
      await refreshProgress()
    },
    [loadMissions, refreshProgress],
  )

  const startMission = useCallback(
    async (id: string) => {
      if (!supabase || !user) return false

      const { error } = await supabase.rpc('start_mission', {
        p_mission_id: id,
      })
      if (error) return false

      await loadMissions()
      return true
    },
    [loadMissions, user],
  )

  const completeMission = useCallback(
    async (id: string) => {
      if (!supabase || !user) return null

      const { error } = await supabase.rpc('complete_mission', {
        p_mission_id: id,
      })
      if (error) throw new Error(error.message)

      await refreshProgress()
      const next = await loadMissions()
      const mission = next.find((item) => item.id === id)
      return mission ? resolveMissionForUser(mission, user.id) : null
    },
    [loadMissions, refreshProgress, user],
  )

  const approveMission = useCallback(
    async (id: string, completerProfileId: string) => {
      if (!supabase || !user) return null

      const { error } = await supabase.rpc('approve_mission', {
        p_mission_id: id,
        p_user_id: completerProfileId,
      })
      if (error) {
        if (error.code === 'PGRST202') {
          throw new Error(
            'Falta aplicar supabase/step6-mission-validation.sql en Supabase.',
          )
        }
        throw new Error(error.message)
      }

      await refreshProgress()
      const next = await loadMissions()
      const mission = next.find((item) => item.id === id)
      return mission ? resolveMissionForUser(mission, user.id) : null
    },
    [loadMissions, refreshProgress, user],
  )

  const value = useMemo<MissionsContextValue>(
    () => ({
      allMissions: storedMissions,
      missions,
      refreshMissions: loadMissions,
      createMission,
      updateMission,
      deleteMission,
      startMission,
      completeMission,
      approveMission,
    }),
    [
      storedMissions,
      missions,
      loadMissions,
      createMission,
      updateMission,
      deleteMission,
      startMission,
      completeMission,
      approveMission,
    ],
  )

  return <MissionsContext.Provider value={value}>{children}</MissionsContext.Provider>
}

export function useMissions(): MissionsContextValue {
  const context = useContext(MissionsContext)
  if (!context) throw new Error('useMissions debe usarse dentro de <MissionsProvider>.')
  return context
}
