// Tepsi fotoğrafını CLIProxyAPI üzerinden Claude'a gönderir ve kullanıcının
// yazdığı menüdeki her yemek için "bitmiş mi / tabakta ne kadar kalmış" sonucunu döner.

const DEFAULT_MODEL = 'claude-opus-5-5'
const MAX_TOKENS = 4096
const REQUEST_TIMEOUT_MS = 120_000
const MAX_MENU_ITEMS = 12
const MAX_DISH_NAME_LENGTH = 60
const ALLOWED_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export class AnalyzeError extends Error {
  constructor(message, status = 500) {
    super(message)
    this.status = status
  }
}

export function validateRequest(body) {
  if (!body || typeof body !== 'object') throw new AnalyzeError('Geçersiz istek gövdesi.', 400)
  const { image, menu } = body
  const match = typeof image === 'string' && image.match(/^data:([a-z/]+);base64,([A-Za-z0-9+/=]+)$/)
  if (!match || !ALLOWED_MEDIA_TYPES.includes(match[1])) {
    throw new AnalyzeError('Fotoğraf JPEG, PNG, WEBP ya da GIF olmalı.', 400)
  }
  if (!Array.isArray(menu)) throw new AnalyzeError('Menü bir liste olmalı.', 400)
  const cleanMenu = [...new Set(
    menu
      .filter((m) => typeof m === 'string')
      .map((m) => m.trim().slice(0, MAX_DISH_NAME_LENGTH))
      .filter(Boolean),
  )]
  if (cleanMenu.length === 0) throw new AnalyzeError('Menüye en az bir yemek yazın.', 400)
  if (cleanMenu.length > MAX_MENU_ITEMS) throw new AnalyzeError(`Menüde en fazla ${MAX_MENU_ITEMS} yemek olabilir.`, 400)
  return { mediaType: match[1], data: match[2], menu: cleanMenu }
}

function buildPrompt(menu) {
  const list = menu.map((m, i) => `${i + 1}. ${m}`).join('\n')
  return `Bu fotoğraf bir üniversite yemekhanesinin tepsi iade bandından çekildi. Fotoğrafta bir veya birden fazla tepsi ve tabak/kâse olabilir.

Bugünün menüsü (yalnızca bu yemekleri ara):
${list}

Görevin:
1. Fotoğraftaki her tabak/kâse için içinde menüdeki hangi yemeğin (veya kalıntısının) olduğunu belirle. Menüde olmayan şeyleri (ekmek, çatal vb.) yok say.
2. Her tespit için tabağın ne kadarının hâlâ dolu olduğunu tahmin et: "fullPct" = tabakta kalan yemek / tam porsiyon × 100 (0–100). Yalnızca sos izi veya kırıntı kaldıysa 0–5 ver.
3. Her tespit için tabağı çevreleyen kutuyu ver: "box" = [x1, y1, x2, y2], görüntü genişliği ve yüksekliğine göre 0–1000 arasında normalize tamsayılar (sol üst köşe 0,0).
4. Menüdeki bir yemeği fotoğrafta hiç bulamazsan o yemek için tespit üretme.

Sadece aşağıdaki şemaya uyan geçerli JSON döndür, başka hiçbir metin yazma:
{
  "detections": [
    { "dish": "<menüdeki adıyla birebir>", "box": [x1, y1, x2, y2], "fullPct": 0-100, "confidence": 0-1, "note": "<kısa Türkçe gözlem>" }
  ]
}`
}

function extractJson(text) {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) throw new AnalyzeError('Model JSON döndürmedi.', 502)
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    throw new AnalyzeError('Modelin yanıtı okunamadı.', 502)
  }
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

function normalizeDetection(raw, menu) {
  const dish = menu.find((m) => m.toLocaleLowerCase('tr') === String(raw?.dish ?? '').trim().toLocaleLowerCase('tr'))
  if (!dish) return null
  const box = Array.isArray(raw.box) && raw.box.length === 4 && raw.box.every(Number.isFinite)
    ? raw.box.map((v) => clamp(Math.round(v), 0, 1000))
    : null
  return {
    dish,
    box,
    fullPct: clamp(Math.round(Number(raw.fullPct) || 0), 0, 100),
    confidence: clamp(Number(raw.confidence) || 0, 0, 1),
    note: typeof raw.note === 'string' ? raw.note.slice(0, 160) : '',
  }
}

// Menüdeki her yemek için özet: bulunamadıysa "bitmiş", bulunduysa ortalama doluluk.
export function summarize(menu, detections) {
  return menu.map((dish) => {
    const hits = detections.filter((d) => d.dish === dish)
    if (hits.length === 0) return { dish, status: 'finished', plates: 0, fullPct: 0, eatenPct: 100 }
    const fullPct = Math.round(hits.reduce((s, h) => s + h.fullPct, 0) / hits.length)
    return { dish, status: fullPct <= 5 ? 'finished' : 'left', plates: hits.length, fullPct, eatenPct: 100 - fullPct }
  })
}

export async function analyzePlates({ mediaType, data, menu }, env) {
  const baseUrl = (env.CLIPROXY_BASE_URL || 'http://127.0.0.1:8317').replace(/\/$/, '')
  if (!env.CLIPROXY_API_KEY) throw new AnalyzeError('CLIPROXY_API_KEY .env dosyasında tanımlı değil.', 500)
  const model = env.CLAUDE_MODEL || DEFAULT_MODEL

  let response
  try {
    response = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.CLIPROXY_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: MAX_TOKENS,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data } },
            { type: 'text', text: buildPrompt(menu) },
          ],
        }],
      }),
    })
  } catch (err) {
    console.error('[tara] proxy erişilemedi:', err)
    throw new AnalyzeError('Claude proxy\'sine (CLIProxyAPI) bağlanılamadı. Çalıştığından emin olun.', 502)
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    console.error(`[tara] proxy hata ${response.status}:`, detail.slice(0, 500))
    throw new AnalyzeError(`Claude isteği başarısız oldu (HTTP ${response.status}).`, 502)
  }

  const payload = await response.json()
  const text = (payload.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n')
  const parsed = extractJson(text)
  const detections = (Array.isArray(parsed.detections) ? parsed.detections : [])
    .map((d) => normalizeDetection(d, menu))
    .filter(Boolean)

  return { model, menu, detections, summary: summarize(menu, detections) }
}
