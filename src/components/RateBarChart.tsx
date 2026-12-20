import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Rectangle,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts'
import type { GroupRate } from '../aggregate'
import { formatCount, formatRate } from '../format'
import { CAN_HOVER, COLORS, barLabelStyle, categoryAxis, rateAxis } from './chartStyle'

interface Props {
  title: string
  subtitle: string
  data: GroupRate[]
  overallRate: number | null
  horizontal?: boolean
  highlight?: number | null // group code to emphasise, others are drawn lighter
  emptyMessage?: string
}

export default function RateBarChart({
  title,
  subtitle,
  data,
  overallRate,
  horizontal = false,
  highlight = null,
  emptyMessage = 'No appointments match the filters.',
}: Props) {
  const bars = data.filter((group) => group.rate !== null)
  const height = horizontal ? 56 + bars.length * 34 : 300
  const rateAxisProps = rateAxis(bars.map((group) => group.rate))

  return (
    <figure className="chart-card">
      <figcaption>
        <h3>{title}</h3>
        <p className="chart-subtitle">{subtitle}</p>
        {overallRate !== null && (
          <p className="chart-key">
            <span className="key-line" /> All appointments shown: {formatRate(overallRate)} missed
          </p>
        )}
        <p className="axis-caption">Missed appointment rate (% of appointments in each group)</p>
      </figcaption>

      {bars.length === 0 ? (
        <p className="empty">{emptyMessage}</p>
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <BarChart
            data={bars}
            layout={horizontal ? 'vertical' : 'horizontal'}
            margin={{ top: 20, right: horizontal ? 48 : 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid stroke={COLORS.grid} horizontal={!horizontal} vertical={horizontal} />
            {horizontal ? (
              <>
                <XAxis {...rateAxisProps} />
                <YAxis {...categoryAxis} dataKey="label" width={132} />
              </>
            ) : (
              <>
                <XAxis {...categoryAxis} dataKey="label" tick={<TwoLineTick />} height={36} />
                <YAxis {...rateAxisProps} width={40} />
              </>
            )}
            {CAN_HOVER && <Tooltip content={<RateTooltip />} cursor={{ fill: COLORS.hover }} isAnimationActive={false} />}
            {overallRate !== null &&
              (horizontal ? (
                <ReferenceLine x={overallRate} stroke={COLORS.textSecondary} strokeDasharray="4 4" />
              ) : (
                <ReferenceLine y={overallRate} stroke={COLORS.textSecondary} strokeDasharray="4 4" />
              ))}
            <Bar
              dataKey="rate"
              fill={COLORS.accent}
              maxBarSize={24}
              radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              isAnimationActive={false}
              shape={(props: BarShapeProps) => (
                <Rectangle
                  {...props}
                  fill={highlight === null || highlight === props.payload.code ? COLORS.accent : COLORS.accentLight}
                />
              )}
            >
              <LabelList
                dataKey="rate"
                position={horizontal ? 'right' : 'top'}
                formatter={(rate) => formatRate(rate as number)}
                style={barLabelStyle}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </figure>
  )
}

// "15-30 days" on two lines so the labels fit on phones
function TwoLineTick({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const [first, ...rest] = String(payload?.value ?? '').split(' ')
  return (
    <text x={x} y={y + 12} textAnchor="middle" fontSize={12} fill={COLORS.textSecondary}>
      <tspan x={x}>{first}</tspan>
      {rest.length > 0 && (
        <tspan x={x} dy={14}>
          {rest.join(' ')}
        </tspan>
      )}
    </text>
  )
}

interface TooltipProps {
  active?: boolean
  payload?: { payload: GroupRate }[]
}

function RateTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null
  const group = payload[0].payload
  return (
    <div className="tooltip">
      <strong>{formatRate(group.rate)} missed</strong>
      <div>{group.label}</div>
      <div className="tooltip-muted">
        {formatCount(group.missed)} of {formatCount(group.appointments)} appointments
      </div>
    </div>
  )
}
