import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  ArchiveCategory,
  ArchiveDraft,
  ArchiveItem,
  ArchiveMediaType,
} from '../data/archive'
import type { User } from '../data/users'
import {
  isStoragePath,
  resolveMediaUrl,
  uploadMedia,
} from '../lib/supabaseMedia'
import { supabase, supabaseErrorMessage } from '../lib/supabase'
import { useAuth } from './AuthContext'

interface ArchiveRow {
  id: string
  title: string
  type: ArchiveMediaType
  category: ArchiveCategory
  file_name: string
  mime_type: string | null
  file_size: number | null
  storage_path: string | null
  public_url: string | null
  author_id: string
  created_at: string
}

interface ArchiveContextValue {
  archive: ArchiveItem[]
  addArchiveItem: (draft: ArchiveDraft, authorId: string) => Promise<ArchiveItem>
  deleteArchiveItem: (item: ArchiveItem) => Promise<void>
}

const ArchiveContext = createContext<ArchiveContextValue | null>(null)

function newArchiveId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `archive-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

async function mapArchiveRow(row: ArchiveRow, users: User[]): Promise<ArchiveItem> {
  const authorSlug =
    users.find((member) => member.profileId === row.author_id)?.id ??
    row.author_id

  return {
    id: row.id,
    title: row.title,
    type: row.type,
    category: row.category,
    fileName: row.file_name,
    mimeType: row.mime_type ?? '',
    fileSize: Number(row.file_size) || 0,
    authorId: authorSlug,
    createdAt: row.created_at,
    storagePath: row.storage_path ?? undefined,
    publicUrl:
      (await resolveMediaUrl(row.storage_path)) ??
      (await resolveMediaUrl(row.public_url)) ??
      undefined,
  }
}

async function fetchArchive(users: User[]): Promise<ArchiveItem[]> {
  if (!supabase) throw new Error('Supabase no está configurado.')

  const { data, error } = await supabase
    .from('archive_items')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(
      supabaseErrorMessage(error, 'No pudimos cargar el Archivo desde Supabase.'),
    )
  }

  const rows = (data ?? []) as unknown as ArchiveRow[]
  return Promise.all(rows.map((row) => mapArchiveRow(row, users)))
}

export function ArchiveProvider({ children }: { children: ReactNode }) {
  const { user, users, isAdmin } = useAuth()
  const [archive, setArchive] = useState<ArchiveItem[]>([])

  const loadArchive = useCallback(async () => {
    if (!user || !supabase) {
      setArchive([])
      return []
    }

    const next = await fetchArchive(users)
    setArchive(next)
    return next
  }, [user, users])

  useEffect(() => {
    if (!user || !supabase) {
      setArchive([])
      return
    }

    void loadArchive().catch(() => setArchive([]))
  }, [loadArchive, user])

  useEffect(() => {
    if (!supabase || !user) return

    const client = supabase
    const channel = client
      .channel('verano-archive')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'archive_items' },
        () => void loadArchive().catch(() => undefined),
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [loadArchive, user])

  const addArchiveItem = useCallback(
    async (draft: ArchiveDraft, authorId: string) => {
      if (!supabase || !user) throw new Error('No hay una sesión activa.')
      if (!draft.file) throw new Error('Elegí una foto o un video para subir.')

      const author = users.find((member) => member.id === authorId) ?? user
      if (author.profileId !== user.profileId) {
        throw new Error('Solo podés subir archivos con tu propia cuenta.')
      }

      const storagePath = await uploadMedia(
        draft.file,
        `${user.profileId}/archive`,
      )

      const { data, error } = await supabase
        .from('archive_items')
        .insert({
          id: newArchiveId(),
          title: draft.title,
          type: draft.type,
          category: draft.category,
          file_name: draft.fileName,
          mime_type: draft.mimeType,
          file_size: draft.fileSize,
          storage_path: storagePath,
          public_url: null,
          author_id: user.profileId,
        })
        .select('*')
        .single()

      if (error) {
        await supabase.storage.from('archive').remove([storagePath])
        throw new Error(
          supabaseErrorMessage(error, 'No pudimos guardar el archivo en Supabase.'),
        )
      }

      const created = await mapArchiveRow(
        data as unknown as ArchiveRow,
        users,
      )
      await loadArchive().catch(() => undefined)
      return created
    },
    [loadArchive, user, users],
  )

  const deleteArchiveItem = useCallback(
    async (item: ArchiveItem) => {
      if (!supabase || !user) throw new Error('No hay una sesión activa.')

      const canDelete =
        isAdmin ||
        item.authorId === user.id ||
        item.authorId === user.profileId

      if (!canDelete) {
        throw new Error('Solo el autor o el administrador puede eliminar este recuerdo.')
      }

      // Quitamos la tarjeta de inmediato para que la galería responda al toque.
      setArchive((current) => current.filter((entry) => entry.id !== item.id))

      try {
        if (isStoragePath(item.storagePath)) {
          const { error: storageError } = await supabase.storage
            .from('archive')
            .remove([item.storagePath])

          if (storageError) {
            throw new Error(
              supabaseErrorMessage(
                storageError,
                'No pudimos borrar el archivo de Storage.',
              ),
            )
          }
        }

        const { data, error } = await supabase
          .from('archive_items')
          .delete()
          .eq('id', item.id)
          .select('id')

        if (error) {
          throw new Error(
            supabaseErrorMessage(error, 'No pudimos eliminar el recuerdo.'),
          )
        }

        if (!data || data.length === 0) {
          throw new Error(
            'No pudimos eliminar el recuerdo. Verificá que tengas permisos.',
          )
        }
      } catch (error) {
        // Si algo falla, restauramos la fila desde Supabase.
        await loadArchive().catch(() => undefined)
        throw error
      }
    },
    [isAdmin, loadArchive, user],
  )

  const value = useMemo<ArchiveContextValue>(
    () => ({ archive, addArchiveItem, deleteArchiveItem }),
    [archive, addArchiveItem, deleteArchiveItem],
  )

  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>
}

export function useArchive(): ArchiveContextValue {
  const context = useContext(ArchiveContext)
  if (!context) throw new Error('useArchive debe usarse dentro de <ArchiveProvider>.')
  return context
}
