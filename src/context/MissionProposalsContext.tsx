import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  countProposalVotes,
  isProposalExpired,
  proposalToDraft,
  type MissionProposal,
  type MissionProposalResolution,
  type MissionProposalTiebreakResult,
  type MissionVote,
  type MissionVotes,
} from '../data/missionProposals'
import {
  normalizeAssignedUserIds,
  type MissionDraft,
} from '../data/missions'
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
import { useMissions } from './MissionsContext'

const LOCAL_STORAGE_KEY = 'verano.mission-proposals.v1'

interface MissionProposalRow {
  id: string
  title: string
  description: string | null
  category: MissionDraft['category']
  type: MissionDraft['type'] | null
  is_group: boolean
  is_duo: boolean | null
  points: number
  xp: number
  assigned_to: string | null
  assigned_user_ids: string[] | null
  requires_validation: boolean | null
  image_url: string | null
  lat: number | null
  lng: number | null
  location_name: string | null
  map_icon: string | null
  created_by: string | null
  created_at: string
  votes: unknown
}

interface MissionProposalsContextValue {
  proposals: MissionProposal[]
  loading: boolean
  /** `true` cuando la tabla todavía no fue migrada y usamos localStorage. */
  localFallback: boolean
  /** Propuesta que se está resolviendo ahora mismo, si hay una. */
  resolvingId: string | null
  proposeMission: (draft: MissionDraft) => Promise<MissionProposal>
  voteProposal: (
    id: string,
    vote: MissionVote,
  ) => Promise<MissionProposalResolution | null>
  tiebreakProposal: (
    id: string,
    number: number,
  ) => Promise<MissionProposalTiebreakResult>
  refreshProposals: () => Promise<MissionProposal[]>
  checkExpiredMissionProposals: () => Promise<void>
}

const MissionProposalsContext =
  createContext<MissionProposalsContextValue | null>(null)

