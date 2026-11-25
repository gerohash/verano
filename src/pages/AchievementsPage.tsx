import { useEffect, useRef, useState } from 'react'
import { Award, Crown, EyeOff, Lock, Plus, Sparkles, type LucideIcon } from 'lucide-react'
import { AdminOnly } from '../components/AdminOnly'
import { AchievementCard } from '../components/achievements/AchievementCard'
import { AchievementFormModal } from '../components/achievements/AchievementFormModal'
import { AwardAchievementModal } from '../components/achievements/AwardAchievementModal'
import { DeleteAchievementModal } from '../components/achievements/DeleteAchievementModal'
import { PageHeader } from '../components/layout/PageHeader'
import { ProgressBar } from '../components/ui/ProgressBar'
import { useAchievements } from '../context/AchievementsContext'
import { useAuth } from '../context/AuthContext'
import { useMissions } from '../context/MissionsContext'
import {
  getEarnedAchievements,
  type Achievement,
  type AchievementDraft,
} from '../data/achievements'

interface SummaryStatProps {
  icon: LucideIcon
  label: string
  value: number
  tone?: string
}

function SummaryStat({ icon: Icon, label, value, tone = 'text-fog' }: SummaryStatProps) {
  return (
    <div className="rounded-xl border border-line/70 bg-[#0c111c] px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-[9.5px] text-muted">
        <Icon size={12} strokeWidth={1.8} className={tone} />
        {label}
      </p>
      <p className="mt-1.5 text-[19px] font-semibold leading-none text-white">{value}</p>
    </div>
  )
}

