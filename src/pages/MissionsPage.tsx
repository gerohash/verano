import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Plus, Sparkles } from 'lucide-react'
import { AdminOnly } from '../components/AdminOnly'
import { CelebrationBurst } from '../components/missions/CelebrationBurst'
import { DeleteMissionModal } from '../components/missions/DeleteMissionModal'
import { MissionCard } from '../components/missions/MissionCard'
import { MissionFormModal } from '../components/missions/MissionFormModal'
import { StartMissionModal } from '../components/missions/StartMissionModal'
import {
  MISSION_CATEGORIES,
  type MissionCategory,
  type MissionDraft,
  type MissionView,
} from '../data/missions'
import { useAchievements } from '../context/AchievementsContext'
import { useAuth } from '../context/AuthContext'
import { useMissions } from '../context/MissionsContext'
import { useToast } from '../context/ToastContext'
import { cn } from '../lib/cn'

type MissionFilter = 'Todo' | MissionCategory | 'Grupales'

const FILTERS: MissionFilter[] = ['Todo', ...MISSION_CATEGORIES, 'Grupales']

export default function MissionsPage() {
  const {
    missions,
    createMission,
    updateMission,
    deleteMission,
    startMission,
    completeMission,
  } = useMissions()
  const { user } = useAuth()
  const { evaluateAchievements } = useAchievements()
  const { showMissionToast } = useToast()
  const [filter, setFilter] = useState<MissionFilter>('Todo')
  const [formOpen, setFormOpen] = useState(false)
  const [editingMission, setEditingMission] = useState<MissionView | null>(null)
  const [deletingMission, setDeletingMission] = useState<MissionView | null>(null)
  const [startingMission, setStartingMission] = useState<MissionView | null>(null)
  const [finishingId, setFinishingId] = useState<string | null>(null)
  const [celebrationKey, setCelebrationKey] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const finishTimer = useRef<number | null>(null)
  const celebrationTimer = useRef<number | null>(null)

  const filteredMissions = useMemo(
    () =>
      missions.filter((mission) => {
        if (filter === 'Todo') return true
        if (filter === 'Grupales') return mission.isGroup
        return mission.category === filter
      }),
    [missions, filter],
  )

  const counts = useMemo(
    () => ({
      available: filteredMissions.filter((mission) => mission.status === 'available').length,
      progress: filteredMissions.filter((mission) => mission.status === 'progress').length,
      done: filteredMissions.filter((mission) => mission.status === 'done').length,
    }),
    [filteredMissions],
  )

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 2800)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    return () => {
      if (finishTimer.current) window.clearTimeout(finishTimer.current)
      if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current)
    }
  }, [])

  function openCreate() {
    setEditingMission(null)
    setFormOpen(true)
  }

  function openEdit(mission: MissionView) {
    setEditingMission(mission)
    setFormOpen(true)
  }

  async function handleSubmit(draft: MissionDraft) {
    try {
      if (editingMission) {
        await updateMission(editingMission.id, draft)
        setToast('Misión actualizada.')
      } else {
        await createMission(draft)
        setFilter('Todo')
        setToast('Misión creada.')
      }
      setFormOpen(false)
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'No pudimos guardar la misión.',
      )
    }
  }

  async function handleDelete() {
    if (!deletingMission) return
    try {
      await deleteMission(deletingMission.id)
      setDeletingMission(null)
      setToast('Misión eliminada.')
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'No pudimos eliminar la misión.',
      )
    }
  }

  async function confirmStart() {
    if (!startingMission) return
    try {
      const started = await startMission(startingMission.id)
      setStartingMission(null)
      if (started) setToast('Misión en proceso. ¡A por ello!')
      else setToast('No pudimos iniciar la misión. Probá de nuevo.')
    } catch (error) {
      setStartingMission(null)
      setToast(
        error instanceof Error ? error.message : 'No pudimos iniciar la misión.',
      )
    }
  }

  function handleFinish(mission: MissionView) {
    if (finishingId || !user) return

    setFinishingId(mission.id)
    setCelebrationKey(Date.now())

    if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current)
    celebrationTimer.current = window.setTimeout(() => setCelebrationKey(0), 1700)

    if (finishTimer.current) window.clearTimeout(finishTimer.current)
    finishTimer.current = window.setTimeout(() => {
      void finishMission(mission)
    }, 680)
  }

  async function finishMission(mission: MissionView) {
    if (!user) return

    try {
      const completed = await completeMission(mission.id)
      setFinishingId(null)
      if (!completed) return

      const completedBefore = missions.filter((item) => item.status === 'done')
      const completedMissions = completedBefore.length + 1
      const groupMissions =
        completedBefore.filter((item) => item.isGroup).length +
        (completed.isGroup ? 1 : 0)
      const nextPoints = user.points + completed.points
      const nextXp = user.totalXp + completed.xp

      showMissionToast({
        title: completed.title,
        points: completed.points,
        xp: completed.xp,
        recipientName: user.name,
      })
      await evaluateAchievements(user.id, {
        completedMissions,
        groupMissions,
        points: nextPoints,
        totalXp: nextXp,
      })
    } catch (error) {
      setFinishingId(null)
      setToast(
        error instanceof Error ? error.message : 'No pudimos completar la misión.',
      )
    }
  }

  const listLabel =
    filter === 'Todo'
      ? 'Todas las misiones'
      : filter === 'Grupales'
        ? 'Misiones grupales'
        : `Misiones de ${filter}`

  return (
    <div className="animate-fade-up pb-2">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_10px_rgba(229,193,88,0.55)]" />
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-gold/80">
              Temporada 2026
            </p>
          </div>
          <h1 className="mt-3 text-[34px] font-semibold tracking-[-0.035em] text-white sm:text-[38px]">
            Misiones
          </h1>
          <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted">
            Nuevos retos, grandes momentos. Elegí tu próxima historia.
          </p>
        </div>

        <AdminOnly>
          <button
            type="button"
            onClick={openCreate}
            className="btn-gold h-10 w-full shrink-0 px-4 sm:w-auto"
          >
            <Plus size={15} strokeWidth={2.2} />
            Añadir misión
          </button>
        </AdminOnly>
      </header>

      <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Filtrar misiones">
        {FILTERS.map((option) => {
          const active = filter === option
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(option)}
              className={cn(
                'rounded-full border px-4 py-2 text-[12px] font-medium transition',
                active
                  ? 'border-warmLine bg-warm text-gold'
                  : 'border-line bg-panel text-fog hover:border-[#2a3648] hover:text-white',
              )}
            >
              {option}
            </button>
          )
        })}
      </div>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[11px] text-muted">
          <span className="font-medium text-fog">{listLabel}</span>
          <span className="text-white/25">·</span>
          <span>{filteredMissions.length}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            {counts.available} disponibles
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            {counts.progress} en proceso
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#a7e0ab]" />
            {counts.done} completadas
          </span>
        </div>
      </div>

      {filteredMissions.length > 0 ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredMissions.map((mission) => (
            <MissionCard
              key={mission.id}
              mission={mission}
              onEdit={openEdit}
              onDelete={setDeletingMission}
              onStart={setStartingMission}
              onFinish={handleFinish}
              finishing={finishingId === mission.id}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-panel/40 px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-[#111622] text-gold">
            <Sparkles size={20} strokeWidth={1.6} />
          </span>
          <h2 className="mt-4 text-[17px] font-semibold text-white">
            No hay misiones en esta vista
          </h2>
          <p className="mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-muted">
            {filter === 'Todo'
              ? 'La temporada está esperando su primera misión.'
              : `Todavía no hay misiones para ${filter === 'Grupales' ? 'el grupo' : `la categoría ${filter}`}.`}
          </p>
          <AdminOnly>
            <button type="button" onClick={openCreate} className="btn-gold mt-5 h-10 px-4">
              <Plus size={15} strokeWidth={2.2} />
              Añadir misión
            </button>
          </AdminOnly>
        </div>
      )}

      <footer className="mt-8 flex flex-col gap-2 text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>
          Mostrando {filteredMissions.length} de {missions.length} misiones
        </span>
        <span>Cada misión cuenta. Hacé que este verano sea tuyo.</span>
      </footer>

      <MissionFormModal
        open={formOpen}
        mission={editingMission}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
      />

      <DeleteMissionModal
        mission={deletingMission}
        onClose={() => setDeletingMission(null)}
        onConfirm={handleDelete}
      />

      <StartMissionModal
        mission={startingMission}
        onClose={() => setStartingMission(null)}
        onConfirm={confirmStart}
      />

      {celebrationKey > 0 && <CelebrationBurst key={celebrationKey} />}

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[80] flex items-center gap-2 rounded-xl border border-line bg-[#111622] px-4 py-3 text-[12px] text-white shadow-2xl animate-soft-in"
        >
          <CheckCircle2 size={15} strokeWidth={1.8} className="text-mint" />
          {toast}
        </div>
      )}
    </div>
  )
}
