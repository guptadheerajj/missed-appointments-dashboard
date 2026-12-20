import type { Appointment, Dataset } from '../data'
import { totals } from '../aggregate'
import { formatCount, formatRate } from '../format'

interface Props {
  rows: Appointment[]
  labels: Dataset['labels']
  total: number
}

export default function KeyNumbers({ rows, labels, total }: Props) {
  const all = totals(rows)
  const sameDayCode = labels.waitBand.indexOf('Same day')
  const sameDay = rows.filter((row) => row.waitBand === sameDayCode).length
  const withSms = rows.filter((row) => row.sms === 1).length
  const share = (n: number) => (all.appointments ? n / all.appointments : null)

  return (
    <section className="key-numbers" aria-label="Key numbers">
      <Tile
        label="Appointments"
        value={formatCount(all.appointments)}
        note={all.appointments === total ? 'booked appointments in the data' : `of ${formatCount(total)} in the data`}
      />
      <Tile
        label="Missed appointment rate"
        value={formatRate(all.rate)}
        note={`${formatCount(all.missed)} of ${formatCount(all.appointments)} appointments were missed`}
      />
      <Tile
        label="Booked for the same day"
        value={formatRate(share(sameDay))}
        note={`${formatCount(sameDay)} of ${formatCount(all.appointments)} appointments`}
      />
      <Tile
        label="Got an SMS reminder"
        value={formatRate(share(withSms))}
        note={`${formatCount(withSms)} of ${formatCount(all.appointments)} appointments`}
      />
    </section>
  )
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="tile">
      <div className="tile-label">{label}</div>
      <div className="tile-value">{value}</div>
      <div className="tile-note">{note}</div>
    </div>
  )
}
