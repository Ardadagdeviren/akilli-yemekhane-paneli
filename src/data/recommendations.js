// Kural tabanlı "AI" öneri motoru (demo). Geçmiş servis verilerinden
// üretim miktarı ve porsiyon önerileri, beklenen tasarrufları türetir.
import { byDish, weekdayAverages, byCategory, summarizeDays } from './analytics.js'
import { DISH_BY_ID } from './dishes.js'
import { fmtPctValue } from '../utils/format.js'

const SAFETY_BUFFER = 1.03
const REDUCE_THRESHOLD = -0.06
const HIGH_PLATE_WASTE_PCT = 17
const SERVINGS_PER_MONTH = 4
const RECENT_SERVINGS = 6

const round1 = (n) => Math.round(n * 10) / 10

function dishAction(changePct, ranOutShare, plateRatePct) {
  if (ranOutShare >= 0.3) return 'increase'
  if (plateRatePct >= HIGH_PLATE_WASTE_PCT) return 'portion'
  if (changePct <= REDUCE_THRESHOLD * 100) return 'reduce'
  return 'keep'
}

function reasonFor(action, d, avgLeftover) {
  switch (action) {
    case 'increase':
      return `Son ${d.servings} servisin ${d.ranOutCount} tanesinde yemek erken tükendi; talep üretimin üzerinde.`
    case 'reduce':
      return `Servis başına ortalama ${avgLeftover} kg yemek dağıtılmadan kalıyor; talep tahmini üretimin altında.`
    case 'portion':
      return `Tabakta ortalama ${fmtPctValue(d.plateRatePct)} artık kalıyor; porsiyon büyüklüğü veya tarif gözden geçirilmeli.`
    default:
      return 'Üretim ve tüketim dengeli. Mevcut plan korunabilir.'
  }
}

function confidenceFor(servings, volatility) {
  const base = Math.min(0.97, 0.6 + servings * 0.025)
  return Math.round(Math.max(0.55, base - volatility * 0.5) * 100)
}

/** Yemek bazında üretim önerileri. */
export function dishRecommendations(days) {
  return byDish(days)
    .map((d) => {
      const recent = d.history.slice(-RECENT_SERVINGS)
      const avgPrepared = d.preparedKg / d.servings
      const avgServed = (d.preparedKg - d.leftoverKg) / d.servings
      const avgLeftover = round1(d.leftoverKg / d.servings)
      const ranOutShare = d.ranOutCount / d.servings
      const demandBoost = ranOutShare >= 0.3 ? 1.06 : 1
      const suggestedKg = round1(avgServed * SAFETY_BUFFER * demandBoost)
      const changePct = round1(((suggestedKg - avgPrepared) / avgPrepared) * 100)
      const rates = recent.map((r) => r.wasteRatePct / 100)
      const mean = rates.reduce((s, r) => s + r, 0) / Math.max(1, rates.length)
      const volatility = Math.sqrt(rates.reduce((s, r) => s + (r - mean) ** 2, 0) / Math.max(1, rates.length))
      const action = dishAction(changePct, ranOutShare, d.plateRatePct)
      const savedKgPerServing = Math.max(0, avgPrepared - suggestedKg)
      const portionSaving = action === 'portion' ? (d.plateWasteKg / d.servings) * 0.35 : 0
      const monthlySaving = action === 'keep' ? 0 : Math.round((savedKgPerServing + portionSaving) * DISH_BY_ID[d.id].costPerKg * SERVINGS_PER_MONTH)
      return {
        id: d.id,
        name: d.name,
        category: d.category,
        action,
        currentKg: round1(avgPrepared),
        suggestedKg,
        changePct,
        wasteRatePct: d.wasteRatePct,
        plateRatePct: d.plateRatePct,
        servings: d.servings,
        confidence: confidenceFor(d.servings, volatility),
        monthlySaving,
        reason: reasonFor(action, d, avgLeftover),
      }
    })
    .sort((a, b) => b.monthlySaving - a.monthlySaving)
}

