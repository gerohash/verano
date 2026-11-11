const TARGET_WIDTH = 800
const TARGET_HEIGHT = 450
const ICON_TARGET_SIZE = 512
const MAX_FILE_SIZE = 8 * 1024 * 1024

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
