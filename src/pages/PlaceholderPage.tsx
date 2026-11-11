import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { getNavItem } from '../config/navigation'

export default function PlaceholderPage() {
  const nav = getNavItem(useLocation().pathname)
  const Icon = nav.icon
  const isNextStep = nav.step.startsWith('Paso')

  return (
    <div className="animate-fade-up pb-6">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
        <p className="eyebrow">{nav.step}</p>
      </div>

      <h2 className="mt-4 font-display text-[40px] italic leading-none tracking-[-0.01em] text-white sm:text-[46px]">
        {nav.label}
      </h2>
      <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-muted">{nav.description}</p>

      <div className="card mt-8 flex min-h-[330px] flex-col items-center justify-center px-6 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/25 bg-gold/[0.04] text-gold">
          <Icon size={23} strokeWidth={1.5} />
        </span>

        <p className="eyebrow mt-5">En construcción</p>
        <h3 className="mt-2 text-[17px] font-semibold text-white">
          {isNextStep ? `${nav.label} llega en el ${nav.step.toLowerCase()}` : 'Esta sección se suma más adelante'}
        </h3>
        <p className="mt-2 max-w-sm text-[12px] leading-relaxed text-muted">
          Estamos armando el proyecto paso a paso, pantalla por pantalla.
        </p>

        <Link to="/" className="btn-gold mt-6">
          <ArrowLeft size={14} strokeWidth={2} />
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
