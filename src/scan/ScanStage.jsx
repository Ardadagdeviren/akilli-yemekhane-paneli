// Fotoğraf alanı: yükleme, tarama animasyonu ve tespit kutuları.
import { useRef, useState } from 'react'
import { ImagePlus, RefreshCw } from 'lucide-react'
import { dishColor } from './scanApi.js'

function DropZone({ onFile, disabled }) {
  const inputRef = useRef(null)
  const [isOver, setIsOver] = useState(false)

  const onDrop = (e) => {
    e.preventDefault()
    setIsOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  return (
    <button
      type="button"
      className={`drop-zone ${isOver ? 'is-over' : ''}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setIsOver(true) }}
      onDragLeave={() => setIsOver(false)}
      onDrop={onDrop}
      disabled={disabled}
    >
      <ImagePlus size={34} aria-hidden />
      <strong>Tepsi fotoğrafını buraya bırakın</strong>
      <span>ya da seçmek için tıklayın · JPEG, PNG, WEBP</span>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }}
      />
    </button>
  )
}

function DetectionBox({ det, color, index }) {
  const [x1, y1, x2, y2] = det.box
  const left = det.fullPct <= 5
  return (
    <div
      className="det-box"
      style={{
        '--dish': color,
        left: `${x1 / 10}%`,
        top: `${y1 / 10}%`,
        width: `${(x2 - x1) / 10}%`,
        height: `${(y2 - y1) / 10}%`,
        animationDelay: `${index * 140}ms`,
      }}
    >
      <span className="det-label">
        {det.dish} · {left ? 'bitmiş' : `%${det.fullPct} dolu`}
      </span>
    </div>
  )
}

export default function ScanStage({ image, onFile, onReset, isScanning, result, menu }) {
  if (!image) return <DropZone onFile={onFile} disabled={isScanning} />

  const colorOf = (dish) => dishColor(Math.max(0, menu.indexOf(dish)))
  const boxes = (result?.detections ?? []).filter((d) => d.box)

  return (
    <div className="scan-stage">
      <div className={`scan-frame ${isScanning ? 'is-scanning' : ''}`}>
        <img src={image} alt="Taranacak tepsi fotoğrafı" />
        {isScanning && (
          <>
            <span className="scan-sweep" aria-hidden />
            <span className="scan-grid" aria-hidden />
          </>
        )}
        {boxes.map((det, i) => (
          <DetectionBox key={`${det.dish}-${i}`} det={det} index={i} color={colorOf(det.dish)} />
        ))}
      </div>
      <button type="button" className="btn btn-ghost stage-reset" onClick={onReset} disabled={isScanning}>
        <RefreshCw size={14} aria-hidden /> Fotoğrafı değiştir
      </button>
    </div>
  )
}
