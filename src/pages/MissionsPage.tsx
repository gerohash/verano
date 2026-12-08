import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Plus, Sparkles } from 'lucide-react'
import { CelebrationBurst } from '../components/missions/CelebrationBurst'
import { DeleteMissionModal } from '../components/missions/DeleteMissionModal'
import { MissionCard } from '../components/missions/MissionCard'
import { MissionFormModal } from '../components/missions/MissionFormModal'
import { StartMissionModal } from '../components/missions/StartMissionModal'
import { Avatar } from '../components/ui/Avatar'
import {
  MISSION_CATEGORIES,
  isMissionAssignedToUser,
  resolveMissionForUser,
  type MissionCategory,
  type MissionDraft,
  type MissionView,
} from '../data/missions'
import { useAchievements } from '../context/AchievementsContext'
import { useAuth } from '../context/AuthContext'
import { useMissionProposals } from '../context/MissionProposalsContext'
import { useMissions } from '../context/MissionsContext'
import { useToast } from '../context/ToastContext'
import { cn } from '../lib/cn'

type MissionFilter = 'Todo' | MissionCategory | 'Grupales'
type MissionViewMode = 'general' | 'personal'
type MissionAudienceFilter = 'mine' | 'all'

const FILTERS: MissionFilter[] = ['Todo', ...MISSION_CATEGORIES, 'Grupales']
const PERSONAL_ORDER = ['gero', 'tomi', 'nico', 'mateo']

