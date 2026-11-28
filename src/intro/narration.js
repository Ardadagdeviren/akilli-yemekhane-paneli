// Tanıtım videosunun sahne sırası ve Türkçe seslendirme metni.
// Bu dosya hem tarayıcıda (animasyon) hem Node'da (scripts/seslendirme-uret.mjs)
// kullanılır; bu yüzden saf JS olarak kalmalı (JSX / tarayıcı API'si yok).
//
// Metni değiştirirseniz `npm run seslendirme` ile ses dosyalarını yeniden üretin.
// Animasyondaki zamanlamalar metindeki kelimelere bağlıdır (engine.js → cue()).

export const SCENES = [
  {
    id: 'intro',
    title: 'Açılış',
    text: 'Her gün üniversite yemekhanelerinde binlerce öğün hazırlanıyor. Peki bu yemeklerin ne kadarı gerçekten tüketiliyor?',
  },
  {
    id: 'problem',
    title: 'Problem',
    text: 'Gerçek şu ki, hazırlanan yemeğin önemli bir kısmı tabaklarda kalıp çöpe gidiyor. Üstelik hangi yemeğin, ne kadar israf edildiği ölçülmüyor. Ölçülmeyen bir sorun ise yönetilemiyor.',
  },
  {
    id: 'camera',
    title: 'Görüntü alma',
    text: 'Tepsi, bu sorunu tam kaynağında, tepsi iade bandında çözüyor. Bandın üzerine yerleştirilen akıllı kamera, geri dönen her tepsiyi tek tek görüntülüyor.',
  },
  {
    id: 'detect',
    title: 'Yemek tanıma',
    text: 'Yapay zekâ modelimiz önce tepsideki her kabı ayrı ayrı buluyor. Ardından görüntüyü günün menüsüyle eşleştirerek yemekleri tanıyor: güveç, pilav, fasulye ve çorba.',
  },
  {
    id: 'measure',
    title: 'Kalan miktar',
    text: 'Sonra her tabakta kalan miktarı ölçüyor. Böylece hangi yemeğin ne kadar tüketildiği, hangisinin geri döndüğü gram gram ortaya çıkıyor.',
  },
  {
    id: 'panel',
    title: 'Yönetim paneli',
    text: 'Analizin sonucu, anında yemekhane yönetim paneline aktarılıyor ve ilk kayıt oluşuyor.',
  },
  {
    id: 'sequence',
    title: 'Sıralı tarama',
    text: 'Bant akmaya devam ettikçe kamera, sıradaki her tepsiyi tek tek tarıyor. Her tepsi ayrı bir kayıt olarak işleniyor; toplam israf ve yemek bazlı sonuçlar, servis boyunca canlı olarak güncelleniyor. Yönetim artık neyin beğenildiğini, neyin geri döndüğünü veriyle görüyor.',
  },
  {
    id: 'optimize',
    title: 'Üretim optimizasyonu',
    text: 'Biriken verilerle yapay zekâ, gelecek günlerin talebini tahmin ediyor ve hangi yemekten ne kadar üretilmesi gerektiğini öneriyor. Üretim ihtiyaca göre planlandığında, hem israf hem de maliyet azalıyor.',
  },
  {
    id: 'outro',
    title: 'Kapanış',
    text: 'Tepsi. Ölçülen israf, yönetilebilir israftır. Daha az israf, daha akıllı yemekhaneler.',
  },
]

// Ses dosyasının hangi metinle üretildiğini anlamak için kısa bir özet değeri.
export function textHash(text) {
  let h = 5381
  for (const ch of text) h = ((h << 5) + h + ch.codePointAt(0)) >>> 0
  return h.toString(16)
}

export function splitSentences(text) {
  return (text.match(/[^.!?]+[.!?]+/g) || [text]).map((s) => s.trim())
}
