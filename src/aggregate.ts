import type { Appointment, Dataset, Field } from './data'

export interface Totals {
  appointments: number
  missed: number
  rate: number | null // null when there are no appointments
}

export interface GroupRate extends Totals {
  code: number
  label: string
}

export interface PivotRow {
  label: string
  cells: GroupRate[]
  total: Totals
}

export function totals(rows: Appointment[]): Totals {
  let missed = 0
  for (const row of rows) missed += row.missed
  return { appointments: rows.length, missed, rate: rows.length ? missed / rows.length : null }
}

export function groupRates(rows: Appointment[], field: Field, labels: Dataset['labels']): GroupRate[] {
  const groupLabels = labels[field]
  const appointments = new Array<number>(groupLabels.length).fill(0)
  const missed = new Array<number>(groupLabels.length).fill(0)

  for (const row of rows) {
    appointments[row[field]] += 1
    missed[row[field]] += row.missed
  }

  return groupLabels.map((label, code) => ({
    code,
    label,
    appointments: appointments[code],
    missed: missed[code],
    rate: appointments[code] ? missed[code] / appointments[code] : null,
  }))
}

// split rows by rowField, then group each part by colField
export function pivot(
  rows: Appointment[],
  rowField: Field,
  colField: Field,
  labels: Dataset['labels'],
): PivotRow[] {
  const parts: Appointment[][] = labels[rowField].map(() => [])
  for (const row of rows) parts[row[rowField]].push(row)

  return labels[rowField].map((label, code) => ({
    label,
    cells: groupRates(parts[code], colField, labels),
    total: totals(parts[code]),
  }))
}
