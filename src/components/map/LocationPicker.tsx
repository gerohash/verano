import { useEffect } from 'react'
import { MapPin } from 'lucide-react'
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import {
  CIPOLLETTI,
  CIPOLLETTI_CENTER,
  MAP_ATTRIBUTION,
  MAP_TILE_URL,
  type MapIconFile,
} from '../../data/map'
import { mapMarkerIcon } from '../../lib/leafletIcons'
import { cn } from '../../lib/cn'

interface LocationPickerProps {
  lat: number | null
  lng: number | null
  icon: MapIconFile
  onPick: (lat: number, lng: number) => void
  className?: string
  /** Se incrementa para centrar el mini-mapa en un punto externo (GPS). */
  focusNonce?: number
}

function ClickHandler({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void
}) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng)
    },
  })
  return null
}

function MapResizer() {
  const map = useMap()

  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 100)
    return () => window.clearTimeout(timer)
  }, [map])

  return null
}

function FocusPoint({
  lat,
  lng,
  nonce,
}: {
  lat: number | null
  lng: number | null
  nonce?: number
}) {
  const map = useMap()

  useEffect(() => {
    if (!nonce || lat === null || lng === null) return
    map.flyTo([lat, lng], Math.max(map.getZoom(), 16), {
      duration: 0.8,
      easeLinearity: 0.22,
    })
  }, [lat, lng, map, nonce])

  return null
}

export function LocationPicker({
  lat,
  lng,
  icon,
  onPick,
  className,
  focusNonce,
}: LocationPickerProps) {
  const point =
    lat !== null && lng !== null ? { lat, lng } : null
  const center: [number, number] = point
    ? [point.lat, point.lng]
    : CIPOLLETTI_CENTER

  return (
    <div
      className={cn(
        'relative min-h-[210px] overflow-hidden rounded-xl border border-line bg-[#070a12]',
        className,
      )}
    >
      <MapContainer
        center={center}
        zoom={point ? 15 : CIPOLLETTI.zoom}
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
        className="h-full w-full"
      >
        <TileLayer
          url={MAP_TILE_URL}
          attribution={MAP_ATTRIBUTION}
          className="map-tiles"
        />
        <ClickHandler onPick={onPick} />
        <MapResizer />
        <FocusPoint lat={lat} lng={lng} nonce={focusNonce} />
        {point && (
          <Marker
            position={[point.lat, point.lng]}
            icon={mapMarkerIcon(icon)}
            draggable
            eventHandlers={{
              dragend(event) {
                const position = event.target.getLatLng()
                onPick(position.lat, position.lng)
              },
            }}
          />
        )}
      </MapContainer>

      <div className="pointer-events-none absolute left-3 top-3 z-[500] inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-[#070a12]/90 px-2.5 py-1.5 text-[9.5px] font-medium text-fog shadow-lg backdrop-blur-md">
        <MapPin size={11} strokeWidth={2} className="text-gold" />
        {point ? 'Arrastrá el pin para ajustar' : 'Clic en el mapa para fijar el punto'}
      </div>

      {point && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-lg border border-line/70 bg-[#070a12]/90 px-2.5 py-1.5 font-mono text-[9.5px] text-muted backdrop-blur-md">
          {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
        </div>
      )}
    </div>
  )
}
