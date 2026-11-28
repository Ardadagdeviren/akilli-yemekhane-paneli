// Seslendirme oynatıcıları. Öncelik sırası:
//  1) public/tanitim/ses/ altındaki hazır ElevenLabs kayıtları (npm run seslendirme)
//  2) Tarayıcının Türkçe sesi (Web Speech API; Edge'de "Microsoft Emel/Ahmet Online (Natural)")
//  3) Sessiz mod (yalnızca altyazı, tahmini süreyle)
// Hepsi aynı arayüzü sunar: duration(scene), play(scene, onSubtitle), pause(), resume(), stop().
import { gsap } from 'gsap'
import { textHash, splitSentences } from './narration.js'

const BASE = `${import.meta.env.BASE_URL}tanitim/ses/`

function sentenceAt(sentences, frac) {
  const total = sentences.reduce((s, x) => s + x.length, 0)
  let acc = 0
  for (const s of sentences) {
    acc += s.length
    if (frac * total < acc) return s
  }
  return sentences[sentences.length - 1]
}

class SilentNarrator {
  constructor(warning) {
    this.mode = 'silent'
    this.label = 'Ses yok · yalnızca altyazı'
    this.warning = warning
    this.cps = 14 // saniyede karakter (Türkçe anlatım için ortalama)
  }
  duration(scene) {
    return scene.text.length / this.cps
  }
  play(scene, onSub) {
    const sents = splitSentences(scene.text)
    const D = this.duration(scene)
    return new Promise((resolve) => {
      const o = { t: 0 }
      this.tween = gsap.to(o, {
        t: 1,
        duration: D,
        ease: 'none',
        onUpdate: () => onSub(sentenceAt(sents, o.t)),
        onComplete: resolve,
      })
      this.cancel = resolve
      onSub(sents[0])
    })
  }
  pause() {}
  resume() {}
  stop() {
    this.tween?.kill()
    this.cancel?.()
  }
}

class AudioNarrator {
  constructor(audios, manifest) {
    this.mode = 'audio'
    this.label = `Hazır seslendirme · ${manifest.provider || 'ElevenLabs'}`
    this.audios = audios
    this.current = null
  }
  duration(scene) {
    return this.audios[scene.id].duration
  }
  play(scene, onSub) {
    const a = this.audios[scene.id]
    const sents = splitSentences(scene.text)
    this.current = a
    a.currentTime = 0
    return new Promise((resolve) => {
      let done = false
      const onTime = () => onSub(sentenceAt(sents, a.currentTime / a.duration))
      const finish = () => {
        if (done) return
        done = true
        a.removeEventListener('timeupdate', onTime)
        resolve()
      }
      a.addEventListener('timeupdate', onTime)
      a.addEventListener('ended', finish, { once: true })
      this.cancel = finish
      onSub(sents[0])
      a.play().catch(() => gsap.delayedCall(a.duration, finish))
    })
  }
  pause() {
    this.current?.pause()
  }
  resume() {
    this.current?.play().catch(() => {})
  }
  stop() {
    Object.values(this.audios).forEach((a) => a.pause())
    this.cancel?.()
  }
}

