import { Camera, Download, Film, Trash2 } from 'lucide-react'
import type { ArchiveItem } from '../../data/archive'
import { formatArchiveDate } from '../../data/archive'
import type { User } from '../../data/users'
import { Avatar } from '../ui/Avatar'
import { ARCHIVE_CATEGORY_VISUALS } from './archiveMeta'

interface ArchiveCardProps {
  item: ArchiveItem
  author: User | undefined
  onOpen: (item: ArchiveItem) => void
  onDownload: (item: ArchiveItem) => void
  /** Se omite cuando el usuario no es el autor ni el administrador. */
  onDelete?: (item: ArchiveItem) => void
}

export function ArchiveCard({
  item,
  author,
  onOpen,
  onDownload,
  onDelete,
}: ArchiveCardProps) {
  const category = ARCHIVE_CATEGORY_VISUALS[item.category]
  const CategoryIcon = category.icon
  const isVideo = item.type === 'Video' || item.mimeType.startsWith('video/')
  const TypeIcon = isVideo ? Film : Camera
  const extension = item.fileName.split('.').pop()?.toUpperCase() ?? item.type

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Ver ${item.title}`}
      title={`Ver ${item.title}`}
      onClick={() => onOpen(item)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen(item)
        }
      }}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-[#2c3a4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
    >
      <div
        className="relative h-[132px] overflow-hidden border-b border-line/70"
        style={{ background: category.gradient }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 20%, ${category.tone}, transparent 45%), repeating-linear-gradient(135deg, transparent 0, transparent 14px, ${category.tone} 14px, ${category.tone} 15px)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 -right-4 opacity-[0.08]"
          style={{ color: category.tone }}
        >
          <CategoryIcon size={128} strokeWidth={1} />
        </div>

        <span
          className={
            isVideo
              ? 'absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-[#2a2417]/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-gold backdrop-blur-sm'
              : 'absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[#31516c] bg-[#132231]/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#9ac8ef] backdrop-blur-sm'
          }
        >
          <TypeIcon size={11} strokeWidth={2} />
          {item.type}
        </span>

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onDownload(item)
            }}
            onKeyDown={(event) => event.stopPropagation()}
            aria-label={`Descargar ${item.title}`}
            title="Descargar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#0b0f19]/55 text-fog backdrop-blur-sm transition hover:border-gold/40 hover:bg-[#0b0f19]/80 hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
          >
            <Download size={14} strokeWidth={1.9} />
          </button>

          {onDelete ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onDelete(item)
              }}
              onKeyDown={(event) => event.stopPropagation()}
              aria-label={`Eliminar ${item.title}`}
              title="Eliminar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#0b0f19]/55 text-fog backdrop-blur-sm transition hover:border-[#7a3a30] hover:bg-[#2a1a17]/90 hover:text-[#e2a297] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2a297]/50"
            >
              <Trash2 size={14} strokeWidth={1.9} />
            </button>
          ) : null}
        </div>

        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-xl border backdrop-blur-sm"
            style={{
              color: category.tone,
              borderColor: `${category.tone}38`,
              backgroundColor: `${category.tone}14`,
            }}
          >
            <CategoryIcon size={20} strokeWidth={1.55} />
          </span>
          <span className="text-[8.5px] font-medium uppercase tracking-[0.18em] text-white/25">
            {extension}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <span
          className="inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.14em]"
          style={{
            color: category.tone,
            borderColor: `${category.tone}30`,
            backgroundColor: `${category.tone}0d`,
          }}
        >
          <CategoryIcon size={10} strokeWidth={1.9} />
          {item.category}
        </span>

        <h3 className="mt-3 line-clamp-2 min-h-[44px] text-[17px] font-semibold leading-[1.3] tracking-[-0.015em] text-white">
          {item.title}
        </h3>

        <div className="mt-auto flex items-center gap-2.5 border-t border-line/70 pt-3.5">
          {author ? (
            <Avatar user={author} size="xs" />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-line text-[10px] font-semibold text-muted">
              ?
            </span>
          )}
          <p className="min-w-0 text-[10.5px] leading-snug text-muted">
            Subido el <span className="text-fog">{formatArchiveDate(item.createdAt)}</span> por{' '}
            <span className="text-fog">{author?.name ?? 'Alguien'}</span>
          </p>
        </div>
      </div>
    </article>
  )
}
