import { useState } from 'react'
import { Loader2, LocateFixed, MapPin } from 'lucide-react'
import { LocationPicker } from './LocationPicker'
import type { MapIconFile } from '../../data/map'
import { cn } from '../../lib/cn'

interface PhotoLocationPickerProps {
  lat: number | null
  lng: number | null
  locationLabel: string
  /** Ícono del pin según la categoría de la foto. */
  icon?: MapIconFile
  onPick: (lat: number, lng: number) => void
  onLocationLabelChange: (label: string) => void
  className?: string
}

const inputClass =
  'h-10 w-full rounded-lg border border-line bg-[#0a0f19] px-3.5 text-[12px] text-white placeholder:text-muted/50 transition focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20'

function geolocationErrorMessage(error: GeolocationPositionError): string {
  if (error.code === error.PERMISSION_DENIED) {
    return 'Permiso denegado. Habilitá la ubicación en el navegador.'
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return 'No pudimos obtener tu ubicación. Revisá el GPS o la conexión.'
  }
  if (error.code === error.TIMEOUT) {
    return 'La ubicación tardó demasiado. Probá de nuevo.'
  }
  return 'No pudimos obtener tu ubicación.'
}

/**
 * Mini-mapa reutilizable para clavar una foto en Cipolletti.
 * Incluye el botón “Mi ubicación actual” y un campo de referencia.
 */
export function PhotoLocationPicker({
  lat,
  lng,
  locationLabel,
  icon = '2.png',
  onPick,
  onLocationLabelChange,
  className,
}: PhotoLocationPickerProps) {
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [focusNonce, setFocusNonce] = useState(0)

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationError('Tu navegador no soporta geolocalización.')
      return
    }

    setLocating(true)
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        onPick(position.coords.latitude, position.coords.longitude)
        setFocusNonce((current) => current + 1)
        setLocating(false)
      },
      (error) => {
        setLocationError(geolocationErrorMessage(error))
        setLocating(false)
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10_000,
        timeout: 15_000,
      },
    )
  }

  return (
    <div className={cn('space-y-2.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] text-muted">
          <MapPin size={11} strokeWidth={2} className="text-gold" />
          {lat !== null && lng !== null
            ? `${lat.toFixed(5)}, ${lng.toFixed(5)}`
            : 'Clic en el mapa para clavar el pin'}
        </span>

        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-gold/30 bg-gold/[0.07] px-2.5 text-[10px] font-semibold text-gold transition hover:border-gold/50 hover:bg-gold/[0.12] disabled:cursor-wait disabled:opacity-60"
        >
          {locating ? (
            <Loader2 size={11} className="animate-spin" />
          ) : (
            <LocateFixed size={11} strokeWidth={2} />
          )}
          Mi ubicación actual
        </button>
      </div>

      <LocationPicker
        lat={lat}
        lng={lng}
        icon={icon}
        focusNonce={focusNonce}
        onPick={(nextLat, nextLng) => {
          setLocationError(null)
          onPick(nextLat, nextLng)
        }}
        className="h-[210px]"
      />

      <input
        value={locationLabel}
        onChange={(event) => onLocationLabelChange(event.target.value)}
        maxLength={80}
        placeholder="Lugar o referencia (opcional): Costa del río, casa de Tomi…"
        className={inputClass}
      />

      {locationError && (
        <p className="rounded-lg border border-[#4a2a24] bg-[#2a1a17]/60 px-3 py-2 text-[10px] text-[#e2a297]">
          {locationError}
        </p>
      )}
    </div>
  )
}
