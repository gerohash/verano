import { ActivityHeatmap } from '../components/profile/ActivityHeatmap'
import { FeaturedAchievements } from '../components/profile/FeaturedAchievements'
import { ProfileHero } from '../components/profile/ProfileHero'
import { ProfileRecords } from '../components/profile/ProfileRecords'
import { PageHeader } from '../components/layout/PageHeader'
import { useAchievements } from '../context/AchievementsContext'
import { useArchive } from '../context/ArchiveContext'
import { useAuth } from '../context/AuthContext'
import {
  getEarnedAchievements,
  type Achievement,
} from '../data/achievements'
import { PROFILE_DETAILS } from '../data/profile'
import { getIndividualRanking } from '../data/rankings'

export default function ProfilePage() {
  const { user, users } = useAuth()
  const { achievements } = useAchievements()
  const { archive } = useArchive()

  if (!user) return null

  const details = PROFILE_DETAILS[user.id] ?? {
    favoriteCategory: 'Aventuras',
    fastestMission: { title: 'Todavía sin récord', time: '—' },
    archiveContributions: 0,
    featuredAchievementIds: [],
    heatmapSeed: 7,
  }
  const archiveContributions = archive.filter(
    (item) => item.authorId === user.id,
  ).length
  const profileDetails = { ...details, archiveContributions }
  const earned = getEarnedAchievements(achievements, user.id)
  const earnedIds = new Set(earned.map((achievement) => achievement.id))
  const byId = new Map(achievements.map((achievement) => [achievement.id, achievement]))

  const favorites = details.featuredAchievementIds
    .map((id) => byId.get(id))
    .filter((achievement): achievement is Achievement => Boolean(achievement))
    .filter((achievement) => earnedIds.has(achievement.id))

  const fill = earned.filter(
    (achievement) => !favorites.some((favorite) => favorite.id === achievement.id),
  )
  const featured = [...favorites, ...fill].slice(0, 3)
  const ranking = getIndividualRanking(users)
  const rankPosition =
    user.points > 0
      ? ranking.findIndex((member) => member.id === user.id) + 1
      : 0

  return (
    <div className="animate-fade-up space-y-8 pb-2">
      <PageHeader
        title="Perfil"
        subtitle="Tu temporada, tus récords y los días que ya son recuerdo."
      />

      <ProfileHero
        user={user}
        earnedCount={earned.length}
        rankPosition={rankPosition}
      />

      <FeaturedAchievements achievements={featured} />

      <ProfileRecords details={profileDetails} />

      <ActivityHeatmap seed={details.heatmapSeed} userName={user.name} />

      <footer className="flex flex-col gap-2 border-t border-line/60 pt-5 text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>
          {user.name} · Nivel {user.level} · {user.points} puntos
        </span>
        <span>Tu historia sigue escribiéndose.</span>
      </footer>
    </div>
  )
}
