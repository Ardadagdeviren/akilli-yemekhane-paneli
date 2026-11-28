// Grafiklerde ortak kullanılan renk rolleri ve eksen ayarları.
export const COLORS = {
  consumed: '#2a78d6',
  waste: '#eb6834',
  plate: '#eb6834',
  leftover: '#eda100',
  saving: '#1baf7a',
  muted: '#a3a9b6',
  ink: '#334155',
  grid: '#e7e9ee',
  previous: '#b7d3f6',
}

export const AXIS = {
  tick: { fill: '#64748b', fontSize: 11 },
  axisLine: false,
  tickLine: false,
}

export const GRID = { stroke: COLORS.grid, vertical: false }

// Tek tonlu sıralı ramp (ısı haritası için): açık -> koyu turuncu
export const HEAT_RAMP = ['#fdecd9', '#fbd2ad', '#f6b07a', '#f08a4b', '#e2642a', '#c24a18', '#92360f']

export function heatColor(value, min, max) {
  const t = max === min ? 0 : (value - min) / (max - min)
  return HEAT_RAMP[Math.min(HEAT_RAMP.length - 1, Math.floor(t * HEAT_RAMP.length))]
}
