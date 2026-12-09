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
  isAchievementCriteria,
  type Achievement,
  type AchievementDraft,
  type AchievementIcon,
  type AchievementType,
} from '../data/achievements'
import { levelForXp, type User } from '../data/users'
import {
  isStoragePath,
  resolveMediaUrl,
  uploadMedia,
} from '../lib/supabaseMedia'
import { supabase, supabaseErrorMessage } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

export interface AchievementStats {
  completedMissions: number
  groupMissions: number
  points: number
  totalXp: number
}

interface AchievementRow {
  id: string
  title: string
  description: string | null
  xp: number
  points: number
  type: AchievementType
  color: string
  icon: string
  criteria: string
  is_secret: boolean | null
  image_url: string | null
  created_at: string
  achievement_awards?: Array<{ user_id: string }>
}

interface AchievementsContextValue {
  achievements: Achievement[]
  loading: boolean
  error: string | null
  refreshAchievements: () => Promise<void>
  createAchievement: (draft: AchievementDraft) => Promise<Achievement>
  updateAchievement: (id: string, draft: AchievementDraft) => Promise<void>
  deleteAchievement: (id: string) => Promise<void>
  /** Marca un logro como conseguido y dispara el toast; el progreso se lee aparte. */
  awardAchievement: (id: string, userId: string) => Promise<boolean>
  /** Otorga automáticamente los logros cuyo requisito ya se cumple. */
  evaluateAchievements: (
    userId: string,
    stats: AchievementStats,
  ) => Promise<Achievement[]>
}

const AchievementsContext = createContext<AchievementsContextValue | null>(null)

