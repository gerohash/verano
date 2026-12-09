import { ActiveMissionCard } from '../components/dashboard/ActiveMissionCard'
import { ActivityFeed } from '../components/dashboard/ActivityFeed'
import { AdminPushPanel } from '../components/dashboard/AdminPushPanel'
import { GroupProgressCard } from '../components/dashboard/GroupProgressCard'
import { HeroBanner } from '../components/dashboard/HeroBanner'
import { PlayerCard } from '../components/dashboard/PlayerCard'
import { PushNotificationsButton } from '../components/pwa/PushNotificationsButton'
import { RankingCard } from '../components/dashboard/RankingCard'
import { RecentMedals } from '../components/dashboard/RecentMedals'
import { MissionProposalsSection } from '../components/missions/MissionProposalsSection'
import { DuoRanking } from '../components/rankings/DuoRanking'

export default function DashboardPage() {
  return (
    <div className="animate-fade-up space-y-8 pb-2">
      <HeroBanner />

      <div className="space-y-4">
        <section className="card p-4 sm:p-5" aria-labelledby="push-settings-title">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow text-gold/80">Avisos del grupo</p>
              <h2
                id="push-settings-title"
                className="mt-1 text-[15px] font-semibold text-white"
              >
                Recibí las novedades en este dispositivo
              </h2>
              <p className="mt-1 max-w-xl text-[10.5px] leading-relaxed text-muted">
                Activá las notificaciones para enterarte de misiones nuevas,
                propuestas y votaciones aunque la app esté cerrada.
              </p>
            </div>
            <PushNotificationsButton className="sm:w-[270px]" />
          </div>
        </section>

        <AdminPushPanel />
      </div>

      <MissionProposalsSection />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_352px]">
        <div className="min-w-0 space-y-8">
          <PlayerCard />
          <ActiveMissionCard />
          <RecentMedals />
        </div>

        <div className="min-w-0 space-y-8">
          <RankingCard />
          <DuoRanking compact />
          <GroupProgressCard />
        </div>
      </div>

      <ActivityFeed />
    </div>
  )
}
