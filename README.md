# Tepsi · Akıllı Yemekhane Yönetim Paneli (Demo)

Üniversite yemekhanelerinde tepsi iade bandına yerleştirilen kamera ile tabaklarda kalan yemekleri analiz edip gıda israfını takip eden yönetim panelinin **hackathon demo** sürümü.

> Gerçek kamera ve yapay zekâ entegrasyonu yoktur. Tüm veriler `src/data/generator.js` içinde seed'li (her açılışta aynı) ve gerçekçi şekilde üretilir.

## Çalıştırma

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` adresini açın. Üretim derlemesi için `npm run build`.

## Sayfalar

| Sayfa | İçerik |
|---|---|
| Genel Bakış | Günlük hazırlanan/tüketilen miktar, toplam israf, israf oranı, maddi kayıp; canlı tepsi analizi simülasyonu; pilot etkisi |
| İsraf Analizi | Kategori bazında israf, tabak artığı vs servis fazlası, en çok israf edilen yemekler, haftalık karşılaştırma |
| Yemek Performansı | Kategori ve yemek bazında tüketim/israf oranları, yemek detay grafiği |
| Zaman Analizi | Günlük trend, haftalık toplamlar, haftanın günleri, hafta × gün ısı haritası |
| AI Önerileri | Üretim azalt/artır/porsiyon önerileri, güven skoru, yarınki üretim planı |
| Maliyet & Tasarruf | Maliyet dağılımı, önlenebilir maliyet, tasarruf simülatörü (₺, öğün, CO₂e, su) |
| Raporlar | Haftalık/aylık/dönem raporları, yazdır/PDF ve CSV dışa aktarma |

Üst bardaki seçiciden 3 farklı yemekhane arasında geçiş yapılabilir.

## Demo hikâyesi

- Veri dönemi: 28 Eylül – 27 Kasım 2026 (hafta içi, 29 Ekim tatil).
- **9 Kasım'da kamera pilotu başlar**; sonrasında üretim planı gün bazlı tahmine geçer ve israf oranı ~%22'den ~%17'ye düşer.
- Cuma günleri doluluk düştüğü için israf en yüksek; sebze yemekleri en yüksek israf oranına, et/tavuk ise en yüksek maliyete sahip.

## Yapı

```
src/
  data/        dishes (katalog), generator (örnek veri), analytics (metrikler), recommendations (kural tabanlı "AI")
  context/     yemekhane seçimi ve veri sağlayıcı
  components/  Layout, ortak UI, grafik teması, canlı kamera simülasyonu
  pages/       7 panel sayfası
```

Teknolojiler: React 19, Vite, React Router (HashRouter), Recharts, lucide-react.
