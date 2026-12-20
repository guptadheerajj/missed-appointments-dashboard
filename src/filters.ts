import type { Appointment, Dataset } from './data'

export interface Filters {
  gender: number | null // null = all
  ageGroup: number | null
  sms: number | null
  from: string // appointment date, YYYY-MM-DD
  to: string
}

export function noFilters(labels: Dataset['labels']): Filters {
  return {
    gender: null,
    ageGroup: null,
    sms: null,
    from: labels.date[0],
    to: labels.date[labels.date.length - 1],
  }
}

export function applyFilters(rows: Appointment[], filters: Filters, labels: Dataset['labels']): Appointment[] {
  // ISO dates compare correctly as strings
  const dateInRange = labels.date.map((date) => date >= filters.from && date <= filters.to)

  return rows.filter(
    (row) =>
      (filters.gender === null || row.gender === filters.gender) &&
      (filters.ageGroup === null || row.ageGroup === filters.ageGroup) &&
      (filters.sms === null || row.sms === filters.sms) &&
      dateInRange[row.date],
  )
}
