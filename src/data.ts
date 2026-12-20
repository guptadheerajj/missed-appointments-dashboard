// each value is an index into labels[field]
export type Field = 'date' | 'gender' | 'ageGroup' | 'sms' | 'waitBand' | 'weekday' | 'neighbourhood'

export type Appointment = Record<Field, number> & {
  missed: number // 1 = missed
}

export interface CleaningSummary {
  startRows: number
  removedNegativeAge: number
  removedAppointmentBeforeBooking: number
  finalRows: number
  handicapRecoded: number
  agesOver100: number
  missedAppointments: number
  patients: number
}

export interface Dataset {
  meta: {
    source: string
    sourceUrl: string
    appointmentDateRange: [string, string]
    cleaning: CleaningSummary
  }
  labels: Record<Field, string[]>
  rows: Appointment[]
}

// must match ROW_FIELDS in scripts/clean_data.py
const FIELDS = ['date', 'gender', 'ageGroup', 'sms', 'waitBand', 'weekday', 'neighbourhood', 'missed']

export async function loadDataset(): Promise<Dataset> {
  const response = await fetch('/data/appointments.json')
  if (!response.ok) throw new Error(`Could not load data (HTTP ${response.status})`)
  return decodeDataset(await response.json())
}

export function decodeDataset(raw: {
  meta: Dataset['meta']
  fields: string[]
  labels: Record<Field, string[]>
  rows: number[][]
}): Dataset {
  if (raw.fields.join() !== FIELDS.join()) {
    throw new Error(`Unexpected field order in data file: ${raw.fields.join(', ')}`)
  }

  const rows = raw.rows.map(([date, gender, ageGroup, sms, waitBand, weekday, neighbourhood, missed]) => ({
    date, gender, ageGroup, sms, waitBand, weekday, neighbourhood, missed,
  }))

  const labels = { ...raw.labels, neighbourhood: raw.labels.neighbourhood.map(titleCase) }
  return { meta: raw.meta, labels, rows }
}

// "JARDIM DA PENHA" -> "Jardim da Penha"
const SMALL_WORDS = new Set(['DA', 'DAS', 'DE', 'DO', 'DOS', 'E'])

function titleCase(name: string): string {
  return name
    .split(' ')
    .map((word, i) =>
      i > 0 && SMALL_WORDS.has(word) ? word.toLowerCase() : word.charAt(0) + word.slice(1).toLowerCase(),
    )
    .join(' ')
    // "D´arc" -> "D´Arc"
    .replace(/([´'])(\p{L})/gu, (_, mark: string, letter: string) => mark + letter.toUpperCase())
}
