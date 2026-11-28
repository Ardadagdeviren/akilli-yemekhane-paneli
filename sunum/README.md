# Sunum Materyalleri

Hackathon sunumu için kullanılacak tüm dosyalar burada toplanır.

| Klasör | İçerik |
|--------|--------|
| `slaytlar/` | Sunum dosyaları (`.pptx`, `.pdf`, `.key`) |
| `videolar/` | Demo kayıtları, tanıtım videoları (`.mp4`, `.mov`) |
| `gorseller/` | Ekran görüntüleri, logolar, diyagramlar (`.png`, `.jpg`, `.svg`) |

## Kurallar

- Dosya adlarında Türkçe karakter ve boşluk kullanmayın: `demo-tabak-analizi.mp4`
- GitHub 100 MB üzerindeki dosyaları kabul etmez. Büyük videoları sıkıştırın
  veya YouTube / Drive linki olarak aşağıya ekleyin.

## Tanıtım videosu (jüri sunumu)

Uygulamanın içinde, seslendirmeli ve yaklaşık 1,5 dakikalık bir tanıtım animasyonu var:
`npm run dev` → `http://localhost:5173/#/tanitim` (panelde sol menü → **Tanıtım Videosu**).

Animasyonun akışı: problem → iade bandı ve kamera → yemek tanıma → kalan miktar → panele aktarım → AI üretim önerisi → kapanış.

- **Seslendirme:** `public/tanitim/ses/` altında ElevenLabs kaydı varsa onu kullanır. Yoksa tarayıcının Türkçe sesiyle konuşur (en doğal ses Microsoft Edge'de). Animasyonun hızı anlatıcıya kilitlenir.
- **ElevenLabs kaydı üretmek:** PowerShell'de `$env:ELEVENLABS_API_KEY="..."; npm run seslendirme`. İsteğe bağlı olarak Türkçe bir ses için `ELEVENLABS_VOICE_ID` tanımlanabilir. Metin `src/intro/narration.js` dosyasında; metin değişirse komutu yeniden çalıştırın.
- **Kısayollar:** Boşluk (başlat / duraklat), F (tam ekran), C (altyazı), R (baştan).
- **Videoya kaydetmek:** `#/tanitim?kayit=1` adresini açın; bu modda kontroller ve fare imleci gizlenir. Tam ekrana geçip Win+Alt+R (Xbox Game Bar) ile sesli olarak kaydedin. Kaydı `videolar/` klasörüne koyun.

## Harici linkler

- Demo videosu: _ekle_
- Sunum (Google Slides / Canva): _ekle_
