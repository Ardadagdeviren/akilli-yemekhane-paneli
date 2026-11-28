# Tepsi · Yapay Zekâ ile Tabak Analizi ve Yemek İsrafı Verisi

Üniversite yemekhanelerinde **tepsi iade bandına yerleştirilen bir kamera**, öğrencilerin geri bıraktığı her tepsiyi görüntüler. **Yapay zekâ** bu görüntüde hangi yemeğin olduğunu tanır, tabakta ne kadarının kaldığını ölçer ve sonucu yapılandırılmış bir kayıt olarak saklar.

Projenin özü budur: **tabakları yapay zekâyla analiz edip yemek israfı verisini otomatik ve sürekli toplamak.** Bugün yemekhanelerde bu veri hiç tutulmuyor ya da elle tartılarak tutuluyor. Tepsi, israfı kimsenin elle bir şey yapmasına gerek kalmadan, her tepsi için ölçülebilir hâle getirir.

> **Mevcut durum (hackathon demosu):** Kamera ve model henüz çalışmıyor. Analiz hattının üreteceği veriler `src/data/generator.js` içinde gerçekçi biçimde simüle ediliyor. Bu verilerin nasıl kullanılacağını göstermek için basit bir web paneli eklendi.

---

## 1. Problem

- Yemekhaneler ne kadar yemek hazırladıklarını bilir, ama **hangi yemeğin ne kadarının çöpe gittiğini** bilmez.
- Elle tartım zahmetlidir, sürekli yapılamaz ve yemek bazında ayrım yapmaz.
- Veri olmadığı için üretim planı alışkanlıkla yapılır. Bu yüzden bazı günler yemek fazla çıkar, bazı günler erken tükenir.

## 2. Çözüm: AI tabak analizi hattı

```mermaid
flowchart LR
    A[Kamera<br/>iade bandı] --> B[Tepsi tespiti<br/>kare seçimi]
    B --> C[Tabak / kap<br/>segmentasyonu]
    C --> D[Yemek tanıma<br/>günün menüsüyle eşleştirme]
    D --> E[Kalan miktar tahmini<br/>% ve gram]
    E --> F[(İsraf kaydı<br/>veritabanı)]
    F --> G[Analiz ve öneriler]
```

| Adım | Ne yapılır | Planlanan yaklaşım |
|---|---|---|
| **1. Görüntü alma** | Bant üzerinden geçen tepsi tepeden çekilir | Sabit açılı, sabit ışıklı tepe kamerası. Hareket algılanınca en net kare seçilir |
| **2. Tepsi ve tabak tespiti** | Tepsi ve üzerindeki her kap ayrı ayrı bulunur | Nesne tespiti / örnek segmentasyonu (ör. YOLO-seg) |
| **3. Yemek tanıma** | Her kaptaki yemeğin ne olduğu belirlenir | Sınıflandırıcı. Aday sınıflar **o günün menüsüyle sınırlandırılır**, bu da hatayı ciddi biçimde azaltır |
| **4. Kalan miktar tahmini** | Kapta kalan yemeğin oranı ve ağırlığı bulunur | Yemek alanının, dolu porsiyonun referans alanına oranı → kalan %. Porsiyon gramajıyla çarpılarak grama çevrilir |
| **5. Kayıt** | Her tepsi için yapılandırılmış veri yazılır | Tepsi kimliği, zaman, yemek, kalan %, tahmini gram, model güven skoru |
| **6. Doğrulama** | Model zaman içinde iyileştirilir | Düşük güven skorlu görüntüler insan onayına düşer; onaylanan örnekler eğitim verisine eklenir |

### Neden menüyle eşleştirme?

Yemekhanede her gün yalnızca 4–6 yemek çıkar. Model "dünyadaki tüm yemekler" arasından değil, **o günün menüsündeki birkaç yemek** arasından seçim yapar. Bu sayede az eğitim verisiyle bile yüksek doğruluk hedeflenebilir.

### Kişisel veri

Kamera yalnızca **tepsiyi** görür. Bant üzerinde öğrencinin yüzü ya da kimliği kayda girmeyecek şekilde konumlandırılır. Kayıtlar tepsi bazında ve anonimdir.

## 3. Toplanan veri

Her tepsi için bir kayıt oluşur:

```json
{
  "trayId": "T-04821",
  "timestamp": "2026-11-27T12:46:39",
  "cafeteria": "merkez",
  "items": [
    { "dish": "bulgur", "leftPct": 40, "leftGrams": 80, "confidence": 0.93 },
    { "dish": "mercimek", "leftPct": 0, "leftGrams": 0, "confidence": 0.97 }
  ]
}
```

Bu kayıtlar mutfağın günlük üretim bilgisiyle birleştirilince iki tür israf ayrı ayrı ölçülür:

- **Tabak artığı:** Öğrencinin alıp bitirmediği yemek. Doğrudan kameradan ölçülür.
- **Servis fazlası:** Hazırlanıp hiç dağıtılmayan yemek. Üretim ile dağıtılan miktarın farkından bulunur.

## 4. Veriden ne çıkar?

Toplanan veri sayesinde yemekhane yönetimi şu soruları yanıtlayabilir:

- Hangi yemek en çok geri dönüyor? Porsiyon mu büyük, tarif mi beğenilmiyor?
- Hangi günler daha az öğrenci geliyor? (Örnek veride Cuma günleri israf en yüksek.)
- Yarın hangi yemekten ne kadar üretilmeli?
- İsrafın parasal karşılığı ne, ne kadarı önlenebilir?

Geçmiş veriden **üretim miktarı önerileri** çıkarılır: hangi yemeğin üretimi azaltılmalı, hangisi artırılmalı, hangisinin porsiyonu küçültülmeli. Demoda bu öneriler basit kurallarla hesaplanıyor (`src/data/recommendations.js`). Gerçek veri biriktikçe bunun yerine bir talep tahmin modeli kullanılması planlanıyor.

## 5. Demo

Demo, analiz hattının çıktısını göstermek için hazırlanmış bir web panelidir. Panelde kamera akışının simülasyonu, toplanan verinin özetleri, öneriler ve raporlar yer alıyor.

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` adresini açın.

Örnek veri 28 Eylül – 27 Kasım 2026 dönemini kapsıyor. Senaryoya göre kamera pilotu 9 Kasım'da başlıyor ve israf oranı ~%22'den ~%17'ye iniyor. **Bu rakamlar simülasyondur, ölçülmüş sonuç değildir.**

## 6. Yol haritası

1. Yemekhanede etiketli tepsi görüntüsü toplamak (menüdeki yemekler + elle tartılmış referans ağırlıklar).
2. Tabak segmentasyonu ve yemek tanıma modelini eğitmek.
3. Kalan miktar tahminini terazi ölçümleriyle karşılaştırarak kalibre etmek.
4. Kamerayı iade bandına kurup gerçek zamanlı kayıt yazan servisi çalıştırmak.
5. Demo verisini gerçek verilerle değiştirmek ve talep tahmin modelini eğitmek.

## Kod yapısı

```
src/
  data/generator.js        Analiz hattının üreteceği tepsi/israf verisinin simülasyonu
  data/dishes.js           Menü kataloğu (porsiyon gramajı, birim maliyet)
  data/analytics.js        Toplanan veriden metrik hesaplama
  data/recommendations.js  Üretim önerileri (demoda kural tabanlı)
  components/LiveCamera.jsx Kamera akışı ve tepsi tespiti simülasyonu
  pages/                   Panel sayfaları
```
