// Tarayıcı tarafı: fotoğrafı küçültüp /api/tara ucuna gönderir.

const MAX_IMAGE_SIDE = 1600
const JPEG_QUALITY = 0.86

export const DISH_COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#6250d6', '#008300', '#c42b2b']

/** @param {number} index */
export const dishColor = (index) => DISH_COLORS[index % DISH_COLORS.length]

/**
 * Fotoğrafı en uzun kenarı MAX_IMAGE_SIDE olacak şekilde JPEG data URL'e çevirir.
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function fileToScaledDataUrl(file) {
  if (!file.type.startsWith('image/')) throw new Error('Lütfen bir görsel dosyası seçin.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}

/**
 * @param {string} image data URL
 * @param {string[]} menu
 */
export async function requestScan(image, menu) {
  let response
  try {
    response = await fetch('/api/tara', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ image, menu }),
    })
  } catch {
    throw new Error('Sunucuya ulaşılamadı. Panel `npm run dev` ile mi çalışıyor?')
  }
  const body = await response.json().catch(() => null)
  if (!body?.success) throw new Error(body?.error || `Analiz başarısız oldu (HTTP ${response.status}).`)
  return body.data
}
