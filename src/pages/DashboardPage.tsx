import { ActiveMissionCard } from '../components/dashboard/ActiveMissionCard'
import { ActivityFeed } from '../components/dashboard/ActivityFeed'
import { AdminPushPanel } from '../components/dashboard/AdminPushPanel'
import { GroupProgressCard } from '../components/dashboard/GroupProgressCard'
import { HeroBanner } from '../components/dashboard/HeroBanner'
import { PlayerCard } from '../components/dashboard/PlayerCard'
import { RankingCard } from '../components/dashboard/RankingCard'
import { RecentMedals } from '../components/dashboard/RecentMedals'
import { MissionProposalsSection } from '../components/missions/MissionProposalsSection'
import { DuoRanking } from '../components/rankings/DuoRanking'

export default function DashboardPage() {
  return (
    <div className="animate-fade-up space-y-8 pb-2">
      <HeroBanner />

      <AdminPushPanel />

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
