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
  /** Opcionales: existen después de ejecutar supabase/step9-map-photos.sql. */
  lat?: number | null
  lng?: number | null
  location_label?: string | null
}

interface LocalArchiveLocation {
  lat: number
  lng: number
  locationLabel?: string
}

const LOCAL_LOCATIONS_KEY = 'verano.archive.locations.v1'

/**
 * Fallback para que las fotos sigan apareciendo en el mapa aunque todavía
 * no se haya ejecutado la migración step9 en Supabase.
 */
function readLocalLocations(): Record<string, LocalArchiveLocation> {
  if (typeof window === 'undefined') return {}

  try {
    const raw = window.localStorage.getItem(LOCAL_LOCATIONS_KEY)
    if (!raw) return {}

    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }

    const locations: Record<string, LocalArchiveLocation> = {}

    for (const [id, value] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue

      const record = value as Record<string, unknown>
      const lat = record.lat
      const lng = record.lng

      if (
        typeof lat !== 'number' ||
        typeof lng !== 'number' ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng)
      ) {
        continue
      }

      locations[id] = {
        lat,
        lng,
        locationLabel:
          typeof record.locationLabel === 'string' &&
          record.locationLabel.trim()
            ? record.locationLabel.trim()
            : undefined,
      }
    }

    return locations
  } catch {
    return {}
  }
}

function writeLocalLocations(
  locations: Record<string, LocalArchiveLocation>,
): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(LOCAL_LOCATIONS_KEY, JSON.stringify(locations))
  } catch {
    // Si el navegador bloquea localStorage, la app sigue funcionando sin fallback.
  }
}

function rememberLocalLocation(
  itemId: string,
  location: LocalArchiveLocation,
): void {
  const locations = readLocalLocations()
  locations[itemId] = location
  writeLocalLocations(locations)
}

function forgetLocalLocation(itemId: string): void {
  const locations = readLocalLocations()
  if (!(itemId in locations)) return
  delete locations[itemId]
  writeLocalLocations(locations)
}

function supabaseErrorCode(error: unknown): string {
  return error && typeof error === 'object' && 'code' in error
    ? String((error as { code?: unknown }).code ?? '')
    : ''
}

function supabaseErrorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message
  }
  return ''
}

function isMissingCoordinatesColumnError(error: unknown): boolean {
  const code = supabaseErrorCode(error)
  if (code === 'PGRST204' || code === '42703') return true

  const message = supabaseErrorText(error).toLowerCase()
  const mentionsColumn =
    message.includes('lat') ||
    message.includes('lng') ||
    message.includes('location_label')

  return (
    mentionsColumn &&
    (message.includes('column') ||
      message.includes('schema cache') ||
      message.includes('does not exist'))
  )
}

function draftCoordinates(
  draft: ArchiveDraft,
): { lat: number; lng: number } | null {
  if (
    typeof draft.lat !== 'number' ||
    typeof draft.lng !== 'number' ||
    !Number.isFinite(draft.lat) ||
    !Number.isFinite(draft.lng)
  ) {
    return null
  }

  return { lat: draft.lat, lng: draft.lng }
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

async function mapArchiveRow(
  row: ArchiveRow,
  users: User[],
  localLocations: Record<string, LocalArchiveLocation>,
): Promise<ArchiveItem> {
  const authorSlug =
    users.find((member) => member.profileId === row.author_id)?.id ??
    row.author_id

  const databaseCoordinates =
    row.lat != null &&
    row.lng != null &&
    Number.isFinite(Number(row.lat)) &&
    Number.isFinite(Number(row.lng))
      ? { lat: Number(row.lat), lng: Number(row.lng) }
      : null

  const local = localLocations[row.id]
  const coordinates = databaseCoordinates ?? local ?? null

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
    lat: coordinates?.lat,
    lng: coordinates?.lng,
    locationLabel: databaseCoordinates
      ? row.location_label ?? undefined
      : local?.locationLabel,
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
  const localLocations = readLocalLocations()

  return Promise.all(
    rows.map((row) => mapArchiveRow(row, users, localLocations)),
  )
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

      const coordinates = draftCoordinates(draft)
      const baseRow = {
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
      }

      let inserted: ArchiveRow | null = null

      if (coordinates) {
        const { data, error } = await supabase
          .from('archive_items')
          .insert({
            ...baseRow,
            lat: coordinates.lat,
            lng: coordinates.lng,
            location_label: draft.locationLabel?.trim() || null,
          })
          .select('*')
          .single()

        if (!error && data) {
          inserted = data as unknown as ArchiveRow
        } else if (!isMissingCoordinatesColumnError(error)) {
          await supabase.storage.from('archive').remove([storagePath])
          throw new Error(
            supabaseErrorMessage(
              error,
              'No pudimos guardar la foto con ubicación en Supabase.',
            ),
          )
        }
      }

      if (!inserted) {
        const { data, error } = await supabase
          .from('archive_items')
          .insert(baseRow)
          .select('*')
          .single()

        if (error || !data) {
          await supabase.storage.from('archive').remove([storagePath])
          throw new Error(
            supabaseErrorMessage(
              error,
              'No pudimos guardar el archivo en Supabase.',
            ),
          )
        }

        inserted = data as unknown as ArchiveRow

        // La migración step9 todavía no está aplicada: guardamos el punto
        // en este navegador para que el mapa siga mostrando la foto.
        if (coordinates) {
          rememberLocalLocation(inserted.id, {
            lat: coordinates.lat,
            lng: coordinates.lng,
            locationLabel: draft.locationLabel?.trim() || undefined,
          })
        }
      }

      const created = await mapArchiveRow(
        inserted,
        users,
        readLocalLocations(),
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

        forgetLocalLocation(item.id)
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
