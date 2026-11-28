#!/usr/bin/env node
// Tanıtım videosunun Türkçe seslendirmesini ElevenLabs ile üretir.
//   PowerShell:  $env:ELEVENLABS_API_KEY="..." ; npm run seslendirme
//   ya da proje kökünde .env.local dosyasına:  ELEVENLABS_API_KEY=...
// İsteğe bağlı: ELEVENLABS_VOICE_ID (ElevenLabs Voice Library'den Türkçe bir ses seçin),
//               ELEVENLABS_MODEL_ID (varsayılan eleven_multilingual_v2).
// --force : metni değişmemiş sahneleri de yeniden üretir.
//
// Çıktı: public/tanitim/ses/sahne-XX-<id>.mp3 + manifest.json
// Animasyon manifest'i görürse bu kayıtları kullanır ve sahneleri ses süresine göre zamanlar.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { SCENES, textHash } from '../src/intro/narration.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'public', 'tanitim', 'ses')
const manifestPath = path.join(outDir, 'manifest.json')

// .env.local (varsa) — basit KEY=VALUE okuyucu
const envFile = path.join(root, '.env.local')
if (existsSync(envFile)) {
  for (const line of (await readFile(envFile, 'utf8')).split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const KEY = process.env.ELEVENLABS_API_KEY
if (!KEY) {
  console.error('ELEVENLABS_API_KEY bulunamadı. Ortam değişkeni olarak ya da .env.local içinde tanımlayın.')
  process.exit(1)
}
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'onwK4e9ZLuTAKqWW03F9'
const MODEL = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2'
const FORCE = process.argv.includes('--force')

await mkdir(outDir, { recursive: true })
let manifest = { provider: 'ElevenLabs', scenes: {} }
if (existsSync(manifestPath)) {
  try { manifest = JSON.parse(await readFile(manifestPath, 'utf8')) } catch { /* yeniden yaz */ }
}
const sameVoice = manifest.voiceId === VOICE && manifest.modelId === MODEL

for (const [i, scene] of SCENES.entries()) {
  const file = `sahne-${String(i + 1).padStart(2, '0')}-${scene.id}.mp3`
  const hash = textHash(scene.text)
  const prev = manifest.scenes?.[scene.id]
  if (!FORCE && sameVoice && prev?.hash === hash && existsSync(path.join(outDir, prev.file))) {
    console.log(`= ${file} (değişmedi)`)
    continue
  }
  process.stdout.write(`… ${file} üretiliyor `)
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: scene.text,
      model_id: MODEL,
      // Komşu sahnelerin metni tonlamanın kesintisiz akmasına yardım eder.
      previous_text: SCENES[i - 1]?.text,
      next_text: SCENES[i + 1]?.text,
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    }),
  })
  if (!res.ok) {
    console.error(`\nHata (${res.status}): ${await res.text()}`)
    process.exit(1)
  }
  await writeFile(path.join(outDir, file), Buffer.from(await res.arrayBuffer()))
  manifest.scenes[scene.id] = { file, hash }
  console.log('✓')
}

manifest = { ...manifest, provider: 'ElevenLabs', voiceId: VOICE, modelId: MODEL, generatedAt: new Date().toISOString() }
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`\nTamam → ${path.relative(root, outDir)}  (sayfayı yenileyin: #/tanitim)`)
