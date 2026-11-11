import {
  ChefHat,
  Compass,
  Dumbbell,
  PartyPopper,
  Plane,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import type { ArchiveCategory } from '../../data/archive'

export interface ArchiveCategoryVisual {
  icon: LucideIcon
  /** Color de acento de la categoría. */
  tone: string
  /** Degradado suave para la portada simulada. */
  gradient: string
}

export const ARCHIVE_CATEGORY_VISUALS: Record<ArchiveCategory, ArchiveCategoryVisual> = {
  Aventuras: {
    icon: Compass,
    tone: '#84d7b6',
    gradient: 'linear-gradient(135deg, #13251f 0%, #0b111c 68%)',
  },
  Deportes: {
    icon: Dumbbell,
    tone: '#7cb8e8',
    gradient: 'linear-gradient(135deg, #122332 0%, #0b111c 68%)',
  },
  Cocina: {
    icon: ChefHat,
    tone: '#e2a297',
    gradient: 'linear-gradient(135deg, #281a18 0%, #0b111c 68%)',
  },
  Joda: {
    icon: PartyPopper,
    tone: '#e5c158',
    gradient: 'linear-gradient(135deg, #282315 0%, #0b111c 68%)',
  },
  Viaje: {
    icon: Plane,
    tone: '#a99be0',
    gradient: 'linear-gradient(135deg, #201c31 0%, #0b111c 68%)',
  },
  Otro: {
    icon: Sparkles,
    tone: '#b8c4d6',
    gradient: 'linear-gradient(135deg, #1b2130 0%, #0b111c 68%)',
  },
}