export default function AchievementsPage() {
  const { user } = useAuth()
  const { missions } = useMissions()
  const {
    achievements,
    loading,
    error,
    refreshAchievements,
    createAchievement,
    updateAchievement,
    deleteAchievement,
    awardAchievement,
    evaluateAchievements,
  } = useAchievements()
  const [formOpen, setFormOpen] = useState(false)
  const [editingAchievement, setEditingAchievement] = useState<Achievement | null>(null)
  const [deletingAchievement, setDeletingAchievement] = useState<Achievement | null>(null)
  const [awardingAchievement, setAwardingAchievement] = useState<Achievement | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const autoEvalRunning = useRef(false)
  const autoEvalKey = useRef('')
  const userId = user?.id
  const userPoints = user?.points ?? 0
  const userTotalXp = user?.totalXp ?? 0

  const earned = user ? getEarnedAchievements(achievements, user.id) : []
  const earnedIds = new Set(earned.map((achievement) => achievement.id))
  const lockedCount = achievements.length - earned.length
  const goldCount = achievements.filter((achievement) => achievement.type === 'Oro').length
  const secretCount = achievements.filter(
    (achievement) => achievement.type === 'Secreto',
  ).length
  const percent =
    achievements.length > 0
      ? Math.round((earned.length / achievements.length) * 100)
      : 0

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 2800)
    return () => window.clearTimeout(timeout)
  }, [toast])

  // Los logros automáticos también se revisan al abrir la pantalla, no solo al
  // completar una misión. Así se desbloquean los que ya cumplen el requisito.
  useEffect(() => {
    if (!userId || autoEvalRunning.current) return

    const pendingAutomatic = achievements.some(
      (achievement) =>
        achievement.criteria !== 'manual' &&
        !achievement.earnedBy.includes(userId),
    )
    if (!pendingAutomatic) return

    const completed = missions.filter((mission) => mission.status === 'done')
    const groupMissions = completed.filter((mission) => mission.isGroup).length
    const key = [
      userId,
      userPoints,
      userTotalXp,
      completed.length,
      groupMissions,
      achievements
        .map(
          (achievement) =>
            `${achievement.id}:${achievement.criteria}:${
              achievement.earnedBy.includes(userId) ? 1 : 0
            }`,
        )
        .join(','),
    ].join('|')

    if (autoEvalKey.current === key) return
    autoEvalKey.current = key
    autoEvalRunning.current = true

    void evaluateAchievements(userId, {
      completedMissions: completed.length,
      groupMissions,
      points: userPoints,
      totalXp: userTotalXp,
    })
      .catch((error) => {
        autoEvalKey.current = ''
        setToast(
          error instanceof Error
            ? error.message
            : 'No pudimos desbloquear los logros automáticos.',
        )
      })
      .finally(() => {
        autoEvalRunning.current = false
      })
  }, [
    achievements,
    evaluateAchievements,
    missions,
    userId,
    userPoints,
    userTotalXp,
  ])

  function openCreate() {
    setEditingAchievement(null)
    setFormOpen(true)
  }

  function openEdit(achievement: Achievement) {
    setEditingAchievement(achievement)
    setFormOpen(true)
  }

  async function handleSubmit(draft: AchievementDraft) {
    try {
      if (editingAchievement) {
        await updateAchievement(editingAchievement.id, draft)
        setToast('Logro actualizado.')
      } else {
        await createAchievement(draft)
        setToast('Logro creado.')
      }
      setFormOpen(false)
    } catch (error) {
      // El modal muestra el error inline; así el usuario no pierde lo cargado.
      throw error instanceof Error
        ? error
        : new Error('No pudimos guardar el logro.')
    }
  }

  async function handleDelete() {
    if (!deletingAchievement) return
    try {
      await deleteAchievement(deletingAchievement.id)
      setDeletingAchievement(null)
      setToast('Logro eliminado.')
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'No pudimos eliminar el logro.',
      )
    }
  }

  async function handleAward(targetUserId: string) {
    if (!awardingAchievement) return
    try {
      const awarded = await awardAchievement(awardingAchievement.id, targetUserId)
      setAwardingAchievement(null)
      if (!awarded) {
        setToast('Ese integrante ya tenía este logro.')
      }
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'No pudimos asignar el logro.',
      )
    }
  }

  return (
    <div className="animate-fade-up pb-2">
      <PageHeader
        title="Logros"
        subtitle="Insignias que guardan cada historia. La colección está lista para empezar."
        actions={
          <AdminOnly>
            <button
              type="button"
              onClick={openCreate}
              className="btn-gold h-10 w-full px-4 sm:w-auto"
            >
              <Plus size={15} strokeWidth={2.2} />
              Añadir logro
            </button>
          </AdminOnly>
        }
      />

      {error && (
        <div
          role="alert"
          className="mt-5 flex flex-col gap-3 rounded-xl border border-[#4a2a24] bg-[#2a1a17]/60 px-4 py-3 text-[11.5px] text-[#e2a297] sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refreshAchievements()}
            className="shrink-0 rounded-lg border border-[#4a2a24] px-3 py-1.5 text-[11px] font-medium text-[#e2a297] transition hover:bg-[#3a2420]"
          >
            Reintentar
          </button>
        </div>
      )}

      {loading && achievements.length === 0 && !error && (
        <p className="mt-5 text-[11px] text-muted">Cargando logros…</p>
      )}

      <section className="card mt-6 p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 lg:max-w-md">
            <div className="flex items-end gap-2">
              <span className="text-[36px] font-semibold leading-none tracking-[-0.04em] text-white">
                {earned.length}
              </span>
              <span className="pb-1 text-[12.5px] text-muted">
                de {achievements.length} desbloqueados
              </span>
            </div>
            <ProgressBar
              value={percent}
              className="mt-3 h-1.5"
              label={`${percent}% de los logros desbloqueados`}
            />
            <p className="mt-2.5 text-[10.5px] text-muted">
              Colección personal de {user?.name ?? 'la temporada'} ·{' '}
              {achievements.length} logros en la temporada
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 lg:w-[340px]">
            <SummaryStat icon={Crown} label="Oro" value={goldCount} tone="text-gold" />
            <SummaryStat
              icon={EyeOff}
              label="Secretos"
              value={secretCount}
              tone="text-[#c5b8f0]"
            />
            <SummaryStat icon={Lock} label="Bloqueados" value={lockedCount} />
          </div>
        </div>
      </section>

      {achievements.length > 0 ? (
        <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {achievements.map((achievement) => (
            <AchievementCard
              key={achievement.id}
              achievement={achievement}
              earned={earnedIds.has(achievement.id)}
              onAward={setAwardingAchievement}
              onEdit={openEdit}
              onDelete={setDeletingAchievement}
            />
          ))}
        </div>
      ) : (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-panel/40 px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-[#111622] text-gold">
            <Sparkles size={20} strokeWidth={1.6} />
          </span>
          <h2 className="mt-4 text-[17px] font-semibold text-white">
            La colección está esperando su primera insignia
          </h2>
          <p className="mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-muted">
            Creá un logro para que el grupo tenga un nuevo objetivo por descubrir.
          </p>
          <AdminOnly>
            <button type="button" onClick={openCreate} className="btn-gold mt-5 h-10 px-4">
              <Plus size={15} strokeWidth={2.2} />
              Añadir logro
            </button>
          </AdminOnly>
        </div>
      )}

      <footer className="mt-8 flex flex-col gap-2 text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>
          {earned.length} conseguidos · {lockedCount} por descubrir
        </span>
        <span className="flex items-center gap-1.5">
          <Award size={12} strokeWidth={1.8} className="text-gold" />
          Cada insignia cuenta una parte del verano.
        </span>
      </footer>

      <AchievementFormModal
        open={formOpen}
        achievement={editingAchievement}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
      />

      <DeleteAchievementModal
        achievement={deletingAchievement}
        onClose={() => setDeletingAchievement(null)}
        onConfirm={handleDelete}
      />

      <AwardAchievementModal
        achievement={awardingAchievement}
        onClose={() => setAwardingAchievement(null)}
        onAward={handleAward}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[80] flex items-center gap-2 rounded-xl border border-line bg-[#111622] px-4 py-3 text-[12px] text-white shadow-2xl animate-soft-in"
        >
          <Award size={15} strokeWidth={1.8} className="text-mint" />
          {toast}
        </div>
      )}
    </div>
  )
}
