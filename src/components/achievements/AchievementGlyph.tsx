import {
  Bike,
  BookOpen,
  Camera,
  ChefHat,
  Compass,
  Footprints,
  Mountain,
  PiggyBank,
  Sparkles,
  Sun,
  Sunrise,
  Tent,
  Trophy,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import type { AchievementIcon } from '../../data/achievements'

const ICONS: Record<AchievementIcon, LucideIcon> = {
  footprints: Footprints,
  users: UsersRound,
  sun: Sun,
  sunrise: Sunrise,
  camera: Camera,
  chef: ChefHat,
  book: BookOpen,
  bike: Bike,
  piggy: PiggyBank,
  tent: Tent,
  trophy: Trophy,
  sparkles: Sparkles,
  compass: Compass,
  mountain: Mountain,
}

export const ACHIEVEMENT_ICON_CHOICES: Array<{
  value: AchievementIcon
  label: string
}> = [
  { value: 'trophy', label: 'Trofeo' },
  { value: 'footprints', label: 'Huellas' },
  { value: 'sun', label: 'Sol' },
  { value: 'camera', label: 'Cámara' },
  { value: 'compass', label: 'Brújula' },
  { value: 'sparkles', label: 'Destellos' },
  { value: 'users', label: 'Equipo' },
  { value: 'mountain', label: 'Montaña' },
]

interface AchievementGlyphProps {
  icon: AchievementIcon
  size?: number
  strokeWidth?: number
  className?: string
}

export function AchievementGlyph({
  icon,
  size = 24,
  strokeWidth = 1.5,
  className,
}: AchievementGlyphProps) {
  const Icon = ICONS[icon] ?? Trophy
  return <Icon size={size} strokeWidth={strokeWidth} className={className} />
}
