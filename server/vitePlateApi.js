// Vite dev/preview sunucusuna POST /api/tara ucunu ekler.
// API anahtarı yalnızca sunucuda kalır, tarayıcıya gönderilmez.
import { analyzePlates, validateRequest, AnalyzeError } from './plateAnalyzer.js'

const MAX_BODY_BYTES = 12 * 1024 * 1024

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new AnalyzeError('Fotoğraf çok büyük (en fazla ~9 MB).', 413))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new AnalyzeError('İstek JSON olarak okunamadı.', 400))
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

function createHandler(env) {
  return async (req, res, next) => {
    if (req.url !== '/api/tara') return next()
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Yalnızca POST desteklenir.' })
    try {
      const input = validateRequest(await readJsonBody(req))
      const data = await analyzePlates(input, env)
      sendJson(res, 200, { success: true, data })
    } catch (err) {
      const status = err instanceof AnalyzeError ? err.status : 500
      if (status === 500) console.error('[tara] beklenmeyen hata:', err)
      sendJson(res, status, { success: false, error: err instanceof AnalyzeError ? err.message : 'Analiz sırasında beklenmeyen bir hata oluştu.' })
    }
  }
}

export default function plateApi(env) {
  return {
    name: 'tepsi-plate-api',
    configureServer(server) {
      server.middlewares.use(createHandler(env))
    },
    configurePreviewServer(server) {
      server.middlewares.use(createHandler(env))
    },
  }
}
