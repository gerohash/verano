const TARGET_WIDTH = 800
const TARGET_HEIGHT = 450
const ICON_TARGET_SIZE = 512
const MAX_FILE_SIZE = 8 * 1024 * 1024
const ARCHIVE_MAX_DIMENSION = 1920
const ARCHIVE_IMAGE_QUALITY = 0.8

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('No pudimos leer la imagen.'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('El archivo no parece ser una imagen válida.'))
    image.src = src
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality)
  })
}

/**
 * Comprime una imagen para el Archivo sin recortarla: conserva la relación de
 * aspecto, limita el lado mayor a 1920 px y exporta en WebP (o JPEG) al 80%.
 * Si el resultado pesa más que el original, devuelve el archivo original.
 */
export async function compressImageForArchive(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file
  // Los GIF animados se mantienen intactos para no perder la animación.
  if (file.type === 'image/gif') return file

  const objectUrl = URL.createObjectURL(file)

  try {
    const image = await loadImage(objectUrl)
    const sourceWidth = image.naturalWidth || image.width
    const sourceHeight = image.naturalHeight || image.height
    if (!sourceWidth || !sourceHeight) return file

    const scale = Math.min(
      1,
      ARCHIVE_MAX_DIMENSION / Math.max(sourceWidth, sourceHeight),
    )
    const width = Math.max(1, Math.round(sourceWidth * scale))
    const height = Math.max(1, Math.round(sourceHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')
    if (!context) return file

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, width, height)

    const blob =
      (await canvasToBlob(canvas, 'image/webp', ARCHIVE_IMAGE_QUALITY)) ??
      (await canvasToBlob(canvas, 'image/jpeg', ARCHIVE_IMAGE_QUALITY))

    if (!blob || blob.size >= file.size) return file

    const extension =
      blob.type === 'image/webp'
        ? '.webp'
        : blob.type === 'image/png'
          ? '.png'
          : '.jpg'
    const name = `${file.name.replace(/\.[^.]+$/, '')}${extension}`
    return new File([blob], name, {
      type: blob.type,
      lastModified: file.lastModified,
    })
  } catch {
    return file
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Recorta la portada al centro y la exporta a 800x450 (JPEG),
 * el tamaño recomendado del panel de administrador.
 */
export async function prepareCover(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Elegí un archivo de imagen (JPG, PNG o WebP).')
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('La imagen no puede superar los 8 MB.')
  }

  const source = await readAsDataUrl(file)
  const image = await loadImage(source)
  const canvas = document.createElement('canvas')
  canvas.width = TARGET_WIDTH
  canvas.height = TARGET_HEIGHT

  const context = canvas.getContext('2d')
  if (!context) return source

  const scale = Math.max(TARGET_WIDTH / image.width, TARGET_HEIGHT / image.height)
  const width = image.width * scale
  const height = image.height * scale

  context.drawImage(
    image,
    (TARGET_WIDTH - width) / 2,
    (TARGET_HEIGHT - height) / 2,
    width,
    height,
  )

  return canvas.toDataURL('image/jpeg', 0.82)
}

/**
 * Recorta el icono de un logro al centro y lo exporta a 512x512 (JPEG).
 * Fondo oscuro para que las imágenes con transparencia sigan viéndose bien.
 */
export async function prepareAchievementIcon(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Elegí un archivo de imagen (JPG, PNG o WebP).')
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('La imagen no puede superar los 8 MB.')
  }

  const source = await readAsDataUrl(file)
  const image = await loadImage(source)
  const canvas = document.createElement('canvas')
  canvas.width = ICON_TARGET_SIZE
  canvas.height = ICON_TARGET_SIZE

  const context = canvas.getContext('2d')
  if (!context) return source

  context.fillStyle = '#0d1320'
  context.fillRect(0, 0, ICON_TARGET_SIZE, ICON_TARGET_SIZE)

  const scale = Math.max(
    ICON_TARGET_SIZE / image.width,
    ICON_TARGET_SIZE / image.height,
  )
  const width = image.width * scale
  const height = image.height * scale

  context.drawImage(
    image,
    (ICON_TARGET_SIZE - width) / 2,
    (ICON_TARGET_SIZE - height) / 2,
    width,
    height,
  )

  return canvas.toDataURL('image/jpeg', 0.86)
}
