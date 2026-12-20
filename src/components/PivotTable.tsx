import { memo, useState } from 'react'
import type { Appointment, Dataset, Field } from '../data'
import { groupRates, pivot, totals, type Totals } from '../aggregate'
import { formatCount, formatRate } from '../format'

const FIELD_NAMES: Partial<Record<Field, string>> = {
  gender: 'Gender',
  ageGroup: 'Age group',
  sms: 'SMS reminder',
  waitBand: 'Waiting time',
  weekday: 'Weekday',
  neighbourhood: 'Neighbourhood',
}

const ROW_FIELDS: Field[] = ['gender', 'ageGroup', 'sms', 'waitBand', 'weekday', 'neighbourhood']
// about 80 neighbourhoods is too many for columns
const COLUMN_FIELDS: Field[] = ['gender', 'ageGroup', 'sms', 'waitBand', 'weekday']

type Value = 'count' | 'rate'

const VALUE_NAMES: Record<Value, string> = {
  count: 'Number of appointments',
  rate: 'Missed appointment rate (% of appointments in each cell)',
}

// rates from fewer appointments than this are shown in grey and not shaded
const SMALL_GROUP = 100

interface Props {
  rows: Appointment[]
  labels: Dataset['labels']
}

function PivotTable({ rows, labels }: Props) {
  const [rowField, setRowField] = useState<Field>('waitBand')
  const [colField, setColField] = useState<Field>('sms')
  const [value, setValue] = useState<Value>('rate')

  // picking the field already used on the other axis swaps the two
  const changeRowField = (field: Field) => {
    if (field === colField) setColField(COLUMN_FIELDS.includes(rowField) ? rowField : COLUMN_FIELDS.find((f) => f !== field)!)
    setRowField(field)
  }
  const changeColField = (field: Field) => {
    if (field === rowField) setRowField(colField)
    setColField(field)
  }

  const columns = groupRates(rows, colField, labels).filter((col) => col.appointments > 0)
  const tableRows = pivot(rows, rowField, colField, labels)
    .map((row) => ({ ...row, cells: columns.map((col) => row.cells[col.code]) }))
    .filter((row) => row.total.appointments > 0)
  if (rowField === 'neighbourhood') tableRows.sort((a, b) => a.label.localeCompare(b.label, 'pt'))
  const all = totals(rows)

  const isSmall = (t: Totals) => value === 'rate' && t.appointments > 0 && t.appointments < SMALL_GROUP
  const show = (t: Totals) => (value === 'count' ? formatCount(t.appointments) : formatRate(t.rate))
  const number = (t: Totals) => (value === 'count' ? t.appointments : t.rate)

  const shaded = tableRows.flatMap((row) => row.cells).filter((c) => c.appointments > 0 && !isSmall(c))
  const min = Math.min(...shaded.map((c) => number(c)!))
  const max = Math.max(...shaded.map((c) => number(c)!))
  const shade = (t: Totals) => {
    if (!t.appointments || isSmall(t)) return undefined
    const k = max > min ? (number(t)! - min) / (max - min) : 0
    return `rgba(42, 120, 214, ${(0.06 + 0.34 * k).toFixed(2)})`
  }
  const hasSmall = [...tableRows.flatMap((row) => [...row.cells, row.total]), ...columns].some(isSmall)
  const tooltip = (rowLabel: string, colLabel: string, t: Totals) =>
    `${rowLabel}, ${colLabel}: ${formatCount(t.missed)} of ${formatCount(t.appointments)} appointments missed (${formatRate(t.rate)})`

  function downloadCsv() {
    const csvValue = (t: Totals) =>
      value === 'count' ? String(t.appointments) : t.rate === null ? '' : `${(t.rate * 100).toFixed(1)}%`
    const lines = [
      [`${FIELD_NAMES[rowField]} / ${FIELD_NAMES[colField]}`, ...columns.map((col) => col.label), 'All'],
      ...tableRows.map((row) => [row.label, ...row.cells.map(csvValue), csvValue(row.total)]),
      ['All', ...columns.map(csvValue), csvValue(all)],
    ]
    const csv = lines.map((line) => line.map(csvCell).join(',')).join('\r\n')
    // BOM so Excel reads the accents in neighbourhood names correctly
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${value === 'rate' ? 'missed-appointment-rate' : 'appointments'}-by-${slug(rowField)}-and-${slug(colField)}.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url))
  }

  return (
    <section className="pivot-section" aria-labelledby="pivot-heading">
      <h2 id="pivot-heading">Pivot table</h2>
      <p className="section-intro">Pick what to show in the rows and columns. The filters above also apply here.</p>

      <div className="pivot-controls">
        <FieldSelect id="pivot-rows" label="Rows" fields={ROW_FIELDS} value={rowField} onChange={changeRowField} />
        <FieldSelect id="pivot-columns" label="Columns" fields={COLUMN_FIELDS} value={colField} onChange={changeColField} />
        <div className="filter">
          <label htmlFor="pivot-value">Show</label>
          <select id="pivot-value" value={value} onChange={(e) => setValue(e.target.value as Value)}>
            <option value="rate">Missed appointment rate</option>
            <option value="count">Number of appointments</option>
          </select>
        </div>
        <button type="button" className="download" onClick={downloadCsv}>
          Download CSV
        </button>
      </div>

      <div className="pivot-scroll">
        <table className="pivot">
          <caption>{VALUE_NAMES[value]}</caption>
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className="corner">
                {FIELD_NAMES[rowField]}
              </th>
              <th scope="colgroup" colSpan={columns.length} className="col-field">
                {FIELD_NAMES[colField]}
              </th>
              <th scope="col" rowSpan={2} className="total">
                All
              </th>
            </tr>
            <tr>
              {columns.map((col) => (
                <th key={col.code} scope="col">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableRows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {row.cells.map((cell, i) => (
                  <td
                    key={columns[i].code}
                    className={isSmall(cell) ? 'small-group' : undefined}
                    style={{ background: shade(cell) }}
                    title={tooltip(row.label, columns[i].label, cell)}
                  >
                    {show(cell)}
                  </td>
                ))}
                <td className={`total${isSmall(row.total) ? ' small-group' : ''}`} title={tooltip(row.label, 'all', row.total)}>
                  {show(row.total)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">All</th>
              {columns.map((col) => (
                <td key={col.code} className={`total${isSmall(col) ? ' small-group' : ''}`} title={tooltip('All', col.label, col)}>
                  {show(col)}
                </td>
              ))}
              <td className="total" title={tooltip('All', 'all', all)}>
                {show(all)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      {hasSmall && (
        <p className="pivot-footnote">Grey rates come from fewer than {SMALL_GROUP} appointments, so they are less reliable.</p>
      )}
    </section>
  )
}

export default memo(PivotTable)

interface FieldSelectProps {
  id: string
  label: string
  fields: Field[]
  value: Field
  onChange: (field: Field) => void
}

function FieldSelect({ id, label, fields, value, onChange }: FieldSelectProps) {
  return (
    <div className="filter">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as Field)}>
        {fields.map((field) => (
          <option key={field} value={field}>
            {FIELD_NAMES[field]}
          </option>
        ))}
      </select>
    </div>
  )
}

function csvCell(text: string): string {
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function slug(field: Field): string {
  return FIELD_NAMES[field]!.toLowerCase().replace(/ /g, '-')
}
