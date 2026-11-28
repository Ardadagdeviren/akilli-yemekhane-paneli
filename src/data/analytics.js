// Ham günlük kayıtlardan dashboard metriklerini türeten saf fonksiyonlar.
import { CATEGORIES, DISH_BY_ID } from './dishes.js'
import { parseIso } from './generator.js'

export const WEEKDAY_NAMES = ['Paz', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cmt']
export const WEEKDAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']

const EMPTY_TOTALS = { preparedKg: 0, consumedKg: 0, wasteKg: 0, plateWasteKg: 0, leftoverKg: 0, wasteCost: 0, preparedCost: 0, portions: 0 }
const SUM_KEYS = Object.keys(EMPTY_TOTALS)

const round1 = (n) => Math.round(n * 10) / 10

function addTotals(acc, item) {
  return Object.fromEntries(SUM_KEYS.map((k) => [k, acc[k] + item[k]]))
}

function finalize(totals) {
  const rounded = Object.fromEntries(SUM_KEYS.map((k) => [k, round1(totals[k])]))
  return {
    ...rounded,
    wasteRate: totals.preparedKg ? totals.wasteKg / totals.preparedKg : 0,
    consumptionRate: totals.preparedKg ? totals.consumedKg / totals.preparedKg : 0,
  }
}

export function summarizeItems(items) {
  return finalize(items.reduce(addTotals, EMPTY_TOTALS))
}

export function summarizeDays(days) {
  const totals = summarizeItems(days.flatMap((d) => d.items))
  const diners = days.reduce((s, d) => s + d.diners, 0)
  const trays = days.reduce((s, d) => s + d.trays, 0)
  return { ...totals, diners, trays, days: days.length, wastePerDinerG: diners ? (totals.wasteKg * 1000) / diners : 0 }
}

export function dailySeries(days) {
  return days.map((d) => {
    const s = summarizeItems(d.items)
    const dt = parseIso(d.date)
    return {
      date: d.date,
      label: `${dt.getUTCDate()} ${MONTHS_SHORT[dt.getUTCMonth()]}`,
      weekday: d.weekday,
      isPilot: d.isPilot,
      diners: d.diners,
      ...s,
      wasteRatePct: round1(s.wasteRate * 100),
    }
  })
}

export const MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']

function groupBy(list, keyFn) {
  return list.reduce((map, item) => {
    const key = keyFn(item)
    return { ...map, [key]: [...(map[key] ?? []), item] }
  }, {})
}

function weekStart(iso) {
  const d = parseIso(iso)
  const monday = new Date(d.getTime() - (d.getUTCDay() - 1) * 86_400_000)
  return monday.toISOString().slice(0, 10)
}

export function weeklySeries(days) {
  const groups = groupBy(days, (d) => weekStart(d.date))
  return Object.entries(groups).map(([start, list], index) => {
    const s = summarizeDays(list)
    const dt = parseIso(start)
    return {
      week: start,
      label: `${index + 1}. Hf (${dt.getUTCDate()} ${MONTHS_SHORT[dt.getUTCMonth()]})`,
      shortLabel: `${dt.getUTCDate()} ${MONTHS_SHORT[dt.getUTCMonth()]}`,
      isPilot: list.some((d) => d.isPilot),
      ...s,
      wasteRatePct: round1(s.wasteRate * 100),
    }
  })
}

export function weekdayAverages(days) {
  const groups = groupBy(days, (d) => d.weekday)
  return [1, 2, 3, 4, 5].map((wd) => {
    const list = groups[wd] ?? []
    const s = summarizeDays(list)
    return {
      weekday: wd,
      name: WEEKDAY_NAMES[wd],
      short: WEEKDAY_SHORT[wd],
      avgWasteKg: list.length ? round1(s.wasteKg / list.length) : 0,
      avgWasteCost: list.length ? Math.round(s.wasteCost / list.length) : 0,
      wasteRatePct: round1(s.wasteRate * 100),
      avgDiners: list.length ? Math.round(s.diners / list.length) : 0,
    }
  })
}

export function byCategory(days) {
  const items = days.flatMap((d) => d.items)
  const groups = groupBy(items, (i) => i.category)
  return CATEGORIES.map((c) => {
    const s = summarizeItems(groups[c.id] ?? [])
    return { ...c, ...s, wasteRatePct: round1(s.wasteRate * 100), consumptionRatePct: round1(s.consumptionRate * 100) }
  }).filter((c) => c.preparedKg > 0)
}

export function byDish(days) {
  const items = days.flatMap((d) => d.items.map((i) => ({ ...i, date: d.date })))
  const groups = groupBy(items, (i) => i.dishId)
  return Object.entries(groups)
    .map(([dishId, list]) => {
      const dish = DISH_BY_ID[dishId]
      const s = summarizeItems(list)
      const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date))
      return {
        ...dish,
        ...s,
        servings: list.length,
        ranOutCount: list.filter((i) => i.ranOut).length,
        plateRatePct: round1((s.plateWasteKg / Math.max(1, s.preparedKg - s.leftoverKg)) * 100),
        wasteRatePct: round1(s.wasteRate * 100),
        consumptionRatePct: round1(s.consumptionRate * 100),
        history: sorted.map((i) => ({ date: i.date, wasteRatePct: round1((i.wasteKg / i.preparedKg) * 100), wasteKg: i.wasteKg, preparedKg: i.preparedKg, consumedKg: i.consumedKg })),
      }
    })
    .sort((a, b) => b.wasteKg - a.wasteKg)
}

/** Son `n` servis gününü döndürür. */
export function lastDays(days, n) {
  return days.slice(Math.max(0, days.length - n))
}

/** a ile b arasındaki yüzde değişim. */
export function pctChange(current, previous) {
  if (!previous) return 0
  return ((current - previous) / previous) * 100
}

/** Hafta (satır) x gün (sütun) ısı haritası verisi. */
export function heatmap(days) {
  const groups = groupBy(days, (d) => weekStart(d.date))
  return Object.entries(groups).map(([start, list]) => {
    const dt = parseIso(start)
    const cells = [1, 2, 3, 4, 5].map((wd) => {
      const day = list.find((d) => d.weekday === wd)
      if (!day) return { weekday: wd, empty: true }
      const s = summarizeItems(day.items)
      return { weekday: wd, date: day.date, wasteKg: s.wasteKg, wasteRatePct: round1(s.wasteRate * 100), wasteCost: s.wasteCost }
    })
    return { week: start, label: `${dt.getUTCDate()} ${MONTHS_SHORT[dt.getUTCMonth()]}`, cells }
  })
}
