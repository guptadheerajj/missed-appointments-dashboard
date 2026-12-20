// false on phones and tablets: a touch there would open the tooltip and leave it stuck while scrolling
export const CAN_HOVER = window.matchMedia('(hover: hover)').matches

export const COLORS = {
  accent: '#2a78d6',
  accentLight: '#9ec5f4',
  comparison: '#898781', // "no SMS" bars
  textPrimary: '#0b0b0b',
  textSecondary: '#52514e',
  textMuted: '#898781',
  grid: '#e1e0d9',
  axis: '#c3c2b7',
  hover: 'rgba(11, 11, 11, 0.04)',
}

// 0% up to the next 10% above the highest rate (+3% room for bar labels)
export function rateAxis(rates: (number | null)[]) {
  const highest = Math.max(0, ...rates.map((rate) => rate ?? 0))
  const tenths = Math.ceil((highest + 0.03) * 10)
  const ticks = Array.from({ length: tenths + 1 }, (_, i) => i / 10)
  return {
    type: 'number' as const,
    domain: [0, tenths / 10],
    ticks,
    tickFormatter: (rate: number) => `${Math.round(rate * 100)}%`,
    tick: { fontSize: 12, fill: COLORS.textMuted },
    tickLine: false,
    axisLine: false,
  }
}

export const categoryAxis = {
  type: 'category' as const,
  tick: { fontSize: 12, fill: COLORS.textSecondary },
  tickLine: false,
  axisLine: { stroke: COLORS.axis },
  interval: 0,
}

export const barLabelStyle = { fontSize: 12, fill: COLORS.textPrimary }