/** Panelin üst kısmında gösterilen genel içgörüler. */
export function insights(days) {
  const weekdays = weekdayAverages(days)
  const overall = summarizeDays(days)
  const worstDay = [...weekdays].sort((a, b) => b.wasteRatePct - a.wasteRatePct)[0]
  const bestDay = [...weekdays].sort((a, b) => a.wasteRatePct - b.wasteRatePct)[0]
  const cats = byCategory(days)
  const worstCat = [...cats].sort((a, b) => b.wasteRatePct - a.wasteRatePct)[0]
  const costliestCat = [...cats].sort((a, b) => b.wasteCost - a.wasteCost)[0]
  const avgRate = overall.wasteRate * 100
  const dishes = byDish(days)
  const worstDish = [...dishes].sort((a, b) => b.wasteRatePct - a.wasteRatePct)[0]

  return [
    {
      id: 'friday',
      tone: 'critical',
      title: `${worstDay.name} günleri israf ${fmtPctValue(worstDay.wasteRatePct)}`,
      body: `Ortalama ${fmtPctValue(round1(avgRate))} iken ${worstDay.name} günleri yemekhane doluluğu ${worstDay.avgDiners} kişiye düşüyor. ${worstDay.name} üretimini ${fmtPctValue(Math.round(100 - (worstDay.avgDiners / (overall.diners / overall.days)) * 100))} azaltmanız öneriliyor.`,
      metric: `${worstDay.avgWasteKg} kg/gün`,
    },
    {
      id: 'category',
      tone: 'warning',
      title: `${worstCat.name} kategorisi en yüksek israf oranında`,
      body: `${worstCat.name} yemeklerinde hazırlanan miktarın ${fmtPctValue(worstCat.wasteRatePct)}'i çöpe gidiyor. En kötü örnek: ${worstDish.name} (${fmtPctValue(worstDish.wasteRatePct)}). Menüde daha az sıklıkla veya yanında alternatifle sunulmalı.`,
      metric: `${fmtPctValue(worstCat.wasteRatePct)}`,
    },
    {
      id: 'cost',
      tone: 'info',
      title: `En büyük maliyet kalemi: ${costliestCat.name}`,
      body: `Kilogram maliyeti yüksek olduğu için ${costliestCat.name} israfı, düşük oranına rağmen toplam kaybın ${fmtPctValue(Math.round((costliestCat.wasteCost / overall.wasteCost) * 100))}'ini oluşturuyor. Küçük üretim düzeltmeleri büyük tasarruf sağlar.`,
      metric: `${Math.round(costliestCat.wasteCost / 1000)} bin ₺`,
    },
    {
      id: 'best',
      tone: 'good',
      title: `${bestDay.name} günleri en verimli gün`,
      body: `${bestDay.name} günleri israf oranı ${fmtPctValue(bestDay.wasteRatePct)}. Bu günlerdeki menü kombinasyonları diğer günlerin planlamasında örnek alınabilir.`,
      metric: `${fmtPctValue(bestDay.wasteRatePct)}`,
    },
  ]
}

/** Bir sonraki servis günü (Pazartesi 30 Kasım) için tahmini üretim planı. */
export const NEXT_SERVICE = { date: '2026-11-30', label: '30 Kasım 2026 Pazartesi', menu: ['mercimek', 'tavuksote', 'pirinc', 'salata', 'revani'] }

export function nextDayPlan(days, cafeteria) {
  const recs = Object.fromEntries(dishRecommendations(days).map((r) => [r.id, r]))
  const mondayDiners = weekdayAverages(days)[0].avgDiners
  const expected = Math.round(mondayDiners * 1.01)
  const rows = NEXT_SERVICE.menu.map((id) => {
    const dish = DISH_BY_ID[id]
    const standardKg = round1((cafeteria.baseDiners * 1.02 * dish.demand * dish.portionG * dish.prodBias) / 1000)
    const rec = recs[id]
    const factor = rec ? 1 + rec.changePct / 100 : 1
    const suggestedKg = round1(((expected * dish.demand * dish.portionG) / 1000) * Math.min(1.05, Math.max(0.85, factor * dish.prodBias)))
    return {
      id,
      name: dish.name,
      category: dish.category,
      standardKg,
      suggestedKg,
      diffKg: round1(suggestedKg - standardKg),
      saving: Math.max(0, Math.round((standardKg - suggestedKg) * dish.costPerKg)),
      portions: Math.round((suggestedKg * 1000) / dish.portionG),
    }
  })
  return { ...NEXT_SERVICE, expectedDiners: expected, rows }
}