function newAchievementId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `achievement-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function meetsCriteria(achievement: Achievement, stats: AchievementStats) {
  const completed = Math.max(0, stats.completedMissions)
  const group = Math.max(0, stats.groupMissions)
  const points = Math.max(0, stats.points)
  const level = levelForXp(stats.totalXp).level

  switch (achievement.criteria) {
    case 'first_mission':
      return completed >= 1
    case 'first_group_mission':
      return group >= 1
    case 'missions_5':
      return completed >= 5
    case 'missions_10':
      return completed >= 10
    case 'missions_25':
      return completed >= 25
    case 'points_100':
      return points >= 100
    case 'points_250':
      return points >= 250
    case 'points_500':
      return points >= 500
    case 'level_2':
      return level >= 2
    case 'level_3':
      return level >= 3
    case 'level_4':
      return level >= 4
    case 'level_5':
      return level >= 5
    case 'level_6':
      return level >= 6
    default:
      return false
  }
}

async function mapAchievementRow(
  row: AchievementRow,
  users: User[],
): Promise<Achievement> {
  const rawImage = row.image_url ?? undefined
  const imagePath = isStoragePath(rawImage) ? rawImage : undefined
  const imageUrl = await resolveMediaUrl(rawImage)

  const earnedBy = Array.from(
    new Set(
      (row.achievement_awards ?? [])
        .map(
          (award) =>
            users.find((member) => member.profileId === award.user_id)?.id,
        )
        .filter((slug): slug is string => Boolean(slug)),
    ),
  )

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    xp: row.xp,
    points: row.points,
    type: row.type,
    color: row.color,
    icon: row.icon as AchievementIcon,
    criteria: isAchievementCriteria(row.criteria) ? row.criteria : 'manual',
    isSecret: Boolean(row.is_secret),
    imageUrl,
    imagePath,
    createdAt: row.created_at,
    earnedBy,
  }
}

async function fetchAchievements(users: User[]): Promise<Achievement[]> {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const { data, error } = await supabase
    .from('achievements')
    .select('*, achievement_awards(user_id)')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(
      supabaseErrorMessage(error, 'No pudimos cargar los logros desde Supabase.'),
    )
  }

  const rows = (data ?? []) as unknown as AchievementRow[]
  return Promise.all(rows.map((row) => mapAchievementRow(row, users)))
}

export function AchievementsProvider({ children }: { children: ReactNode }) {
  const { user, users, refreshProgress } = useAuth()
  const { showAchievementToast } = useToast()
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadAchievements = useCallback(async () => {
    if (!user || !supabase) {
      setAchievements([])
      setError(null)
      setLoading(false)
      return []
    }

    setLoading(true)
    setError(null)

    try {
      const next = await fetchAchievements(users)
      setAchievements(next)
      return next
    } catch (loadError) {
      setError(
        supabaseErrorMessage(loadError, 'No pudimos cargar los logros desde Supabase.'),
      )
      throw loadError
    } finally {
      setLoading(false)
    }
  }, [user, users])

  const refreshAchievements = useCallback(async () => {
    await loadAchievements().catch(() => undefined)
  }, [loadAchievements])

  useEffect(() => {
    if (!user || !supabase) {
      setAchievements([])
      setError(null)
      return
    }

    void loadAchievements().catch(() => undefined)
  }, [loadAchievements, user])

  useEffect(() => {
    if (!supabase || !user) return

    const client = supabase
    const channel = client
      .channel('verano-achievements')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'achievements' },
        () => void loadAchievements().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'achievement_awards' },
        () => void loadAchievements().catch(() => undefined),
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [loadAchievements, user])

  const createAchievement = useCallback(
    async (draft: AchievementDraft) => {
      if (!supabase || !user) throw new Error('No hay una sesión activa.')

      let imageValue: string | null = null

      if (draft.imageFile) {
        imageValue = await uploadMedia(
          draft.imageFile,
          `${user.profileId}/achievements`,
        )
      } else if (draft.imageUrl) {
        imageValue = draft.imageUrl
      }

      const { data, error } = await supabase
        .from('achievements')
        .insert({
          id: newAchievementId(),
          title: draft.title,
          description: draft.description,
          xp: draft.xp,
          points: draft.points,
          type: draft.type,
          color: draft.color,
          icon: draft.icon,
          criteria: draft.criteria,
          is_secret: draft.isSecret,
          image_url: imageValue,
          created_by: user.profileId,
        })
        .select('*, achievement_awards(user_id)')
        .single()

      if (error) {
        throw new Error(
          supabaseErrorMessage(error, 'No pudimos guardar el logro en Supabase.'),
        )
      }

      const created = await mapAchievementRow(
        data as unknown as AchievementRow,
        users,
      )
      await loadAchievements().catch(() => undefined)
      return created
    },
    [loadAchievements, user, users],
  )

  const updateAchievement = useCallback(
    async (id: string, draft: AchievementDraft) => {
      if (!supabase || !user) throw new Error('No hay una sesión activa.')

      const existing = achievements.find((achievement) => achievement.id === id)
      let nextImage: string | null | undefined = undefined

      if (draft.imageFile) {
        nextImage = await uploadMedia(
          draft.imageFile,
          `${user.profileId}/achievements`,
        )
      } else if (!draft.imageUrl) {
        nextImage = null
      } else if (existing && draft.imageUrl === existing.imageUrl) {
        nextImage = existing.imagePath ?? existing.imageUrl ?? null
      } else {
        nextImage = draft.imageUrl
      }

      const { error } = await supabase
        .from('achievements')
        .update({
          title: draft.title,
          description: draft.description,
          xp: draft.xp,
          points: draft.points,
          type: draft.type,
          color: draft.color,
          icon: draft.icon,
          criteria: draft.criteria,
          is_secret: draft.isSecret,
          image_url: nextImage,
        })
        .eq('id', id)

      if (error) {
        throw new Error(
          supabaseErrorMessage(error, 'No pudimos guardar el logro en Supabase.'),
        )
      }

      await loadAchievements().catch(() => undefined)
      await refreshProgress()
    },
    [achievements, loadAchievements, refreshProgress, user],
  )

  const deleteAchievement = useCallback(
    async (id: string) => {
      if (!supabase) throw new Error('Supabase no está configurado.')

      const { error } = await supabase.from('achievements').delete().eq('id', id)
      if (error) {
        throw new Error(
          supabaseErrorMessage(error, 'No pudimos eliminar el logro en Supabase.'),
        )
      }

      await loadAchievements().catch(() => undefined)
      await refreshProgress()
    },
    [loadAchievements, refreshProgress],
  )

  const awardAchievement = useCallback(
    async (id: string, userId: string) => {
      if (!supabase) throw new Error('Supabase no está configurado.')

      const target = users.find((member) => member.id === userId)
      const achievement = achievements.find((item) => item.id === id)

      if (!target || !achievement || achievement.earnedBy.includes(userId)) {
        return false
      }

      const { error } = await supabase.rpc('award_achievement', {
        p_achievement_id: id,
        p_user_id: target.profileId,
      })

      if (error) {
        throw new Error(
          supabaseErrorMessage(error, 'No pudimos guardar el logro en Supabase.'),
        )
      }

      await loadAchievements().catch(() => undefined)
      await refreshProgress()

      showAchievementToast({
        title: achievement.title,
        xp: achievement.xp,
        points: achievement.points,
        recipientName: target.name,
      })

      return true
    },
    [
      achievements,
      loadAchievements,
      refreshProgress,
      showAchievementToast,
      users,
    ],
  )

  const evaluateAchievements = useCallback(
    async (userId: string, stats: AchievementStats) => {
      if (!supabase) return []

      const target = users.find((member) => member.id === userId)
      if (!target) return []

      const earnedIds = new Set(
        achievements
          .filter((achievement) => achievement.earnedBy.includes(userId))
          .map((achievement) => achievement.id),
      )
      const projected: AchievementStats = {
        completedMissions: Math.max(0, stats.completedMissions),
        groupMissions: Math.max(0, stats.groupMissions),
        points: Math.max(0, stats.points),
        totalXp: Math.max(0, stats.totalXp),
      }
      const unlocked: Achievement[] = []
      let foundNew = true

      // Repetimos por si la recompensa de un logro desbloquea otro.
      while (foundNew) {
        foundNew = false

        for (const achievement of achievements) {
          if (
            earnedIds.has(achievement.id) ||
            unlocked.some((item) => item.id === achievement.id)
          ) {
            continue
          }
          if (!meetsCriteria(achievement, projected)) continue

          unlocked.push(achievement)
          projected.points += achievement.points
          projected.totalXp += achievement.xp
          foundNew = true
        }
      }

      if (unlocked.length === 0) return []

      const { error } = await supabase.from('achievement_awards').upsert(
        unlocked.map((achievement) => ({
          achievement_id: achievement.id,
          user_id: target.profileId,
          awarded_by: target.profileId,
        })),
        {
          onConflict: 'achievement_id,user_id',
          ignoreDuplicates: true,
        },
      )

      if (error) {
        throw new Error(
          supabaseErrorMessage(error, 'No pudimos guardar el logro en Supabase.'),
        )
      }

      await loadAchievements().catch(() => undefined)
      await refreshProgress()

      unlocked.forEach((achievement) => {
        showAchievementToast({
          title: achievement.title,
          xp: achievement.xp,
          points: achievement.points,
          recipientName: target.name,
        })
      })

      return unlocked
    },
    [
      achievements,
      loadAchievements,
      refreshProgress,
      showAchievementToast,
      users,
    ],
  )

  const value = useMemo<AchievementsContextValue>(
    () => ({
      achievements,
      loading,
      error,
      refreshAchievements,
      createAchievement,
      updateAchievement,
      deleteAchievement,
      awardAchievement,
      evaluateAchievements,
    }),
    [
      achievements,
      loading,
      error,
      refreshAchievements,
      createAchievement,
      updateAchievement,
      deleteAchievement,
      awardAchievement,
      evaluateAchievements,
    ],
  )

  return (
    <AchievementsContext.Provider value={value}>{children}</AchievementsContext.Provider>
  )
}

export function useAchievements(): AchievementsContextValue {
  const context = useContext(AchievementsContext)
  if (!context) {
    throw new Error('useAchievements debe usarse dentro de <AchievementsProvider>.')
  }
  return context
}
