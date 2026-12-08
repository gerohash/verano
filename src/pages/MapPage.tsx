import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
} from 'react-leaflet'
import {
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPinned,
  PanelLeftOpen,
  Plus,
} from 'lucide-react'
import { ArchivePreviewModal } from '../components/archive/ArchivePreviewModal'
import { DeleteArchiveModal } from '../components/archive/DeleteArchiveModal'
import { MapDetailCard } from '../components/map/MapDetailCard'
import { MapPanel } from '../components/map/MapPanel'
import { MapPhotoFormModal } from '../components/map/MapPhotoFormModal'
import { PlaceFormModal } from '../components/map/PlaceFormModal'
import { MissionFormModal } from '../components/missions/MissionFormModal'
import { formatActivityRelativeTime } from '../data/activity'
import {
  archiveLocation,
  type ArchiveDraft,
  type ArchiveItem,
} from '../data/archive'
import {
  CIPOLLETTI_CENTER,
  CIPOLLETTI,
  MAP_ATTRIBUTION,
  MAP_TILE_URL,
  distanceInMeters,
  mapCategoryForMission,
  normalizeMapIcon,
  normalizeMapPlaceCategory,
  type GeolocationStatus,
  type MapPlace,
  type MapPlaceDraft,
  type MapPlayer,
  type MissionMapFilter,
  type PlaceMapFilter,
} from '../data/map'
import {
  isMissionAssignedToUser,
  isMissionForEveryone,
  type MissionDraft,
  type MissionView,
} from '../data/missions'
import { getUser } from '../data/users'
import { useAchievements } from '../context/AchievementsContext'
import { useArchive } from '../context/ArchiveContext'
import { useAuth } from '../context/AuthContext'
import { useMissionProposals } from '../context/MissionProposalsContext'
import { useMissions } from '../context/MissionsContext'
import { useToast } from '../context/ToastContext'
import { downloadArchiveItem } from '../lib/archiveDownload'
import {
  mapMarkerIcon,
  photoMarkerIcon,
  playerMarkerIcon,
} from '../lib/leafletIcons'
import { supabase } from '../lib/supabase'

interface MapPlaceRow {
  id: string
  title: string
  description: string | null
  icon: string
  category: string
  lat: number
  lng: number
  created_by: string | null
  created_at: string
}

interface ProfileLocationRow {
  id: string
  slug: string
  name: string
  avatar_url: string | null
  accent: string | null
  last_lat: number | null
  last_lng: number | null
  last_seen_at: string | null
}

interface FlyTarget {
  lat: number
  lng: number
  nonce: number
  zoom?: number
}

type MapSelection =
  | { kind: 'mission'; id: string }
  | { kind: 'place'; id: string }
  | null

const LOCATION_UPDATE_INTERVAL = 12_000
const LOCATION_HEARTBEAT = 45_000
const LOCATION_MIN_DISTANCE = 15

function mapPlaceRow(row: MapPlaceRow): MapPlace {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    icon: normalizeMapIcon(row.icon),
    category: normalizeMapPlaceCategory(row.category, row.icon),
    lat: Number(row.lat),
    lng: Number(row.lng),
    createdBy: row.created_by,
    createdAt: row.created_at,
  }
}

function mapPlayerRow(row: ProfileLocationRow): MapPlayer {
  return {
    profileId: row.id,
    slug: row.slug,
    name: row.name,
    avatarUrl: row.avatar_url ?? undefined,
    accent: row.accent ?? undefined,
    lat: row.last_lat,
    lng: row.last_lng,
    lastSeenAt: row.last_seen_at,
  }
}

function FlyTo({ target }: { target: FlyTarget | null }) {
  const map = useMap()

  useEffect(() => {
    if (!target) return
    map.flyTo([target.lat, target.lng], target.zoom ?? 16, {
      duration: 1.15,
      easeLinearity: 0.22,
    })
  }, [map, target])

  return null
}

