import {
  Bike,
  BookOpen,
  Gamepad2,
  Mountain,
  PiggyBank,
  Sunrise,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import type { MissionIcon } from '../../data/missions'

const ICONS: Record<MissionIcon, LucideIcon> = {
  gamepad: Gamepad2,
  bike: Bike,
  piggy: PiggyBank,
  sunrise: Sunrise,
  users: UsersRound,
  book: BookOpen,
  mountain: Mountain,
}

interface MissionGlyphProps {
  icon: MissionIcon
  size?: number
  strokeWidth?: number
  className?: string
}

export function MissionGlyph({ icon, size = 22, strokeWidth = 1.5, className }: MissionGlyphProps) {
  const Icon = ICONS[icon] ?? BookOpen
  return <Icon size={size} strokeWidth={strokeWidth} className={className} />
}
