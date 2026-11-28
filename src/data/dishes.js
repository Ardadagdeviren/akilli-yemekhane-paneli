// Yemek kataloğu ve kategori tanımları.
// costPerKg: TL/kg (2026 tahmini maliyet), portionG: standart porsiyon,
// demand: öğrencilerin bu yemeği alma oranı, plateWaste: temel tabak artığı oranı,
// prodBias: mutfağın tarihsel üretim fazlası katsayısı (1.10 = %10 fazla).

export const CATEGORIES = [
  { id: 'corba', name: 'Çorba', short: 'Çorba', color: '#2a78d6' },
  { id: 'pilav', name: 'Pilav & Makarna', short: 'Pilav', color: '#eb6834' },
  { id: 'et', name: 'Et & Tavuk', short: 'Et/Tavuk', color: '#1baf7a' },
  { id: 'baklagil', name: 'Baklagil', short: 'Baklagil', color: '#eda100' },
  { id: 'sebze', name: 'Sebze', short: 'Sebze', color: '#e87ba4' },
  { id: 'salata', name: 'Salata & Yan', short: 'Salata', color: '#008300' },
  { id: 'tatli', name: 'Tatlı & Meyve', short: 'Tatlı', color: '#6250d6' },
]

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

export const DISHES = [
  { id: 'mercimek', name: 'Mercimek Çorbası', category: 'corba', costPerKg: 36, portionG: 250, demand: 0.86, plateWaste: 0.08, prodBias: 1.08 },
  { id: 'ezogelin', name: 'Ezogelin Çorbası', category: 'corba', costPerKg: 36, portionG: 250, demand: 0.82, plateWaste: 0.12, prodBias: 1.1 },
  { id: 'yayla', name: 'Yayla Çorbası', category: 'corba', costPerKg: 40, portionG: 250, demand: 0.66, plateWaste: 0.21, prodBias: 1.16 },
  { id: 'domates', name: 'Domates Çorbası', category: 'corba', costPerKg: 34, portionG: 250, demand: 0.72, plateWaste: 0.16, prodBias: 1.12 },
  { id: 'tavuksote', name: 'Tavuk Sote', category: 'et', costPerKg: 215, portionG: 200, demand: 0.94, plateWaste: 0.07, prodBias: 1.06 },
  { id: 'kofte', name: 'Izgara Köfte', category: 'et', costPerKg: 390, portionG: 150, demand: 0.97, plateWaste: 0.04, prodBias: 0.98 },
  { id: 'orman', name: 'Orman Kebabı', category: 'et', costPerKg: 360, portionG: 200, demand: 0.88, plateWaste: 0.12, prodBias: 1.09 },
  { id: 'firintavuk', name: 'Fırın Tavuk', category: 'et', costPerKg: 195, portionG: 220, demand: 0.91, plateWaste: 0.1, prodBias: 1.07 },
  { id: 'kurufasulye', name: 'Kuru Fasulye', category: 'baklagil', costPerKg: 98, portionG: 250, demand: 0.9, plateWaste: 0.11, prodBias: 1.09 },
  { id: 'nohut', name: 'Etli Nohut', category: 'baklagil', costPerKg: 120, portionG: 250, demand: 0.84, plateWaste: 0.15, prodBias: 1.11 },
  { id: 'pirinc', name: 'Pirinç Pilavı', category: 'pilav', costPerKg: 58, portionG: 200, demand: 0.84, plateWaste: 0.13, prodBias: 1.12 },
  { id: 'bulgur', name: 'Bulgur Pilavı', category: 'pilav', costPerKg: 46, portionG: 200, demand: 0.68, plateWaste: 0.24, prodBias: 1.18 },
  { id: 'makarna', name: 'Domatesli Makarna', category: 'pilav', costPerKg: 42, portionG: 200, demand: 0.8, plateWaste: 0.12, prodBias: 1.1 },
  { id: 'tazefasulye', name: 'Zeytinyağlı Taze Fasulye', category: 'sebze', costPerKg: 72, portionG: 200, demand: 0.52, plateWaste: 0.31, prodBias: 1.2 },
  { id: 'turlu', name: 'Türlü', category: 'sebze', costPerKg: 68, portionG: 200, demand: 0.5, plateWaste: 0.34, prodBias: 1.22 },
  { id: 'ispanak', name: 'Ispanak Yemeği', category: 'sebze', costPerKg: 64, portionG: 200, demand: 0.44, plateWaste: 0.38, prodBias: 1.24 },
  { id: 'karniyarik', name: 'Karnıyarık', category: 'sebze', costPerKg: 115, portionG: 220, demand: 0.74, plateWaste: 0.17, prodBias: 1.1 },
  { id: 'salata', name: 'Mevsim Salata', category: 'salata', costPerKg: 52, portionG: 120, demand: 0.62, plateWaste: 0.26, prodBias: 1.15 },
  { id: 'cacik', name: 'Cacık', category: 'salata', costPerKg: 46, portionG: 150, demand: 0.7, plateWaste: 0.1, prodBias: 1.08 },
  { id: 'yogurt', name: 'Yoğurt', category: 'salata', costPerKg: 50, portionG: 150, demand: 0.78, plateWaste: 0.05, prodBias: 1.04 },
  { id: 'sutlac', name: 'Fırın Sütlaç', category: 'tatli', costPerKg: 88, portionG: 150, demand: 0.9, plateWaste: 0.05, prodBias: 0.97 },
  { id: 'revani', name: 'Revani', category: 'tatli', costPerKg: 96, portionG: 100, demand: 0.8, plateWaste: 0.09, prodBias: 1.05 },
  { id: 'meyve', name: 'Mevsim Meyvesi', category: 'tatli', costPerKg: 40, portionG: 150, demand: 0.7, plateWaste: 0.18, prodBias: 1.12 },
]

export const DISH_BY_ID = Object.fromEntries(DISHES.map((d) => [d.id, d]))

// Günlük menü slotları: her gün her slottan bir yemek seçilir.
export const MENU_SLOTS = [
  { id: 'corba', categories: ['corba'] },
  { id: 'ana', categories: ['et', 'baklagil'] },
  { id: 'yan', categories: ['pilav'] },
  { id: 'ek', categories: ['sebze', 'salata'] },
  { id: 'tatli', categories: ['tatli'] },
]

export const CAFETERIAS = [
  { id: 'merkez', name: 'Merkez Yemekhane', campus: 'Ana Kampüs', baseDiners: 2350, seed: 42 },
  { id: 'muhendislik', name: 'Mühendislik Fakültesi', campus: 'Kuzey Kampüs', baseDiners: 1180, seed: 7 },
  { id: 'yurt', name: 'Yurtlar Yemekhanesi', campus: 'Yurt Bölgesi', baseDiners: 1640, seed: 19 },
]