export default function MissionsPage() {
  const {
    missions,
    createMission,
    updateMission,
    deleteMission,
    startMission,
    completeMission,
    approveMission,
  } = useMissions()
  const { user, users, isAdmin } = useAuth()
  const { proposeMission } = useMissionProposals()
  const { evaluateAchievements } = useAchievements()
  const { showMissionToast } = useToast()
  const [view, setView] = useState<MissionViewMode>('general')
  const [filter, setFilter] = useState<MissionFilter>('Todo')
  const [audienceFilter, setAudienceFilter] =
    useState<MissionAudienceFilter>('mine')
  const [personalFilter, setPersonalFilter] = useState<string>('Todos')
  const [formOpen, setFormOpen] = useState(false)
  const [editingMission, setEditingMission] = useState<MissionView | null>(null)
  const [deletingMission, setDeletingMission] = useState<MissionView | null>(null)
  const [startingMission, setStartingMission] = useState<MissionView | null>(null)
  const [finishingId, setFinishingId] = useState<string | null>(null)
  const [approvingKey, setApprovingKey] = useState<string | null>(null)
  const [celebrationKey, setCelebrationKey] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const finishTimer = useRef<number | null>(null)
  const celebrationTimer = useRef<number | null>(null)

  const personalUsers = useMemo(() => {
    const order = new Map(PERSONAL_ORDER.map((slug, index) => [slug, index]))
    return users
      .filter((member) => Boolean(member.profileId))
      .slice()
      .sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99))
  }, [users])

  const generalMissions = useMemo(
    () => missions.filter((mission) => !mission.assignedTo),
    [missions],
  )
  const personalMissions = useMemo(
    () => missions.filter((mission) => Boolean(mission.assignedTo)),
    [missions],
  )
  const myGeneralMissions = useMemo(
    () =>
      generalMissions.filter((mission) =>
        isMissionAssignedToUser(mission, user?.id, users),
      ),
    [generalMissions, user?.id, users],
  )

  const filteredGeneralMissions = useMemo(
    () =>
      (audienceFilter === 'mine' ? myGeneralMissions : generalMissions).filter(
        (mission) => {
          if (filter === 'Todo') return true
          if (filter === 'Grupales') return mission.isGroup
          return mission.category === filter
        },
      ),
    [audienceFilter, generalMissions, filter, myGeneralMissions],
  )

  const visiblePersonalMissions = useMemo(() => {
    if (personalFilter === 'Todos') return personalMissions
    return personalMissions.filter((mission) => mission.assignedToSlug === personalFilter)
  }, [personalFilter, personalMissions])

  const visibleMissions =
    view === 'general' ? filteredGeneralMissions : visiblePersonalMissions
  const totalInView =
    view === 'general'
      ? audienceFilter === 'mine'
        ? myGeneralMissions.length
        : generalMissions.length
      : personalMissions.length

  const countsSource = useMemo(
    () =>
      view === 'general'
        ? visibleMissions
        : visiblePersonalMissions.map((mission) => ({
            ...mission,
            status: resolveMissionForUser(mission, mission.assignedToSlug).status,
          })),
    [view, visibleMissions, visiblePersonalMissions],
  )

  const counts = useMemo(
    () => ({
      available: countsSource.filter((mission) => mission.status === 'available').length,
      progress: countsSource.filter((mission) => mission.status === 'progress').length,
      pending: countsSource.filter((mission) => mission.status === 'pending').length,
      done: countsSource.filter((mission) => mission.status === 'done').length,
    }),
    [countsSource],
  )

  const personalGroups = useMemo(
    () =>
      personalUsers
        .filter((member) => personalFilter === 'Todos' || member.id === personalFilter)
        .map((member) => ({
          member,
          missions: personalMissions.filter(
            (mission) => mission.assignedTo === member.profileId,
          ),
        }))
        .filter(
          (group) => personalFilter !== 'Todos' || group.missions.length > 0,
        ),
    [personalFilter, personalMissions, personalUsers],
  )

  const selectedPersonalName = personalUsers.find(
    (member) => member.id === personalFilter,
  )?.name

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
    const assignedMember = draft.assignedTo
      ? users.find((member) => member.profileId === draft.assignedTo)
      : undefined

    try {
      if (editingMission) {
        await updateMission(editingMission.id, draft)
        setToast('Misión actualizada.')
      } else {
        await createMission(draft)
        setToast('Misión creada.')
      }

      if (draft.assignedTo) {
        setView('personal')
        setPersonalFilter(assignedMember?.id ?? 'Todos')
      } else {
        setView('general')
        setAudienceFilter(
          isMissionAssignedToUser(draft, user?.id, users) ? 'mine' : 'all',
        )
        if (!editingMission) setFilter('Todo')
      }

      setFormOpen(false)
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'No pudimos guardar la misión.',
      )
    }
  }

  async function handlePropose(draft: MissionDraft) {
    try {
      await proposeMission(draft)
      setFormOpen(false)
      setEditingMission(null)
      setToast('Propuesta enviada a “Misiones por votar”.')
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : 'No pudimos enviar la propuesta.',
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

      if (completed.status === 'pending') {
        setToast(
          'Misión enviada a validación. La XP se acredita cuando otro integrante la apruebe.',
        )
        return
      }

      setCelebrationKey(Date.now())
      if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current)
      celebrationTimer.current = window.setTimeout(() => setCelebrationKey(0), 1700)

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

  async function handleApprove(mission: MissionView, completerProfileId: string) {
    if (approvingKey) return

    const key = `${mission.id}:${completerProfileId}`
    setApprovingKey(key)

    try {
      const approved = await approveMission(mission.id, completerProfileId)
      if (!approved) {
        setToast('No pudimos aprobar la misión. Probá de nuevo.')
        return
      }

      const completer = users.find(
        (member) => member.profileId === completerProfileId,
      )
      setToast(
        completer
          ? `Misión de ${completer.name} aprobada. La XP ya fue acreditada.`
          : 'Misión aprobada. La XP ya fue acreditada.',
      )
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'No pudimos aprobar la misión.',
      )
    } finally {
      setApprovingKey(null)
    }
  }

  function renderMissionCard(mission: MissionView) {
    return (
      <MissionCard
        key={mission.id}
        mission={mission}
        onEdit={openEdit}
        onDelete={setDeletingMission}
        onStart={setStartingMission}
        onFinish={handleFinish}
        onApprove={handleApprove}
        finishing={finishingId === mission.id}
        approvingKey={approvingKey}
      />
    )
  }

  function renderEmptyState() {
    const isPersonal = view === 'personal'
    return (
      <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-panel/40 px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-[#111622] text-gold">
          <Sparkles size={20} strokeWidth={1.6} />
        </span>
        <h2 className="mt-4 text-[17px] font-semibold text-white">
          {isPersonal ? 'No hay misiones personales' : 'No hay misiones en esta vista'}
        </h2>
        <p className="mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-muted">
          {isPersonal
            ? personalFilter === 'Todos'
              ? 'Creá una misión y asignala a un integrante para verla acá.'
              : `Todavía no hay misiones personales para ${selectedPersonalName ?? 'este integrante'}.`
            : audienceFilter === 'mine' && generalMissions.length > 0
              ? 'No tenés misiones asignadas con este filtro. Probá con “Todas” para ver las del resto.'
              : filter === 'Todo'
                ? 'La temporada está esperando su primera misión.'
                : `Todavía no hay misiones para ${filter === 'Grupales' ? 'el grupo' : `la categoría ${filter}`}.`}
        </p>
        <button type="button" onClick={openCreate} className="btn-gold mt-5 h-10 px-4">
          <Plus size={15} strokeWidth={2.2} />
          Proponer misión
        </button>
      </div>
    )
  }

  const listLabel =
    view === 'general'
      ? filter === 'Todo'
        ? audienceFilter === 'mine'
          ? 'Mis misiones'
          : 'Todas las misiones'
        : filter === 'Grupales'
          ? 'Misiones grupales'
          : `Misiones de ${filter}`
      : personalFilter === 'Todos'
        ? 'Misiones personales'
        : `Misiones de ${selectedPersonalName ?? 'un integrante'}`

  return (
    <div className="animate-fade-up pb-2">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="theme-dot h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_10px_rgba(229,193,88,0.55)]" />
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-gold/80">
              Temporada 2026
            </p>
          </div>
          <h1 className="theme-title mt-3 text-[34px] font-semibold tracking-[-0.035em] text-white sm:text-[38px]">
            Misiones
          </h1>
          <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted">
            Nuevos retos, grandes momentos. Elegí tu próxima historia.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="btn-gold h-10 w-full shrink-0 px-4 sm:w-auto"
        >
          <Plus size={15} strokeWidth={2.2} />
          Proponer misión
        </button>
      </header>

      <div
        className="mt-7 flex flex-wrap gap-2"
        role="tablist"
        aria-label="Vistas de misiones"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === 'general'}
          onClick={() => setView('general')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-medium transition',
            view === 'general'
              ? 'border-warmLine bg-warm text-gold'
              : 'border-line bg-panel text-fog hover:border-[#2a3648] hover:text-white',
          )}
        >
          Misiones Generales
          <span
            className={cn(
              'rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold',
              view === 'general' ? 'bg-gold/15 text-gold' : 'bg-white/[0.04] text-muted',
            )}
          >
            {audienceFilter === 'mine'
              ? myGeneralMissions.length
              : generalMissions.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'personal'}
          onClick={() => setView('personal')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-medium transition',
            view === 'personal'
              ? 'border-warmLine bg-warm text-gold'
              : 'border-line bg-panel text-fog hover:border-[#2a3648] hover:text-white',
          )}
        >
          Misiones Personales
          <span
            className={cn(
              'rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold',
              view === 'personal' ? 'bg-gold/15 text-gold' : 'bg-white/[0.04] text-muted',
            )}
          >
            {personalMissions.length}
          </span>
        </button>
      </div>

      {view === 'general' ? (
        <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar misiones">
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

          <div
            className="ml-auto inline-flex rounded-full border border-line bg-[#0d1320] p-0.5"
            role="group"
            aria-label="Audiencia de las misiones"
          >
            <button
              type="button"
              aria-pressed={audienceFilter === 'mine'}
              onClick={() => setAudienceFilter('mine')}
              className={cn(
                'rounded-full px-3 py-1.5 text-[10.5px] font-medium transition',
                audienceFilter === 'mine'
                  ? 'bg-warm text-gold'
                  : 'text-muted hover:text-white',
              )}
            >
              Mías
            </button>
            <button
              type="button"
              aria-pressed={audienceFilter === 'all'}
              onClick={() => setAudienceFilter('all')}
              className={cn(
                'rounded-full px-3 py-1.5 text-[10.5px] font-medium transition',
                audienceFilter === 'all'
                  ? 'bg-warm text-gold'
                  : 'text-muted hover:text-white',
              )}
            >
              Todas
            </button>
          </div>
        </div>
      ) : (
        <div
          className="mt-5 flex flex-wrap gap-2"
          role="group"
          aria-label="Filtrar misiones personales"
        >
          <button
            type="button"
            aria-pressed={personalFilter === 'Todos'}
            onClick={() => setPersonalFilter('Todos')}
            className={cn(
              'rounded-full border px-4 py-2 text-[12px] font-medium transition',
              personalFilter === 'Todos'
                ? 'border-warmLine bg-warm text-gold'
                : 'border-line bg-panel text-fog hover:border-[#2a3648] hover:text-white',
            )}
          >
            Todos
          </button>
          {personalUsers.map((member) => {
            const active = personalFilter === member.id
            const memberCount = personalMissions.filter(
              (mission) => mission.assignedTo === member.profileId,
            ).length
            return (
              <button
                key={member.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPersonalFilter(member.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-medium transition',
                  active
                    ? 'border-warmLine bg-warm text-gold'
                    : 'border-line bg-panel text-fog hover:border-[#2a3648] hover:text-white',
                )}
              >
                {member.name}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold',
                    active ? 'bg-gold/15 text-gold' : 'bg-white/[0.04] text-muted',
                  )}
                >
                  {memberCount}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[11px] text-muted">
          <span className="font-medium text-fog">{listLabel}</span>
          <span className="text-white/25">·</span>
          <span>{visibleMissions.length}</span>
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
            <span className="h-1.5 w-1.5 rounded-full bg-[#e08a7a]" />
            {counts.pending} pendientes
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#a7e0ab]" />
            {counts.done} completadas
          </span>
        </div>
      </div>

      {view === 'general' ? (
        filteredGeneralMissions.length > 0 ? (
          <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredGeneralMissions.map(renderMissionCard)}
          </div>
        ) : (
          renderEmptyState()
        )
      ) : personalGroups.length > 0 ? (
        <div className="mt-6 space-y-8">
          {personalGroups.map(({ member, missions: groupMissions }) => (
            <section key={member.id} aria-labelledby={`personal-group-${member.id}`}>
              <div className="flex items-center gap-3">
                <Avatar user={member} size="sm" />
                <div className="min-w-0">
                  <h2
                    id={`personal-group-${member.id}`}
                    className="text-[15.5px] font-semibold tracking-[-0.01em] text-white"
                  >
                    {member.name}
                  </h2>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {groupMissions.length === 1
                      ? '1 misión personal'
                      : `${groupMissions.length} misiones personales`}
                  </p>
                </div>
                {member.profileId === user?.profileId && (
                  <span className="ml-auto rounded-full border border-gold/20 bg-gold/[0.06] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-gold/80">
                    Vos
                  </span>
                )}
              </div>

              {groupMissions.length > 0 ? (
                <div className="mt-3 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {groupMissions.map(renderMissionCard)}
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-dashed border-line bg-panel/40 px-4 py-6 text-center text-[11px] text-muted">
                  Todavía no hay misiones personales para {member.name}.
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        renderEmptyState()
      )}

      <footer className="mt-8 flex flex-col gap-2 text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>
          Mostrando {visibleMissions.length} de {totalInView} misiones
        </span>
        <span>Cada misión cuenta. Hacé que este verano sea tuyo.</span>
      </footer>

      <MissionFormModal
        open={formOpen}
        mission={editingMission}
        onClose={() => {
          setFormOpen(false)
          setEditingMission(null)
        }}
        onSubmit={handleSubmit}
        onPropose={handlePropose}
        canCreateDirect={isAdmin}
        canPropose={!editingMission}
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
