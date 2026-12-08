import { useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { DuoRanking } from '../components/rankings/DuoRanking'
import { GroupRanking } from '../components/rankings/GroupRanking'
import { IndividualRanking } from '../components/rankings/IndividualRanking'
import { cn } from '../lib/cn'

type RankingTab = 'individual' | 'duos' | 'group'

const TABS: Array<{ value: RankingTab; label: string }> = [
  { value: 'individual', label: 'Individual' },
  { value: 'duos', label: 'Duplas' },
  { value: 'group', label: 'Grupal' },
]

export default function RankingsPage() {
  const [tab, setTab] = useState<RankingTab>('individual')

  return (
    <div className="animate-fade-up pb-2">
      <PageHeader
        title="Rankings"
        subtitle="El mapa de la competencia: puntos, niveles y el pulso colectivo del grupo."
      />

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Tipo de ranking"
          className="inline-flex rounded-xl border border-line bg-[#0d1320] p-1"
        >
          {TABS.map((item) => {
            const active = tab === item.value
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                id={`ranking-tab-${item.value}`}
                aria-selected={active}
                aria-controls="ranking-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => setTab(item.value)}
                className={cn(
                  'rounded-lg px-4 py-2 text-[12px] font-medium transition',
                  active
                    ? 'bg-warm text-gold shadow-[0_1px_0_rgba(229,193,88,0.08)_inset]'
                    : 'text-muted hover:text-white',
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        <p className="hidden text-[10.5px] text-muted sm:block">
          Puntos y XP desde Supabase · Tiempo real
        </p>
      </div>

      <div
        key={tab}
        role="tabpanel"
        id="ranking-panel"
        aria-labelledby={`ranking-tab-${tab}`}
        className="mt-5 animate-[soft-in_200ms_ease-out_both]"
      >
        {tab === 'individual' ? (
          <IndividualRanking />
        ) : tab === 'duos' ? (
          <DuoRanking />
        ) : (
          <GroupRanking />
        )}
      </div>
    </div>
  )
}