function AutoResize() {
  const map = useMap()

  useEffect(() => {
    const onResize = () => map.invalidateSize()
    const timer = window.setTimeout(onResize, 120)
    window.addEventListener('resize', onResize)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [map])

  return null
}

function geolocationErrorMessage(error: GeolocationPositionError): string {
  if (error.code === error.PERMISSION_DENIED) {
    return 'Permiso denegado. Habilitá la ubicación en el navegador para entrar al radar.'
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return 'No pudimos obtener tu ubicación. Revisá el GPS o la conexión.'
  }
  if (error.code === error.TIMEOUT) {
    return 'La ubicación tardó demasiado. Probá de nuevo.'
  }
  return 'No pudimos compartir tu ubicación.'
}

export default function MapPage() {
  const { user, users, isAdmin } = useAuth()
  const { archive, addArchiveItem, deleteArchiveItem } = useArchive()
  const {
    missions,
    createMission,
    updateMission,
    startMission,
    completeMission,
  } = useMissions()
  const { proposeMission } = useMissionProposals()
  const { evaluateAchievements } = useAchievements()
  const { showMissionToast } = useToast()

  const currentProfileId = user?.profileId ?? null
  const [places, setPlaces] = useState<MapPlace[]>([])
  const [players, setPlayers] = useState<MapPlayer[]>([])
  const [selected, setSelected] = useState<MapSelection>(null)
  const [flyTarget, setFlyTarget] = useState<FlyTarget | null>(null)
  const [missionFilter, setMissionFilter] = useState<MissionMapFilter>('Todas')
  const [placeFilter, setPlaceFilter] = useState<PlaceMapFilter>('Todos')
  const [panelOpen, setPanelOpen] = useState(false)
  const [placeFormOpen, setPlaceFormOpen] = useState(false)
  const [missionFormOpen, setMissionFormOpen] = useState(false)
  const [photoFormOpen, setPhotoFormOpen] = useState(false)
  const [photosVisible, setPhotosVisible] = useState(true)
  const [focusedPhotoId, setFocusedPhotoId] = useState<string | null>(null)
  const [previewPhotoId, setPreviewPhotoId] = useState<string | null>(null)
  const [deletingPhoto, setDeletingPhoto] = useState<ArchiveItem | null>(null)
  const [deletingPhotoBusy, setDeletingPhotoBusy] = useState(false)
  const [editingMission, setEditingMission] = useState<MissionView | null>(null)
  const [mapActionId, setMapActionId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [geoState, setGeoState] = useState<GeolocationStatus>('idle')
  const [geoMessage, setGeoMessage] = useState(
    'Compartí tu ubicación para aparecer en el radar.',
  )
  const [now, setNow] = useState(() => Date.now())

  const watchIdRef = useRef<number | null>(null)
  const lastPushRef = useRef(0)
  const lastPushedPositionRef = useRef<{ lat: number; lng: number } | null>(null)
  const mountedRef = useRef(true)
  const toastTimerRef = useRef<number | null>(null)

  const showMapToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800)
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const loadPlaces = useCallback(async () => {
    if (!supabase || !currentProfileId) {
      setPlaces([])
      return
    }

    const { data, error } = await supabase
      .from('map_places')
      .select('*')
      .order('created_at', { ascending: true })

    if (error) throw new Error(error.message)
    if (!mountedRef.current) return
    setPlaces(((data ?? []) as MapPlaceRow[]).map(mapPlaceRow))
  }, [currentProfileId])

  const loadPlayers = useCallback(async () => {
    if (!supabase || !currentProfileId) {
      setPlayers([])
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, slug, name, avatar_url, accent, last_lat, last_lng, last_seen_at')
      .order('name', { ascending: true })

    if (error) throw new Error(error.message)
    if (!mountedRef.current) return
    setPlayers(((data ?? []) as ProfileLocationRow[]).map(mapPlayerRow))
  }, [currentProfileId])

  useEffect(() => {
    if (!currentProfileId) return
    let cancelled = false

    Promise.all([loadPlaces(), loadPlayers()]).catch((error: unknown) => {
      if (cancelled) return
      showMapToast(
        error instanceof Error
          ? error.message
          : 'No pudimos cargar los puntos del mapa.',
      )
    })

    return () => {
      cancelled = true
    }
  }, [currentProfileId, loadPlaces, loadPlayers, showMapToast])

  useEffect(() => {
    if (!supabase || !currentProfileId) return
    const client = supabase

    const placesChannel = client
      .channel('verano-map-places')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'map_places' },
        () => {
          void loadPlaces().catch(() => undefined)
        },
      )
      .subscribe()

    const playersChannel = client
      .channel('verano-map-players')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        () => {
          void loadPlayers().catch(() => undefined)
        },
      )
      .subscribe()

    return () => {
      void client.removeChannel(placesChannel)
      void client.removeChannel(playersChannel)
    }
  }, [currentProfileId, loadPlayers, loadPlaces])

  const mapMissions = useMemo(
    () =>
      missions.filter(
        (mission) =>
          mission.locationLat !== null &&
          mission.locationLng !== null &&
          isMissionAssignedToUser(mission, user?.id, users) &&
          (mission.status === 'available' || mission.status === 'progress'),
      ),
    [missions, user?.id, users],
  )

  const filteredMissions = useMemo(
    () =>
      mapMissions.filter((mission) => {
        if (missionFilter === 'Todas') return true
        if (missionFilter === 'Grupales') return mission.isGroup
        if (missionFilter === 'Personales') {
          return !isMissionForEveryone(mission, users)
        }
        return mapCategoryForMission(mission) === missionFilter
      }),
    [mapMissions, missionFilter, users],
  )

  const filteredPlaces = useMemo(
    () =>
      places.filter(
        (place) => placeFilter === 'Todos' || place.category === placeFilter,
      ),
    [placeFilter, places],
  )

  const photos = useMemo(
    () =>
      archive.filter(
        (item) => item.type === 'Foto' && archiveLocation(item) !== null,
      ),
    [archive],
  )

  const previewPhoto = previewPhotoId
    ? photos.find((photo) => photo.id === previewPhotoId) ?? null
    : null

  useEffect(() => {
    if (focusedPhotoId && !photos.some((photo) => photo.id === focusedPhotoId)) {
      setFocusedPhotoId(null)
    }
    if (previewPhotoId && !photos.some((photo) => photo.id === previewPhotoId)) {
      setPreviewPhotoId(null)
    }
  }, [focusedPhotoId, photos, previewPhotoId])

  const selectedMission =
    selected?.kind === 'mission'
      ? filteredMissions.find((mission) => mission.id === selected.id) ?? null
      : null

  const selectedPlace =
    selected?.kind === 'place'
      ? filteredPlaces.find((place) => place.id === selected.id) ?? null
      : null

  useEffect(() => {
    if (!selected) return
    const exists =
      selected.kind === 'mission'
        ? filteredMissions.some((mission) => mission.id === selected.id)
        : filteredPlaces.some((place) => place.id === selected.id)
    if (!exists) setSelected(null)
  }, [filteredMissions, filteredPlaces, selected])

  const focusMission = useCallback((mission: MissionView) => {
    if (mission.locationLat === null || mission.locationLng === null) return
    setSelected({ kind: 'mission', id: mission.id })
    setFocusedPhotoId(null)
    setFlyTarget({
      lat: mission.locationLat,
      lng: mission.locationLng,
      nonce: Date.now(),
      zoom: 16,
    })
    setPanelOpen(false)
  }, [])

  const focusPlace = useCallback((place: MapPlace) => {
    setSelected({ kind: 'place', id: place.id })
    setFocusedPhotoId(null)
    setFlyTarget({
      lat: place.lat,
      lng: place.lng,
      nonce: Date.now(),
      zoom: 16,
    })
    setPanelOpen(false)
  }, [])

  const focusPlayer = useCallback((player: MapPlayer) => {
    if (player.lat === null || player.lng === null) return
    setSelected(null)
    setFocusedPhotoId(null)
    setFlyTarget({
      lat: player.lat,
      lng: player.lng,
      nonce: Date.now(),
      zoom: 17,
    })
    setPanelOpen(false)
  }, [])

  const focusPhoto = useCallback((photo: ArchiveItem) => {
    const point = archiveLocation(photo)
    if (!point) return

    setSelected(null)
    setFocusedPhotoId(photo.id)
    setPhotosVisible(true)
    setFlyTarget({
      lat: point.lat,
      lng: point.lng,
      nonce: Date.now(),
      zoom: 17,
    })
    setPanelOpen(false)
  }, [])

  const openPhoto = useCallback(
    (photo: ArchiveItem) => {
      focusPhoto(photo)
      setPreviewPhotoId(photo.id)
    },
    [focusPhoto],
  )

  function canDeletePhoto(item: ArchiveItem): boolean {
    if (!user) return false
    return isAdmin || item.authorId === user.id || item.authorId === user.profileId
  }

  async function handlePhotoSubmit(draft: ArchiveDraft) {
    if (!user) throw new Error('No hay una sesión activa.')

    const created = await addArchiveItem(draft, user.id)
    setPhotoFormOpen(false)
    setPhotosVisible(true)
    showMapToast('Foto añadida al mapa y al Archivo.')

    const point = archiveLocation(created)
    if (point) {
      setFocusedPhotoId(created.id)
      setFlyTarget({
        lat: point.lat,
        lng: point.lng,
        nonce: Date.now(),
        zoom: 17,
      })
    }
  }

  async function handlePhotoDownload(item: ArchiveItem) {
    try {
      const result = await downloadArchiveItem(item, {
        authorName: getUser(item.authorId)?.name,
      })
      showMapToast(
        result === 'file'
          ? 'Descarga iniciada.'
          : 'Descarga de metadatos iniciada.',
      )
    } catch (error) {
      showMapToast(
        error instanceof Error
          ? error.message
          : 'No pudimos descargar la foto.',
      )
    }
  }

  function requestDeletePhoto(item: ArchiveItem) {
    if (!canDeletePhoto(item)) {
      showMapToast(
        'Solo el autor o el administrador puede eliminar este recuerdo.',
      )
      return
    }

    setPreviewPhotoId(null)
    setDeletingPhoto(item)
  }

  async function handleConfirmDeletePhoto() {
    if (!deletingPhoto || deletingPhotoBusy) return

    setDeletingPhotoBusy(true)
    try {
      await deleteArchiveItem(deletingPhoto)
      setDeletingPhoto(null)
      setFocusedPhotoId(null)
      showMapToast('Foto eliminada del mapa y del Archivo.')
    } catch (error) {
      showMapToast(
        error instanceof Error
          ? error.message
          : 'No pudimos eliminar la foto.',
      )
    } finally {
      setDeletingPhotoBusy(false)
    }
  }

  function openCreateMission() {
    setEditingMission(null)
    setMissionFormOpen(true)
  }

  function openEditMission(mission: MissionView) {
    setEditingMission(mission)
    setMissionFormOpen(true)
  }

  async function handlePlaceSubmit(draft: MapPlaceDraft) {
    if (!supabase || !currentProfileId) {
      showMapToast('No pudimos identificar tu perfil.')
      return
    }

    const { data, error } = await supabase
      .from('map_places')
      .insert({
        title: draft.title,
        description: draft.description,
        icon: draft.icon,
        category: draft.category,
        lat: draft.lat,
        lng: draft.lng,
        created_by: currentProfileId,
      })
      .select('*')
      .single()

    if (error || !data) {
      showMapToast(error?.message || 'No pudimos guardar el lugar.')
      return
    }

    const created = mapPlaceRow(data as MapPlaceRow)
    setPlaces((current) => [...current, created])
    setPlaceFormOpen(false)
    showMapToast('Lugar añadido al mapa.')
    setSelected({ kind: 'place', id: created.id })
    setFlyTarget({
      lat: created.lat,
      lng: created.lng,
      nonce: Date.now(),
      zoom: 16,
    })
  }

  async function handleMissionSubmit(draft: MissionDraft) {
    try {
      if (editingMission) {
        await updateMission(editingMission.id, draft)
        showMapToast('Misión actualizada.')
      } else {
        await createMission(draft)
        showMapToast('Misión creada.')
      }

      if (draft.locationLat !== null && draft.locationLng !== null) {
        setFlyTarget({
          lat: draft.locationLat,
          lng: draft.locationLng,
          nonce: Date.now(),
          zoom: 16,
        })
      }

      setMissionFormOpen(false)
      setEditingMission(null)
    } catch (error) {
      showMapToast(
        error instanceof Error ? error.message : 'No pudimos guardar la misión.',
      )
    }
  }

  async function handleMissionPropose(draft: MissionDraft) {
    try {
      await proposeMission(draft)
      setMissionFormOpen(false)
      setEditingMission(null)
      showMapToast('Propuesta enviada a “Misiones por votar”.')
    } catch (error) {
      showMapToast(
        error instanceof Error
          ? error.message
          : 'No pudimos enviar la propuesta.',
      )
    }
  }

  async function handleStart(mission: MissionView) {
    if (mapActionId) return
    setMapActionId(`start:${mission.id}`)
    try {
      const started = await startMission(mission.id)
      showMapToast(
        started
          ? 'Misión iniciada. ¡A por ello!'
          : 'No pudimos iniciar la misión. Probá de nuevo.',
      )
    } catch (error) {
      showMapToast(
        error instanceof Error ? error.message : 'No pudimos iniciar la misión.',
      )
    } finally {
      setMapActionId(null)
    }
  }

  async function handleFinish(mission: MissionView) {
    if (mapActionId || !user) return
    setMapActionId(`finish:${mission.id}`)

    try {
      const completed = await completeMission(mission.id)
      if (!completed) {
        showMapToast('No pudimos completar la misión. Probá de nuevo.')
        return
      }

      setSelected(null)

      if (completed.status === 'pending') {
        showMapToast(
          'Misión enviada a validación. La XP se acredita cuando otro integrante la apruebe.',
        )
        return
      }

      const completedBefore = missions.filter((item) => item.status === 'done')
      const completedMissions = completedBefore.length + 1
      const groupMissions =
        completedBefore.filter((item) => item.isGroup).length +
        (completed.isGroup ? 1 : 0)
      const nextPoints = user.points + completed.points
      const nextXp = user.totalXp + completed.xp

      showMapToast(`Misión completada: ${completed.title}`)
      showMissionToast({
        title: completed.title,
        points: completed.points,
        xp: completed.xp,
        recipientName: user.name,
      })

      try {
        await evaluateAchievements(user.id, {
          completedMissions,
          groupMissions,
          points: nextPoints,
          totalXp: nextXp,
        })
      } catch {
        showMapToast('Misión completada. No pudimos revisar los logros.')
      }
    } catch (error) {
      showMapToast(
        error instanceof Error
          ? error.message
          : 'No pudimos completar la misión.',
      )
    } finally {
      setMapActionId(null)
    }
  }

  const persistOwnLocation = useCallback(
    async (lat: number, lng: number) => {
      if (!supabase || !currentProfileId) return

      const timestamp = Date.now()
      const previous = lastPushedPositionRef.current
      const moved = previous ? distanceInMeters(previous, { lat, lng }) : Infinity
      const elapsed = timestamp - lastPushRef.current

      if (
        elapsed < LOCATION_UPDATE_INTERVAL ||
        (moved < LOCATION_MIN_DISTANCE && elapsed < LOCATION_HEARTBEAT)
      ) {
        return
      }

      lastPushRef.current = timestamp
      lastPushedPositionRef.current = { lat, lng }
      const seenAt = new Date(timestamp).toISOString()

      if (mountedRef.current) {
        setPlayers((current) =>
          current.map((player) =>
            player.profileId === currentProfileId
              ? { ...player, lat, lng, lastSeenAt: seenAt }
              : player,
          ),
        )
      }

      const { error } = await supabase
        .from('profiles')
        .update({ last_lat: lat, last_lng: lng, last_seen_at: seenAt })
        .eq('id', currentProfileId)

      if (error) {
        lastPushRef.current = 0
        if (mountedRef.current) {
          setGeoState('error')
          setGeoMessage('No pudimos guardar tu ubicación en el radar.')
        }
      }
    },
    [currentProfileId],
  )

  const handlePosition = useCallback(
    (position: GeolocationPosition) => {
      if (!mountedRef.current) return
      setGeoState('watching')
      setGeoMessage(
        `Ubicación compartida · precisión ±${Math.round(position.coords.accuracy)} m`,
      )
      void persistOwnLocation(position.coords.latitude, position.coords.longitude)
    },
    [persistOwnLocation],
  )

  const handleGeoError = useCallback((error: GeolocationPositionError) => {
    if (!mountedRef.current) return
    setGeoState('error')
    setGeoMessage(geolocationErrorMessage(error))
  }, [])

  const startLocationWatch = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoState('error')
      setGeoMessage('Tu navegador no soporta geolocalización.')
      return
    }

    const options: PositionOptions = {
      enableHighAccuracy: true,
      maximumAge: 10_000,
      timeout: 15_000,
    }

    if (watchIdRef.current !== null) {
      setGeoState('locating')
      setGeoMessage('Actualizando tu ubicación…')
      navigator.geolocation.getCurrentPosition(
        handlePosition,
        handleGeoError,
        options,
      )
      return
    }

    setGeoState('locating')
    setGeoMessage('Buscando señal GPS…')
    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePosition,
      handleGeoError,
      options,
    )
  }, [handleGeoError, handlePosition])

  useEffect(() => {
    if (!currentProfileId) return
    startLocationWatch()

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
    }
  }, [currentProfileId, startLocationWatch])

  const selectedKind = selected?.kind ?? null
  const selectedId = selected?.id ?? null
  const busy = mapActionId !== null

  return (
    <div className="animate-soft-in">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-1.5 text-gold/80">
            <MapPinned size={11} strokeWidth={2} />
            Cipolletti · Río Negro
          </p>
          <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.035em] text-white sm:text-[30px]">
            Mapa
          </h1>
          <p className="mt-1 max-w-[560px] text-[12px] leading-relaxed text-muted">
            Misiones, casas y spots de la temporada. Elegí un punto, mirá quién
            está cerca y salí a jugar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPhotoFormOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#ff2a85]/30 bg-[#ff2a85]/[0.06] px-3.5 text-[11.5px] font-medium text-[#ffd1e6] transition hover:border-[#ff2a85]/55 hover:bg-[#ff2a85]/[0.12]"
          >
            <Camera size={14} strokeWidth={1.9} className="text-[#ff8abc]" />
            Añadir foto
          </button>
          <button
            type="button"
            onClick={() => setPlaceFormOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line bg-[#0b101b] px-3.5 text-[11.5px] font-medium text-white transition hover:border-[#2a3648] hover:bg-[#111827]"
          >
            <MapPinned size={14} strokeWidth={1.9} className="text-gold" />
            Añadir lugar
          </button>
          <button
            type="button"
            onClick={openCreateMission}
            className="btn-gold h-10 px-3.5 text-[11.5px]"
          >
            <Plus size={14} strokeWidth={2.1} />
            Proponer misión
          </button>
        </div>
      </header>

      <div className="map-shell relative mt-4 h-[calc(100dvh-15rem)] min-h-[560px] overflow-hidden rounded-2xl border border-line/80 bg-[#05070d] shadow-[0_28px_90px_-36px_rgba(0,0,0,0.95)]">
        <MapContainer
          center={CIPOLLETTI_CENTER}
          zoom={CIPOLLETTI.zoom}
          zoomControl={false}
          className="h-full w-full"
        >
          <TileLayer
            url={MAP_TILE_URL}
            attribution={MAP_ATTRIBUTION}
            className="map-tiles"
          />
          <ZoomControl position="bottomright" />
          <AutoResize />
          <FlyTo target={flyTarget} />

          {filteredMissions.map((mission) => {
            const lat = mission.locationLat
            const lng = mission.locationLng
            if (lat === null || lng === null) return null

            return (
              <Marker
                key={`mission-${mission.id}`}
                position={[lat, lng]}
                icon={mapMarkerIcon(mission.mapIcon)}
                title={mission.title}
                riseOnHover
                zIndexOffset={
                  selectedKind === 'mission' && selectedId === mission.id
                    ? 1000
                    : 200
                }
                eventHandlers={{
                  click: () => focusMission(mission),
                }}
              />
            )
          })}

          {filteredPlaces.map((place) => (
            <Marker
              key={`place-${place.id}`}
              position={[place.lat, place.lng]}
              icon={mapMarkerIcon(place.icon)}
              title={place.title}
              riseOnHover
              zIndexOffset={
                selectedKind === 'place' && selectedId === place.id ? 1000 : 100
              }
              eventHandlers={{
                click: () => focusPlace(place),
              }}
            />
          ))}

          {photosVisible &&
            photos.map((photo) => {
              const point = archiveLocation(photo)
              if (!point) return null

              return (
                <Marker
                  key={`photo-${photo.id}`}
                  position={[point.lat, point.lng]}
                  icon={photoMarkerIcon(photo)}
                  title={photo.title}
                  riseOnHover
                  zIndexOffset={focusedPhotoId === photo.id ? 1250 : 900}
                  eventHandlers={{
                    click: () => openPhoto(photo),
                  }}
                />
              )
            })}

          {players.map((player) => {
            if (player.lat === null || player.lng === null) return null
            const isCurrent = player.profileId === currentProfileId
            const relative = player.lastSeenAt
              ? formatActivityRelativeTime(player.lastSeenAt, now)
              : 'ahora'

            return (
              <Marker
                key={`player-${player.profileId}`}
                position={[player.lat, player.lng]}
                icon={playerMarkerIcon(player, isCurrent)}
                zIndexOffset={isCurrent ? 2000 : 1500}
                title={isCurrent ? 'Vos' : player.name}
              >
                <Tooltip
                  permanent
                  direction="right"
                  offset={[26, 0]}
                  opacity={1}
                  className="map-player-tooltip"
                >
                  <span className="map-player-tooltip__name">
                    {isCurrent ? 'Vos' : player.name}
                  </span>
                  <span className="map-player-tooltip__time">{relative}</span>
                </Tooltip>
              </Marker>
            )
          })}
        </MapContainer>

        <div aria-hidden="true" className="map-vignette pointer-events-none absolute inset-0 z-[350]" />

        {panelOpen && (
          <button
            type="button"
            aria-label="Cerrar panel"
            onClick={() => setPanelOpen(false)}
            className="absolute inset-0 z-[1050] bg-black/40 backdrop-blur-[1px] xl:hidden"
          />
        )}

        {!panelOpen && (
          <button
            type="button"
            onClick={() => {
              setSelected(null)
              setPanelOpen(true)
            }}
            className="absolute left-4 top-4 z-[1250] inline-flex h-10 items-center gap-2 rounded-lg border border-line/80 bg-[#070a12]/90 px-3 text-[11px] font-semibold text-white shadow-xl backdrop-blur-md transition hover:border-gold/40 xl:hidden"
          >
            <PanelLeftOpen size={14} strokeWidth={1.9} className="text-gold" />
            Puntos
          </button>
        )}

        <MapPanel
          open={panelOpen}
          onClose={() => setPanelOpen(false)}
          missions={filteredMissions}
          places={filteredPlaces}
          photos={photos}
          photosVisible={photosVisible}
          totalMissions={mapMissions.length}
          totalPlaces={places.length}
          players={players}
          currentProfileId={currentProfileId}
          selectedKind={selectedKind}
          selectedId={selectedId}
          selectedPhotoId={focusedPhotoId}
          missionFilter={missionFilter}
          placeFilter={placeFilter}
          onMissionFilter={setMissionFilter}
          onPlaceFilter={setPlaceFilter}
          onTogglePhotos={() => setPhotosVisible((current) => !current)}
          onFocusMission={focusMission}
          onFocusPlace={focusPlace}
          onFocusPhoto={focusPhoto}
          onFocusPlayer={focusPlayer}
          onShareLocation={startLocationWatch}
          geoState={geoState}
          geoMessage={geoMessage}
          now={now}
        />

        <MapDetailCard
          mission={selectedMission}
          place={selectedPlace}
          onClose={() => setSelected(null)}
          onStart={(mission) => void handleStart(mission)}
          onFinish={(mission) => void handleFinish(mission)}
          onEdit={openEditMission}
          busy={busy}
          isAdmin={isAdmin}
        />

        <div className="pointer-events-none absolute bottom-4 left-4 z-[500] hidden items-center gap-2 rounded-full border border-line/70 bg-[#070a12]/80 px-3 py-1.5 text-[9.5px] text-muted backdrop-blur-md sm:flex">
          <LocateFixed size={11} strokeWidth={1.9} className="text-mint" />
          Radar en vivo · rosa vos, azul el grupo
        </div>
      </div>

      <PlaceFormModal
        open={placeFormOpen}
        onClose={() => setPlaceFormOpen(false)}
        onSubmit={(draft) => void handlePlaceSubmit(draft)}
      />

      <MissionFormModal
        open={missionFormOpen}
        mission={editingMission}
        onClose={() => {
          setMissionFormOpen(false)
          setEditingMission(null)
        }}
        onSubmit={(draft) => void handleMissionSubmit(draft)}
        onPropose={(draft) => void handleMissionPropose(draft)}
        canCreateDirect={isAdmin}
        canPropose={!editingMission}
      />

      <MapPhotoFormModal
        open={photoFormOpen}
        onClose={() => setPhotoFormOpen(false)}
        onSubmit={handlePhotoSubmit}
      />

      <ArchivePreviewModal
        item={previewPhoto}
        author={previewPhoto ? getUser(previewPhoto.authorId) : undefined}
        onClose={() => setPreviewPhotoId(null)}
        onDownload={(item) => void handlePhotoDownload(item)}
        onDelete={
          previewPhoto && canDeletePhoto(previewPhoto)
            ? requestDeletePhoto
            : undefined
        }
      />

      <DeleteArchiveModal
        item={deletingPhoto}
        busy={deletingPhotoBusy}
        onClose={() => {
          if (!deletingPhotoBusy) setDeletingPhoto(null)
        }}
        onConfirm={() => void handleConfirmDeletePhoto()}
      />

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[1500] flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-line bg-[#111622] px-4 py-3 text-[12px] text-white shadow-2xl animate-soft-in sm:left-auto sm:right-6 sm:translate-x-0"
        >
          <CheckCircle2 size={15} strokeWidth={1.8} className="shrink-0 text-mint" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
