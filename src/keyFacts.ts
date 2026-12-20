import type { Appointment, Dataset } from './data'
import { groupRates, pivot, totals } from './aggregate'

// numbers quoted in the headline and the key finding, from the full data
export function keyFacts(rows: Appointment[], labels: Dataset['labels']) {
  const waits = groupRates(rows, 'waitBand', labels)
  // SMS reminders only went to some waiting bands (3+ days); cells[0] = no SMS, cells[1] = SMS
  const smsBands = pivot(rows, 'waitBand', 'sms', labels)
    .map((band, code) => ({ ...band, code }))
    .filter((band) => band.cells[1].appointments > 0)
  const longestSmsBand = smsBands[smsBands.length - 1]

  return {
    overall: totals(rows),
    sameDay: waits[0],
    longestWait: waits[waits.length - 1],
    smsBandCodes: smsBands.map((band) => band.code),
    bookedAhead: smsBands.reduce((n, band) => n + band.total.appointments, 0),
    withoutSms: smsBands.reduce((n, band) => n + band.cells[0].appointments, 0),
    longWaitWithoutSms: longestSmsBand.cells[0].rate,
    longWaitWithSms: longestSmsBand.cells[1].rate,
  }
}

export type KeyFacts = ReturnType<typeof keyFacts>
