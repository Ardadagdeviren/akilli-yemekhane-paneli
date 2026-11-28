// Tanıtım videosu sayfası (#/tanitim). Sahne 1920×1080 çizilir ve ekrana sığacak şekilde ölçeklenir.
// ?kayit=1 → kayıt modu (kontroller ve fare imleci gizlenir).
// ?ses=tarayici → hazır kayıt olsa bile tarayıcı sesini kullan.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, Pause, RotateCcw, Maximize, Captions, CaptionsOff, ArrowLeft, Volume2, Leaf } from 'lucide-react'
import Scene from './Scene.jsx'
import { SCENES } from './narration.js'
import { detectNarrator } from './narrator.js'
import { createEngine } from './engine.js'
import './intro.css'

function useStageScale() {
  const [s, setS] = useState(1)
  useEffect(() => {
    const fit = () => setS(Math.min(window.innerWidth / 1920, window.innerHeight / 1080))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  return s
}

const params = new URLSearchParams(window.location.hash.split('?')[1] || window.location.search)
const RECORD = params.has('kayit')
const PREFER_SPEECH = params.get('ses') === 'tarayici'

export default function IntroVideo() {
  const scale = useStageScale()
  const stageRef = useRef(null)
  const engineRef = useRef(null)
  const [narrator, setNarrator] = useState(null)
  const [phase, setPhase] = useState('ready') // ready | playing | paused | ended
  const [subtitle, setSubtitle] = useState('')
  const [sceneTitle, setSceneTitle] = useState('')
  const [showSubs, setShowSubs] = useState(true)
  const [idle, setIdle] = useState(false)

  useEffect(() => {
    let alive = true
    detectNarrator(SCENES, { preferSpeech: PREFER_SPEECH }).then((n) => alive && setNarrator(n))
    return () => {
      alive = false
    }
  }, [])

  useLayoutEffect(() => {
    const engine = createEngine(stageRef.current, {
      onSubtitle: setSubtitle,
      onScene: (s) => setSceneTitle(s.title),
    })
    engine.reset()
    engineRef.current = engine
    return () => engine.destroy()
  }, [])

  useEffect(() => () => narrator?.stop(), [narrator])

  const start = useCallback(async () => {
    if (!narrator) return
    setPhase('playing')
    const finished = await engineRef.current.run(narrator)
    if (finished) setPhase('ended')
  }, [narrator])

  const restart = useCallback(() => {
    engineRef.current.stop(narrator)
    setTimeout(start, 120)
  }, [narrator, start])

  const togglePause = useCallback(() => {
    if (phase === 'playing') {
      engineRef.current.pause(narrator)
      setPhase('paused')
    } else if (phase === 'paused') {
      engineRef.current.resume(narrator)
      setPhase('playing')
    }
  }, [phase, narrator])

  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.()
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space') {
        e.preventDefault()
        if (phase === 'ready' || phase === 'ended') phase === 'ready' ? start() : restart()
        else togglePause()
      } else if (e.key === 'f' || e.key === 'F') fullscreen()
      else if (e.key === 'r' || e.key === 'R') restart()
      else if (e.key === 'c' || e.key === 'C') setShowSubs((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, start, restart, togglePause])

  // Oynatma sırasında fare durunca kontrolleri gizle
  useEffect(() => {
    let t
    const wake = () => {
      setIdle(false)
      clearTimeout(t)
      t = setTimeout(() => setIdle(true), 2200)
    }
    wake()
    window.addEventListener('mousemove', wake)
    return () => {
      clearTimeout(t)
      window.removeEventListener('mousemove', wake)
    }
  }, [])

  const playing = phase === 'playing' || phase === 'paused'

  return (
    <div className={`iv-root ${RECORD ? 'record' : ''} ${playing && idle ? 'idle' : ''}`}>
      <div className="iv-stage" ref={stageRef} style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <Scene />
        <div className={`iv-subs ${showSubs && subtitle ? 'on' : ''}`}>
          <span key={subtitle}>{subtitle}</span>
        </div>
      </div>

      {phase === 'ready' && (
        <div className="iv-overlay">
          <div className="iv-start">
            <span className="iv-mark lg"><Leaf size={40} /></span>
            <h2>Tepsi · Tanıtım Videosu</h2>
            <p>Yemekhanede yapay zekâ ile tabak analizi — yaklaşık 1,5 dakika, Türkçe seslendirmeli.</p>
            <button type="button" className="iv-play" onClick={start} disabled={!narrator}>
              <Play size={22} /> {narrator ? 'Başlat' : 'Hazırlanıyor…'}
            </button>
            {narrator && (
              <div className="iv-voice">
                <Volume2 size={16} /> {narrator.label}
                {narrator.warning && <small>{narrator.warning}</small>}
                {narrator.mode !== 'audio' && !narrator.warning && (
                  <small>En doğal ses için ElevenLabs kaydı üretebilirsiniz: <code>npm run seslendirme</code></small>
                )}
              </div>
            )}
            <div className="iv-keys">
              <span><kbd>Boşluk</kbd> başlat / duraklat</span>
              <span><kbd>F</kbd> tam ekran</span>
              <span><kbd>C</kbd> altyazı</span>
              <span><kbd>R</kbd> baştan</span>
            </div>
            <Link to="/" className="iv-back"><ArrowLeft size={15} /> Panele dön</Link>
          </div>
        </div>
      )}

      {phase === 'ended' && (
        <div className="iv-overlay soft">
          <div className="iv-end">
            <button type="button" className="iv-play" onClick={restart}><RotateCcw size={20} /> Tekrar izle</button>
            <Link to="/" className="iv-back"><ArrowLeft size={15} /> Yönetim paneline git</Link>
          </div>
        </div>
      )}

      {playing && (
        <div className="iv-controls">
          <span className="iv-ctl-scene">{sceneTitle}</span>
          <button type="button" onClick={togglePause} aria-label={phase === 'paused' ? 'Devam et' : 'Duraklat'}>
            {phase === 'paused' ? <Play size={18} /> : <Pause size={18} />}
          </button>
          <button type="button" onClick={restart} aria-label="Baştan başlat"><RotateCcw size={18} /></button>
          <button type="button" onClick={() => setShowSubs((v) => !v)} aria-label="Altyazı">
            {showSubs ? <Captions size={18} /> : <CaptionsOff size={18} />}
          </button>
          <button type="button" onClick={fullscreen} aria-label="Tam ekran"><Maximize size={18} /></button>
        </div>
      )}
    </div>
  )
}
