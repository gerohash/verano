import {
  Archive,
  Award,
  BarChart3,
  Flag,
  House,
  MapPinned,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  /** Solo activo en coincidencia exacta (Inicio). */
  end?: boolean
  subtitle: string
  description: string
  step: string
}

export const NAV_ITEMS: NavItem[] = [
  {
    path: '/',
    label: 'Inicio',
    icon: House,
    end: true,
    subtitle: 'Tu verano, de un vistazo.',
    description: 'El pulso de la temporada: tu progreso, la misión activa y el camino del grupo.',
    step: 'Paso 1',
  },
  {
    path: '/mapa',
    label: 'Mapa',
    icon: MapPinned,
    subtitle: 'Cipolletti, punto por punto.',
    description: 'Misiones, casas, spots y el radar del grupo en un solo mapa.',
    step: 'Paso 7',
  },
  {
    path: '/misiones',
    label: 'Misiones',
    icon: Flag,
    subtitle: 'La temporada, misión a misión.',
    description: 'Elegí tu próxima historia entre los retos del verano.',
    step: 'Paso 2',
  },
  {
    path: '/rankings',
    label: 'Rankings',
    icon: BarChart3,
    subtitle: 'El pulso competitivo de la temporada.',
    description: 'Puntos, XP y posiciones de la temporada.',
    step: 'Paso 3',
  },
  {
    path: '/logros',
    label: 'Logros',
    icon: Award,
    subtitle: 'Cada insignia guarda una historia.',
    description: 'Las medallas que ya son parte del verano.',
    step: 'Paso 3',
  },
  {
    path: '/perfil',
    label: 'Perfil',
    icon: UserRound,
    subtitle: 'Tu verano, en primera persona.',
    description: 'Tus estadísticas, logros destacados y mapa de calor.',
    step: 'Paso 3',
  },
  {
    path: '/archivo',
    label: 'Archivo',
    icon: Archive,
    subtitle: 'El banco de recuerdos del verano.',
    description: 'Fotos y videos para revivir y armar el documental.',
    step: 'Paso 4',
  },
]

export function getNavItem(pathname: string): NavItem {
  return (
    NAV_ITEMS.find((item) => (item.end ? pathname === item.path : pathname.startsWith(item.path))) ?? NAV_ITEMS[0]
  )
}
