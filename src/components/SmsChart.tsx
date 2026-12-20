// SMS only went to appointments booked 3+ days ahead, so compare within each waiting band
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Appointment, Dataset } from '../data'
import { pivot } from '../aggregate'
import { formatCount, formatRate } from '../format'
import { CAN_HOVER, COLORS, barLabelStyle, categoryAxis, rateAxis } from './chartStyle'

interface Props {
  rows: Appointment[]
  labels: Dataset['labels']
  bands: number[] // waitBand codes that had reminders
}

interface BandRow {
  band: string
  without: number | null
  with: number | null
  withoutCount: number
  withCount: number
}

export default function SmsChart({ rows, labels, bands }: Props) {
  // cells[0] = no SMS, cells[1] = SMS
  const table = pivot(rows, 'waitBand', 'sms', labels)
  const data: BandRow[] = bands.map((code) => ({
    band: table[code].label,
    without: table[code].cells[0].rate,
    with: table[code].cells[1].rate,
    withoutCount: table[code].cells[0].appointments,
    withCount: table[code].cells[1].appointments,
  }))
  const hasData = data.some((d) => d.without !== null || d.with !== null)

  return (
    <figure className="chart-card">
      <figcaption>
        <h3>With the same wait, people with an SMS reminder missed fewer appointments</h3>
        <p className="chart-subtitle">
          Reminders were only sent for appointments 3 or more days away. Each pair of bars compares people who waited
          the same time.
        </p>
        <p className="chart-key">
          <span className="key-swatch" style={{ background: COLORS.comparison }} /> No SMS reminder
          <span className="key-swatch" style={{ background: COLORS.accent }} /> SMS reminder
        </p>
        <p className="axis-caption">Missed appointment rate (% of appointments in each group)</p>
      </figcaption>

      {!hasData ? (
        <p className="empty">No appointments match the filters.</p>
      ) : (
        <ResponsiveContainer width="100%" height={40 + data.length * 72}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }} barGap={2}>
            <CartesianGrid stroke={COLORS.grid} horizontal={false} />
            <XAxis {...rateAxis(data.flatMap((d) => [d.without, d.with]))} />
            <YAxis {...categoryAxis} dataKey="band" width={80} />
            {CAN_HOVER && <Tooltip content={<SmsTooltip />} cursor={{ fill: COLORS.hover }} isAnimationActive={false} />}
            <Bar dataKey="without" fill={COLORS.comparison} maxBarSize={24} radius={[0, 4, 4, 0]} isAnimationActive={false}>
              <LabelList dataKey="without" position="right" formatter={(r) => (r == null ? '' : formatRate(r as number))} style={barLabelStyle} />
            </Bar>
            <Bar dataKey="with" fill={COLORS.accent} maxBarSize={24} radius={[0, 4, 4, 0]} isAnimationActive={false}>
              <LabelList dataKey="with" position="right" formatter={(r) => (r == null ? '' : formatRate(r as number))} style={barLabelStyle} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </figure>
  )
}

interface TooltipProps {
  active?: boolean
  payload?: { payload: BandRow }[]
}

function SmsTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="tooltip">
      <div>Booked {d.band} ahead</div>
      <div>
        <span className="key-swatch" style={{ background: COLORS.comparison }} />
        <strong>{formatRate(d.without)}</strong> missed without SMS{' '}
        <span className="tooltip-muted">({formatCount(d.withoutCount)} appointments)</span>
      </div>
      <div>
        <span className="key-swatch" style={{ background: COLORS.accent }} />
        <strong>{formatRate(d.with)}</strong> missed with SMS{' '}
        <span className="tooltip-muted">({formatCount(d.withCount)} appointments)</span>
      </div>
    </div>
  )
}
