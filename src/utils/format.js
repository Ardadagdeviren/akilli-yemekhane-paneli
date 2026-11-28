const nf0 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
const cur = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 })

export const fmtInt = (n) => nf0.format(n)
export const fmtKg = (n) => (Math.abs(n) >= 1000 ? `${nf1.format(n / 1000)} ton` : `${nf0.format(n)} kg`)
export const fmtTl = (n) => cur.format(n)
export const fmtTlShort = (n) => {
  if (Math.abs(n) >= 1_000_000) return `₺${nf1.format(n / 1_000_000)} Mn`
  if (Math.abs(n) >= 1000) return `₺${nf1.format(n / 1000)} B`
  return `₺${nf0.format(n)}`
}
export const fmtPct = (ratio) => `%${nf1.format(ratio * 100)}`
export const fmtPctValue = (pct) => `%${nf1.format(pct)}`
export const fmtSigned = (pct) => `${pct > 0 ? '+' : ''}${nf1.format(pct)}%`

const LONG = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'UTC' })
const SHORT = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
export const fmtDateLong = (iso) => LONG.format(new Date(`${iso}T00:00:00Z`))
export const fmtDateShort = (iso) => SHORT.format(new Date(`${iso}T00:00:00Z`))

/** İsraf oranına göre durum seviyesi. */
export function wasteLevel(pct) {
  if (pct >= 30) return { tone: 'critical', label: 'Kritik' }
  if (pct >= 20) return { tone: 'warning', label: 'Yüksek' }
  if (pct >= 12) return { tone: 'info', label: 'Orta' }
  return { tone: 'good', label: 'İyi' }
}
