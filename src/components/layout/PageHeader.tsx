import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle: string
  eyebrow?: string
  actions?: ReactNode
}

/** Cabecera compartida por las secciones principales de la temporada. */
export function PageHeader({
  title,
  subtitle,
  eyebrow = 'Temporada 2026',
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <span className="theme-dot h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_10px_rgba(229,193,88,0.55)]" />
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-gold/80">
            {eyebrow}
          </p>
        </div>
        <h1 className="theme-title mt-3 text-[34px] font-semibold tracking-[-0.035em] text-white sm:text-[38px]">
          {title}
        </h1>
        <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted">{subtitle}</p>
      </div>

      {actions ? <div className="w-full shrink-0 sm:w-auto">{actions}</div> : null}
    </header>
  )
}
