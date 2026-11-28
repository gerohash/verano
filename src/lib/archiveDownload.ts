import {
  formatArchiveFullDate,
  formatFileSize,
  type ArchiveItem,
} from '../data/archive'
import { createSignedDownloadUrl } from './supabaseMedia'

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
}

function originalExtension(item: ArchiveItem): string {
  const match = item.fileName.match(/\.[A-Za-z0-9]{1,10}$/)
  if (match) return match[0]
  return MIME_EXTENSIONS[item.mimeType] ?? ''
}

function safeBaseName(value: string): string {
  const cleaned = value
    .normalize('NFC')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/-+/g, '-')
    .trim()
    .slice(0, 120)
    .replace(/[. -]+$/g, '')

  return cleaned || 'recuerdo'
}

/**
 * Conserva el nombre personalizado del recuerdo y la extensión original
 * del archivo que se subió a Storage.
 */
export function archiveDownloadFileName(item: ArchiveItem): string {
  const extension = originalExtension(item)
  const title = item.title.trim()
  const base =
    extension && title.toLowerCase().endsWith(extension.toLowerCase())
      ? title.slice(0, -extension.length)
      : title

  return `${safeBaseName(base)}${extension}`
}

function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = fileName
  anchor.rel = 'noopener'
  anchor.style.display = 'none'

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  // Damos tiempo a que el navegador empiece a leer el blob antes de liberarlo.
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function buildMetadataBlob(item: ArchiveItem, authorName?: string): Blob {
  const lines = [
    'verano. — Archivo del verano',
    '==============================',
    '',
    `Nombre: ${item.title}`,
    `Tipo: ${item.type}`,
    `Categoría: ${item.category}`,
    `Archivo original: ${item.fileName}`,
    `Tamaño: ${formatFileSize(item.fileSize)}`,
    `Autor: ${authorName ?? 'Alguien'}`,
    `Fecha: ${formatArchiveFullDate(item.createdAt)}`,
    '',
    'Este recuerdo fue migrado solo con metadatos. El archivo binario',
    'no estaba disponible en el almacenamiento anterior.',
  ]

  return new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
}

export interface ArchiveDownloadOptions {
  authorName?: string
  signal?: AbortSignal
}

/**
 * Descarga el archivo real como blob para forzar la descarga del navegador
 * en lugar de abrirlo en otra pestaña. Si el recuerdo solo tiene metadatos,
 * genera un TXT de respaldo.
 */
export async function downloadArchiveItem(
  item: ArchiveItem,
  options: ArchiveDownloadOptions = {},
): Promise<'file' | 'metadata'> {
  let url: string | undefined

  if (item.storagePath) {
    url =
      (await createSignedDownloadUrl(item.storagePath, item.fileName)) ??
      item.publicUrl
  } else {
    url = item.publicUrl
  }

  if (url) {
    const response = await fetch(url, { signal: options.signal })

    if (!response.ok) {
      throw new Error(
        `No pudimos descargar “${item.title}” (${response.status}).`,
      )
    }

    const blob = await response.blob()
    if (blob.size === 0 && item.fileSize > 0) {
      throw new Error(`“${item.title}” llegó vacío. Probá de nuevo.`)
    }

    const typedBlob =
      item.mimeType && blob.type !== item.mimeType
        ? blob.slice(0, blob.size, item.mimeType)
        : blob

    saveBlob(typedBlob, archiveDownloadFileName(item))
    return 'file'
  }

  if (item.storagePath) {
    throw new Error('No pudimos generar el enlace de descarga.')
  }

  const downloadName = archiveDownloadFileName(item)
  const extension = originalExtension(item)
  const metadataBase =
    extension && downloadName.toLowerCase().endsWith(extension.toLowerCase())
      ? downloadName.slice(0, -extension.length)
      : downloadName
  const metadataName = `${safeBaseName(metadataBase)}-verano.txt`

  saveBlob(buildMetadataBlob(item, options.authorName), metadataName)
  return 'metadata'
}