class SpeechNarrator {
  constructor(voice, warning) {
    this.mode = 'speech'
    this.voice = voice
    this.label = `Tarayıcı sesi · ${voice.name}`
    this.warning = warning
    this.natural = /natural|online|neural/i.test(voice.name)
    this.rate = this.natural ? 1.0 : 0.95
    this.cps = this.natural ? 14 : 12.5
    this.utts = []
  }
  duration(scene) {
    return scene.text.length / this.cps
  }
  // onProgress(0..1): anlatımın metin içindeki konumu; motor animasyon hızını buna kilitler.
  play(scene, onSub, onProgress = () => {}) {
    const synth = window.speechSynthesis
    synth.cancel()
    const sents = splitSentences(scene.text)
    const offsets = sents.map((s) => scene.text.indexOf(s))
    const len = scene.text.length
    return new Promise((resolve) => {
      const t0 = performance.now()
      this.wasPaused = false
      let done = false
      const finish = (calibrate) => {
        if (done) return
        done = true
        this.safety?.kill()
        const elapsed = (performance.now() - t0) / 1000
        // Gerçek konuşma hızını ölçüp sonraki sahnelerin süre tahminini iyileştir.
        if (calibrate && !this.wasPaused && elapsed > 2) {
          this.cps = 0.4 * this.cps + 0.6 * (scene.text.length / elapsed)
        }
        resolve()
      }
      // Chrome uzun metinleri yarıda kesebildiği için cümle cümle sıraya alınır.
      this.utts = sents.map((s, i) => {
        const u = new SpeechSynthesisUtterance(s)
        u.lang = 'tr-TR'
        u.voice = this.voice
        u.rate = this.rate
        u.pitch = 1
        u.onstart = () => {
          onSub(s)
          onProgress(offsets[i] / len)
        }
        u.onboundary = (e) => onProgress((offsets[i] + (e.charIndex || 0)) / len)
        if (i === sents.length - 1) {
          u.onend = () => {
            onProgress(1)
            finish(true)
          }
          u.onerror = () => finish(false)
        }
        return u
      })
      this.utts.forEach((u) => synth.speak(u))
      this.safety = gsap.delayedCall(this.duration(scene) * 2 + 8, () => finish(false))
      this.cancel = () => finish(false)
      onSub(sents[0])
    })
  }
  pause() {
    this.wasPaused = true
    window.speechSynthesis.pause()
  }
  resume() {
    window.speechSynthesis.resume()
  }
  stop() {
    window.speechSynthesis.cancel()
    this.cancel?.()
  }
}

function loadVoices(timeout = 1500) {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis
    if (!synth) return resolve([])
    const now = synth.getVoices()
    if (now.length) return resolve(now)
    const t = setTimeout(() => resolve(synth.getVoices()), timeout)
    synth.addEventListener(
      'voiceschanged',
      () => {
        clearTimeout(t)
        resolve(synth.getVoices())
      },
      { once: true },
    )
  })
}

function pickVoice(voices) {
  const score = (v) =>
    (/natural|neural/i.test(v.name) ? 6 : 0) + (/online/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1)
  return voices.filter((v) => /^tr\b|^tr-/i.test(v.lang)).sort((a, b) => score(b) - score(a))[0] || null
}

async function loadManifestAudio(scenes) {
  const res = await fetch(`${BASE}manifest.json`, { cache: 'no-store' })
  if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) return { audio: null }
  const m = await res.json()
  const stale = scenes.filter((s) => m.scenes?.[s.id]?.hash !== textHash(s.text))
  if (stale.length) {
    return {
      audio: null,
      warning: `${stale.length} sahnenin ses kaydı güncel metinle eşleşmiyor. "npm run seslendirme" ile yeniden üretin; şimdilik tarayıcı sesi kullanılıyor.`,
    }
  }
  const audios = {}
  await Promise.all(
    scenes.map(
      (s) =>
        new Promise((resolve) => {
          const a = new Audio(`${BASE}${m.scenes[s.id].file}`)
          a.preload = 'auto'
          a.addEventListener('loadedmetadata', resolve, { once: true })
          a.addEventListener('error', resolve, { once: true })
          setTimeout(resolve, 5000)
          audios[s.id] = a
        }),
    ),
  )
  const ok = scenes.every((s) => Number.isFinite(audios[s.id].duration) && audios[s.id].duration > 0)
  return ok ? { audio: new AudioNarrator(audios, m) } : { audio: null, warning: 'Ses dosyaları yüklenemedi; tarayıcı sesi kullanılıyor.' }
}

export async function detectNarrator(scenes, { preferSpeech = false } = {}) {
  let warning = null
  if (!preferSpeech) {
    try {
      const r = await loadManifestAudio(scenes)
      if (r.audio) return r.audio
      warning = r.warning || null
    } catch {
      /* manifest yok → tarayıcı sesi */
    }
  }
  const voice = pickVoice(await loadVoices())
  if (voice) return new SpeechNarrator(voice, warning)
  return new SilentNarrator(warning || 'Bu tarayıcıda Türkçe ses bulunamadı. En iyi sonuç için Microsoft Edge kullanın veya ElevenLabs kaydı üretin.')
}