function newProposalId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `proposal-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function sortProposals(items: MissionProposal[]): MissionProposal[] {
  return items
    .slice()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

function normalizeVotes(value: unknown): MissionVotes {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}

  const votes: MissionVotes = {}
  for (const [slug, vote] of Object.entries(value as Record<string, unknown>)) {
    if (vote === 'yes' || vote === 'no') votes[slug] = vote
  }
  return votes
}

function isMissingTableError(error: unknown): boolean {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message?: unknown }).message ?? '')
      : ''

  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    message.includes('Could not find the table') ||
    message.includes('relation "public.mission_proposals" does not exist')
  )
}

function isMissingFunctionError(error: unknown): boolean {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message?: unknown }).message ?? '')
      : ''

  return (
    code === 'PGRST202' ||
    message.includes('Could not find the function') ||
    message.includes('schema cache')
  )
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message
  }
  return ''
}

function isInsufficientMajorityError(error: unknown): boolean {
  const message = errorText(error).toLowerCase()
  // Sólo la versión vieja de las RPC exige 3 votos. Si el error dice
  // “no tiene más votos SÍ que NO”, los votos cambiaron y no debemos forzar
  // la resolución con una foto vieja de la propuesta.
  return message.includes('mayoría') || message.includes('mayoria')
}

function isProposalMissingError(error: unknown): boolean {
  const message = errorText(error).toLowerCase()
  return (
    message.includes('propuesta no encontrada') ||
    message.includes('la propuesta ya no existe') ||
    message.includes('no existe')
  )
}

function readLocalProposals(): MissionProposal[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return sortProposals(
      parsed
        .filter(
          (item): item is MissionProposal =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as MissionProposal).id === 'string' &&
            typeof (item as MissionProposal).title === 'string',
        )
        .map((item) => ({
          ...item,
          isDuo: Boolean(item.isDuo),
          assignedUserIds: normalizeAssignedUserIds(item.assignedUserIds),
          votes: normalizeVotes(item.votes),
        })),
    )
  } catch {
    return []
  }
}

function writeLocalProposals(items: MissionProposal[]) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Si el navegador no permite guardar, la propuesta vive sólo en memoria.
  }
}

async function mapProposalRow(
  row: MissionProposalRow,
): Promise<MissionProposal> {
  const rawImage = row.image_url ?? undefined
  const imagePath = isStoragePath(rawImage) ? rawImage : undefined
  const imageUrl = await resolveMediaUrl(rawImage)

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    category: row.category,
    type: row.type ?? 'Secundaria',
    isGroup: row.is_group,
    isDuo: Boolean(row.is_duo),
    points: Number(row.points) || 0,
    xp: Number(row.xp) || 0,
    assignedTo: row.assigned_to,
    assignedUserIds: normalizeAssignedUserIds(row.assigned_user_ids),
    requiresValidation: Boolean(row.requires_validation),
    imageUrl,
    imagePath,
    lat:
      row.lat === null || row.lat === undefined ? null : Number(row.lat),
    lng:
      row.lng === null || row.lng === undefined ? null : Number(row.lng),
    locationName: row.location_name ?? '',
    mapIcon: normalizeMapIcon(
      row.map_icon,
      defaultMapIconForCategory(row.category),
    ),
    createdBy: row.created_by,
    createdAt: row.created_at,
    votes: normalizeVotes(row.votes),
  }
}

function localProposalFromDraft(
  id: string,
  draft: MissionDraft,
  imageValue: string | null,
  createdBy: string,
  creatorSlug: string,
): MissionProposal {
  return {
    id,
    title: draft.title,
    description: draft.description,
    category: draft.category,
    type: draft.type,
    isGroup: draft.isGroup,
    isDuo: Boolean(draft.isDuo),
    points: draft.points,
    xp: draft.xp,
    assignedTo: draft.assignedTo,
    assignedUserIds: normalizeAssignedUserIds(draft.assignedUserIds),
    requiresValidation: draft.requiresValidation,
    imageUrl: imageValue ?? undefined,
    lat: draft.locationLat,
    lng: draft.locationLng,
    locationName: draft.locationName,
    mapIcon: draft.mapIcon,
    createdBy,
    createdAt: new Date().toISOString(),
    votes: { [creatorSlug]: 'yes' },
  }
}

export function MissionProposalsProvider({ children }: { children: ReactNode }) {
  const { user, users } = useAuth()
  const { createMission, refreshMissions } = useMissions()
  const [proposals, setProposals] = useState<MissionProposal[]>([])
  const [loading, setLoading] = useState(false)
  const [localFallback, setLocalFallback] = useState(false)
  const [resolvingId, setResolvingId] = useState<string | null>(null)

  const proposalsRef = useRef<MissionProposal[]>([])
  const resolvingRef = useRef(new Set<string>())
  const expiryCheckRef = useRef<Promise<void> | null>(null)

  useEffect(() => {
    proposalsRef.current = proposals
  }, [proposals])

  const setLocalState = useCallback((next: MissionProposal[]) => {
    const sorted = sortProposals(next)
    setProposals(sorted)
    writeLocalProposals(sorted)
  }, [])

  const loadProposals = useCallback(async () => {
    if (!user) {
      setProposals([])
      return []
    }

    if (!supabase) {
      const local = readLocalProposals()
      setLocalFallback(true)
      setProposals(local)
      return local
    }

    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('mission_proposals')
        .select('*')
        .order('created_at', { ascending: true })

      if (error) {
        if (isMissingTableError(error)) {
          const local = readLocalProposals()
          setLocalFallback(true)
          setProposals(local)
          return local
        }
        throw new Error(error.message)
      }

      const mapped = await Promise.all(
        ((data ?? []) as unknown as MissionProposalRow[]).map(mapProposalRow),
      )
      const sorted = sortProposals(mapped)
      setLocalFallback(false)
      setProposals(sorted)
      return sorted
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadProposals().catch(() => setProposals([]))
  }, [loadProposals])

  useEffect(() => {
    if (!supabase || !user || localFallback) return

    const client = supabase
    const channel = client
      .channel('verano-mission-proposals')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mission_proposals' },
        () => void loadProposals().catch(() => undefined),
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [loadProposals, localFallback, user])

  const removeProposalFromState = useCallback(
    (id: string) => {
      setProposals((current) => current.filter((item) => item.id !== id))
    },
    [],
  )

  const resolveProposal = useCallback(
    async (
      proposal: MissionProposal,
      outcome: 'approved' | 'rejected',
      options?: { allowExpiredMajority?: boolean },
    ): Promise<MissionProposalResolution | null> => {
      if (resolvingRef.current.has(proposal.id)) return null

      resolvingRef.current.add(proposal.id)
      setResolvingId(proposal.id)

      try {
        let missionId: string | undefined

        if (outcome === 'approved') {
          if (localFallback || !supabase) {
            const mission = await createMission(proposalToDraft(proposal))
            missionId = mission.id
          } else {
            const { data, error } = await supabase.rpc(
              'approve_mission_proposal',
              { p_proposal_id: proposal.id },
            )

            if (error) {
              if (isProposalMissingError(error)) {
                removeProposalFromState(proposal.id)
                await refreshMissions()
                return { outcome, proposal }
              }

              if (
                isMissingFunctionError(error) ||
                (options?.allowExpiredMajority &&
                  isInsufficientMajorityError(error))
              ) {
                const mission = await createMission(proposalToDraft(proposal))
                missionId = mission.id
                const { error: deleteError } = await supabase
                  .from('mission_proposals')
                  .delete()
                  .eq('id', proposal.id)
                if (deleteError && !isProposalMissingError(deleteError)) {
                  throw new Error(deleteError.message)
                }
              } else {
                throw new Error(error.message)
              }
            } else {
              missionId = (data as { id?: string } | null)?.id
            }

            await refreshMissions()
          }
        } else if (!localFallback && supabase) {
          const { error } = await supabase.rpc('reject_mission_proposal', {
            p_proposal_id: proposal.id,
          })

          if (error) {
            if (isProposalMissingError(error)) {
              removeProposalFromState(proposal.id)
              return { outcome, proposal }
            }

            if (
              isMissingFunctionError(error) ||
              (options?.allowExpiredMajority &&
                isInsufficientMajorityError(error))
            ) {
              const { error: deleteError } = await supabase
                .from('mission_proposals')
                .delete()
                .eq('id', proposal.id)
              if (deleteError && !isProposalMissingError(deleteError)) {
                throw new Error(deleteError.message)
              }
            } else {
              throw new Error(error.message)
            }
          }
        }

        if (localFallback || !supabase) {
          setLocalState(
            proposalsRef.current.filter((item) => item.id !== proposal.id),
          )
        } else {
          removeProposalFromState(proposal.id)
        }

        return { outcome, proposal, missionId }
      } finally {
        resolvingRef.current.delete(proposal.id)
        setResolvingId(null)
      }
    },
    [
      createMission,
      localFallback,
      refreshMissions,
      removeProposalFromState,
      setLocalState,
    ],
  )

  const proposeMission = useCallback(
    async (draft: MissionDraft) => {
      if (!user) throw new Error('No hay una sesión activa.')

      const id = newProposalId()
      let imageValue: string | null = draft.coverUrl ?? null

      if (draft.coverFile && supabase) {
        imageValue = await uploadMedia(
          draft.coverFile,
          `${user.profileId}/missions`,
        )
      }

      if (localFallback || !supabase) {
        const proposal = localProposalFromDraft(
          id,
          draft,
          imageValue,
          user.profileId,
          user.id,
        )
        setLocalState([...proposalsRef.current, proposal])
        return proposal
      }

      const { data, error } = await supabase
        .from('mission_proposals')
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
          assigned_user_ids: normalizeAssignedUserIds(draft.assignedUserIds),
          requires_validation: draft.requiresValidation,
          image_url: imageValue,
          lat: draft.locationLat,
          lng: draft.locationLng,
          location_name: draft.locationName.trim() || null,
          map_icon: normalizeMapIcon(
            draft.mapIcon,
            defaultMapIconForCategory(draft.category),
          ),
          created_by: user.profileId,
          votes: { [user.id]: 'yes' },
        })
        .select('*')
        .single()

      if (error) {
        if (isMissingTableError(error)) {
          const proposal = localProposalFromDraft(
            id,
            draft,
            imageValue,
            user.profileId,
            user.id,
          )
          setLocalFallback(true)
          setLocalState([...proposalsRef.current, proposal])
          return proposal
        }
        throw new Error(error.message)
      }

      const proposal = await mapProposalRow(data as unknown as MissionProposalRow)
      setProposals((current) =>
        sortProposals([
          ...current.filter((item) => item.id !== proposal.id),
          proposal,
        ]),
      )

      void sendPushNotification({
        title: 'Nueva misión para votar',
        body: proposal.title,
        url: '/misiones',
        excludeUser: user.name,
      }).catch(() => undefined)

      return proposal
    },
    [localFallback, setLocalState, user],
  )

  const voteProposal = useCallback(
    async (id: string, vote: MissionVote) => {
      if (!user) throw new Error('No hay una sesión activa.')

      const current = proposalsRef.current.find((item) => item.id === id)
      if (!current) throw new Error('La propuesta ya no existe.')

      let updated = current
      let shouldNotify = false

      if (localFallback || !supabase) {
        updated = {
          ...current,
          votes: { ...current.votes, [user.id]: vote },
        }
        setLocalState(
          proposalsRef.current.map((item) =>
            item.id === id ? updated : item,
          ),
        )
      } else {
        const { data, error } = await supabase.rpc('vote_mission_proposal', {
          p_proposal_id: id,
          p_vote: vote,
        })

        if (error) {
          if (isMissingTableError(error)) {
            updated = {
              ...current,
              votes: { ...current.votes, [user.id]: vote },
            }
            setLocalFallback(true)
            setLocalState(
              proposalsRef.current.map((item) =>
                item.id === id ? updated : item,
              ),
            )
          } else if (isMissingFunctionError(error)) {
            const nextVotes = { ...current.votes, [user.id]: vote }
            const { data: row, error: updateError } = await supabase
              .from('mission_proposals')
              .update({ votes: nextVotes })
              .eq('id', id)
              .select('*')
              .single()

            if (updateError) throw new Error(updateError.message)

            updated = await mapProposalRow(
              row as unknown as MissionProposalRow,
            )
            setProposals((items) =>
              sortProposals(
                items.map((item) => (item.id === id ? updated : item)),
              ),
            )
            shouldNotify = true
          } else {
            throw new Error(error.message)
          }
        } else {
          updated = await mapProposalRow(data as unknown as MissionProposalRow)
          setProposals((items) =>
            sortProposals(
              items.map((item) => (item.id === id ? updated : item)),
            ),
          )
          shouldNotify = true
        }
      }

      const { yes, no } = countProposalVotes(updated.votes)
      const voterCount = Math.max(
        4,
        users.filter((member) => Boolean(member.profileId)).length,
      )
      const allVoted = yes + no >= voterCount

      if (allVoted && yes !== no) {
        const outcome = yes > no ? 'approved' : 'rejected'
        const resolution = await resolveProposal(updated, outcome)

        if (shouldNotify) {
          void sendPushNotification({
            title: 'Votación resuelta',
            body: `La propuesta “${updated.title}” ${
              outcome === 'approved' ? 'fue aprobada' : 'fue rechazada'
            }.`,
            url: '/misiones',
            excludeUser: user.name,
          }).catch(() => undefined)
        }

        return resolution
      }

      if (shouldNotify) {
        void sendPushNotification({
          title: 'Nuevo voto en una propuesta',
          body: `${user.name} votó ${
            vote === 'yes' ? 'SÍ' : 'NO'
          } en “${updated.title}”.`,
          url: '/misiones',
          excludeUser: user.name,
        }).catch(() => undefined)
      }

      return null
    },
    [localFallback, resolveProposal, setLocalState, user, users],
  )

  const tiebreakProposal = useCallback(
    async (
      id: string,
      number: number,
    ): Promise<MissionProposalTiebreakResult> => {
      if (!user) throw new Error('No hay una sesión activa.')
      if (!Number.isInteger(number) || number < 1 || number > 100) {
        throw new Error('El número debe estar entre 1 y 100.')
      }
      if (resolvingRef.current.has(id)) {
        throw new Error('La propuesta se está resolviendo.')
      }

      const proposal = proposalsRef.current.find((item) => item.id === id)
      if (!proposal) throw new Error('La propuesta ya no existe.')

      resolvingRef.current.add(id)
      setResolvingId(id)

      try {
        let outcome: 'yes' | 'no' = number <= 50 ? 'yes' : 'no'
        let missionId: string | undefined
        let shouldNotify = false

        if (localFallback || !supabase) {
          if (outcome === 'yes') {
            const mission = await createMission(proposalToDraft(proposal))
            missionId = mission.id
          }
          setLocalState(
            proposalsRef.current.filter((item) => item.id !== id),
          )
        } else {
          const { data, error } = await supabase.rpc(
            'tiebreak_mission_proposal_v2',
            {
              p_proposal_id: id,
              p_number: number,
            },
          )

          if (error) {
            if (isMissingFunctionError(error)) {
              if (outcome === 'yes') {
                const mission = await createMission(proposalToDraft(proposal))
                missionId = mission.id
              }
              const { error: deleteError } = await supabase
                .from('mission_proposals')
                .delete()
                .eq('id', id)
              if (deleteError) throw new Error(deleteError.message)
            } else {
              throw new Error(error.message)
            }
          } else {
            const result = data as {
              outcome?: string
              mission_id?: string | null
            } | null
            outcome = result?.outcome === 'yes' ? 'yes' : 'no'
            missionId = result?.mission_id ?? undefined
          }

          await refreshMissions()
          removeProposalFromState(id)
          shouldNotify = true
        }

        if (shouldNotify) {
          void sendPushNotification({
            title: 'Votación desempatada',
            body: `La propuesta “${proposal.title}” ${
              outcome === 'yes' ? 'fue aprobada' : 'fue rechazada'
            }.`,
            url: '/misiones',
            excludeUser: user.name,
          }).catch(() => undefined)
        }

        return { outcome, number, missionId }
      } finally {
        resolvingRef.current.delete(id)
        setResolvingId(null)
      }
    },
    [
      createMission,
      localFallback,
      refreshMissions,
      removeProposalFromState,
      setLocalState,
      user,
    ],
  )

  const checkExpiredMissionProposals = useCallback(async () => {
    if (!user) return
    if (expiryCheckRef.current) return expiryCheckRef.current

    const run = (async () => {
      const now = Date.now()
      const expired = proposalsRef.current.filter((proposal) =>
        isProposalExpired(proposal.createdAt, now),
      )

      for (const proposal of expired) {
        const { yes, no } = countProposalVotes(proposal.votes)

        if (yes === 0 && no === 0) continue
        if (yes === no) continue
        if (resolvingRef.current.has(proposal.id)) continue

        try {
          await resolveProposal(
            proposal,
            yes > no ? 'approved' : 'rejected',
            { allowExpiredMajority: true },
          )
        } catch {
          // Se reintenta en la próxima carga de propuestas.
        }
      }
    })()

    expiryCheckRef.current = run

    try {
      await run
    } finally {
      expiryCheckRef.current = null
    }
  }, [resolveProposal, user])

  useEffect(() => {
    if (!user || loading || proposals.length === 0) return
    void checkExpiredMissionProposals().catch(() => undefined)
  }, [checkExpiredMissionProposals, loading, proposals, user])

  const value = useMemo<MissionProposalsContextValue>(
    () => ({
      proposals,
      loading,
      localFallback,
      resolvingId,
      proposeMission,
      voteProposal,
      tiebreakProposal,
      refreshProposals: loadProposals,
      checkExpiredMissionProposals,
    }),
    [
      proposals,
      loading,
      localFallback,
      resolvingId,
      proposeMission,
      voteProposal,
      tiebreakProposal,
      loadProposals,
      checkExpiredMissionProposals,
    ],
  )

  return (
    <MissionProposalsContext.Provider value={value}>
      {children}
    </MissionProposalsContext.Provider>
  )
}

export function useMissionProposals(): MissionProposalsContextValue {
  const context = useContext(MissionProposalsContext)
  if (!context) {
    throw new Error(
      'useMissionProposals debe usarse dentro de <MissionProposalsProvider>.',
    )
  }
  return context
}
