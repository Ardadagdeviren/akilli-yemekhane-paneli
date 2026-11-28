import { useEffect, useState } from 'react'
import { ScanLine, AlertTriangle, Loader2 } from 'lucide-react'
import { PageHeader, Card, Badge } from '../components/ui.jsx'
import MenuEditor from '../scan/MenuEditor.jsx'
import ScanStage from '../scan/ScanStage.jsx'
import ScanResults from '../scan/ScanResults.jsx'
import { fileToScaledDataUrl, requestScan } from '../scan/scanApi.js'
import '../scan/scan.css'

const STEPS = ['Tabaklar taranıyor…', 'Menüdeki yemekler aranıyor…', 'Kalan miktar ölçülüyor…', 'Sonuçlar hazırlanıyor…']
const STEP_INTERVAL_MS = 6000

function useElapsedStep(isActive) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!isActive) return undefined
    setStep(0)
    const id = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), STEP_INTERVAL_MS)
    return () => clearInterval(id)
  }, [isActive])
  return STEPS[step]
}

export default function PlateScan() {
  const [menu, setMenu] = useState([])
  const [image, setImage] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const stepLabel = useElapsedStep(isScanning)

  const handleFile = async (file) => {
    setError('')
    setResult(null)
    try {
      setImage(await fileToScaledDataUrl(file))
    } catch (err) {
      setError(err.message || 'Fotoğraf okunamadı.')
    }
  }

  const handleReset = () => {
    setImage(null)
    setResult(null)
    setError('')
  }

  const handleMenuChange = (next) => {
    setMenu(next)
    setResult(null)
  }

  const handleScan = async () => {
    setError('')
    setResult(null)
    setIsScanning(true)
    try {
      setResult(await requestScan(image, menu))
    } catch (err) {
      setError(err.message)
    } finally {
      setIsScanning(false)
    }
  }

  const canScan = Boolean(image) && menu.length > 0 && !isScanning
  const hint = !image ? 'Önce bir tepsi fotoğrafı yükleyin.' : menu.length === 0 ? 'Menüye en az bir yemek yazın.' : null

  return (
    <div className="page plate-scan">
      <PageHeader
        eyebrow="Canlı Prototip"
        title="Tabak Tarama"
        description="Tepsi fotoğrafını yükleyin, günün menüsünü yazın. Claude her yemeği fotoğrafta arar: bulamazsa bitmiş sayar, bulursa tabakta ne kadarının kaldığını ölçer."
        actions={<Badge tone="info">Claude görüntü analizi</Badge>}
      />

      <div className="scan-layout">
        <Card title="1 · Tepsi fotoğrafı" className="scan-photo-card">
          <ScanStage image={image} onFile={handleFile} onReset={handleReset} isScanning={isScanning} result={result} menu={menu} />
        </Card>

        <div className="scan-side">
          <Card title="2 · Günün menüsü" subtitle="Claude yalnızca bu yemekleri arar">
            <MenuEditor menu={menu} onChange={handleMenuChange} disabled={isScanning} />
          </Card>

          <button type="button" className="scan-cta" onClick={handleScan} disabled={!canScan}>
            {isScanning ? <Loader2 size={20} className="spin" aria-hidden /> : <ScanLine size={20} aria-hidden />}
            <span>{isScanning ? stepLabel : 'Tara'}</span>
          </button>
          {hint && !isScanning && <p className="scan-hint">{hint}</p>}

          {error && (
            <div className="scan-error" role="alert">
              <AlertTriangle size={16} aria-hidden /> {error}
            </div>
          )}

          {result && (
            <Card title="3 · Sonuç" subtitle="Menüdeki her yemek için">
              <ScanResults result={result} />
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
