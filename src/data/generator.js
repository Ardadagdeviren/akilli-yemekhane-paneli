// Deterministik (seed'li) örnek veri üreticisi.
// Kamera tabanlı tepsi analizinin üreteceği günlük kayıtları simüle eder.
import { DISHES, MENU_SLOTS } from './dishes.js'

export const DATA_START = '2026-09-28'
export const DATA_END = '2026-11-27'
export const PILOT_START = '2026-11-09'
const HOLIDAYS = new Set(['2026-10-29']) // Cumhuriyet Bayramı

const MS_PER_DAY = 86_400_000
const MAX_PILOT_REDUCTION = 0.3
const WEEKLY_PILOT_GAIN = 0.1
const PLATE_SCALE = 0.82

// Haftanın günü etkileri (1=Pzt ... 5=Cum)
const DOW_DINERS = { 1: 1.02, 2: 1.06, 3: 1.04, 4: 0.99, 5: 0.84 }
const DOW_WASTE = { 1: 1.1, 2: 0.94, 3: 0.96, 4: 1.0, 5: 1.3 }

function createRng(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round1 = (n) => Math.round(n * 10) / 10
const jitter = (rng, spread) => 1 + (rng() * 2 - 1) * spread

export function toIso(date) {
  return date.toISOString().slice(0, 10)
}

export function parseIso(iso) {
  return new Date(`${iso}T00:00:00Z`)
}

function serviceDates() {
  const dates = []
  const end = parseIso(DATA_END).getTime()
  for (let t = parseIso(DATA_START).getTime(); t <= end; t += MS_PER_DAY) {
    const d = new Date(t)
    const dow = d.getUTCDay()
    const iso = toIso(d)
    if (dow >= 1 && dow <= 5 && !HOLIDAYS.has(iso)) dates.push(iso)
  }
  return dates
}

function pilotFactor(iso) {
  const diff = (parseIso(iso) - parseIso(PILOT_START)) / MS_PER_DAY
  if (diff < 0) return 1
  return 1 - Math.min(MAX_PILOT_REDUCTION, ((diff + 1) / 7) * WEEKLY_PILOT_GAIN)
}

function pickMenu(rng, previous) {
  return MENU_SLOTS.map((slot) => {
    const pool = DISHES.filter((d) => slot.categories.includes(d.category) && !previous.includes(d.id))
    return pool[Math.floor(rng() * pool.length)].id
  })
}

function simulateItem(rng, dish, { plannedDiners, actualDiners, wasteFactor, pilot }) {
  const portionKg = dish.portionG / 1000
  const overproduction = 1 + (dish.prodBias - 1) * pilot
  const preparedKg = plannedDiners * dish.demand * portionKg * overproduction * jitter(rng, 0.03)
  const demandKg = actualDiners * dish.demand * portionKg * jitter(rng, 0.06)
  const servedKg = Math.min(preparedKg, demandKg)
  const plateRate = Math.min(0.6, dish.plateWaste * PLATE_SCALE * wasteFactor * (0.5 + 0.5 * pilot) * jitter(rng, 0.18))
  const plateWasteKg = servedKg * plateRate
  const leftoverKg = preparedKg - servedKg
  const wasteKg = plateWasteKg + leftoverKg
  return {
    dishId: dish.id,
    category: dish.category,
    preparedKg: round1(preparedKg),
    servedKg: round1(servedKg),
    consumedKg: round1(servedKg - plateWasteKg),
    plateWasteKg: round1(plateWasteKg),
    leftoverKg: round1(leftoverKg),
    wasteKg: round1(wasteKg),
    wasteCost: Math.round(wasteKg * dish.costPerKg),
    preparedCost: Math.round(preparedKg * dish.costPerKg),
    portions: Math.round(servedKg / portionKg),
    ranOut: demandKg >= preparedKg,
  }
}

/**
 * Bir yemekhane için tüm servis günlerinin kayıtlarını üretir.
 * @param {{ seed: number, baseDiners: number }} cafeteria
 */
export function generateDays(cafeteria) {
  const rng = createRng(cafeteria.seed)
  let previousMenu = []
  return serviceDates().map((iso) => {
    const dow = parseIso(iso).getUTCDay()
    const pilot = pilotFactor(iso)
    // Pilot öncesi: sabit tahmin. Pilot sonrası: sistem gün bazlı tahmine kademeli geçer.
    const progress = (1 - pilot) / MAX_PILOT_REDUCTION
    const naivePlan = cafeteria.baseDiners * 1.02
    const smartPlan = cafeteria.baseDiners * DOW_DINERS[dow] * 1.01
    const plannedDiners = Math.round(naivePlan + (smartPlan - naivePlan) * progress)
    const actualDiners = Math.round(cafeteria.baseDiners * DOW_DINERS[dow] * jitter(rng, 0.05))
    const wasteFactor = DOW_WASTE[dow] * jitter(rng, 0.08)
    const menu = pickMenu(rng, previousMenu)
    previousMenu = menu
    const items = menu.map((id) =>
      simulateItem(rng, DISHES.find((d) => d.id === id), { plannedDiners, actualDiners, wasteFactor, pilot }),
    )
    return {
      date: iso,
      weekday: dow,
      isPilot: iso >= PILOT_START,
      diners: actualDiners,
      trays: Math.round(actualDiners * 0.965),
      items,
    }
  })
}
