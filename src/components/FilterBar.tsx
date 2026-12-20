import type { Dataset } from '../data'
import { noFilters, type Filters } from '../filters'
import { formatCount } from '../format'

interface Props {
  filters: Filters
  labels: Dataset['labels']
  onChange: (filters: Filters) => void
  shown: number
  total: number
}

export default function FilterBar({ filters, labels, onChange, shown, total }: Props) {
  const defaults = noFilters(labels)
  const isFiltered = JSON.stringify(filters) !== JSON.stringify(defaults)
  const update = (change: Partial<Filters>) => onChange({ ...filters, ...change })

  return (
    <search className="filters">
      <Select id="filter-gender" label="Gender" options={labels.gender} value={filters.gender} onChange={(gender) => update({ gender })} />
      <Select id="filter-age" label="Age group" options={labels.ageGroup} value={filters.ageGroup} onChange={(ageGroup) => update({ ageGroup })} />
      <Select id="filter-sms" label="SMS reminder" options={labels.sms} value={filters.sms} onChange={(sms) => update({ sms })} />

      <div className="filter">
        <label htmlFor="filter-from">Appointments from</label>
        <input
          id="filter-from"
          type="date"
          value={filters.from}
          min={defaults.from}
          max={filters.to}
          onChange={(e) => update({ from: e.target.value || defaults.from })}
        />
      </div>
      <div className="filter">
        <label htmlFor="filter-to">To</label>
        <input
          id="filter-to"
          type="date"
          value={filters.to}
          min={filters.from}
          max={defaults.to}
          onChange={(e) => update({ to: e.target.value || defaults.to })}
        />
      </div>

      <div className="filter-status">
        <p role="status">
          Showing {formatCount(shown)} of {formatCount(total)} appointments
        </p>
        {isFiltered && (
          <button type="button" className="reset" onClick={() => onChange(defaults)}>
            Reset filters
          </button>
        )}
      </div>
    </search>
  )
}

interface SelectProps {
  id: string
  label: string
  options: string[]
  value: number | null
  onChange: (value: number | null) => void
}

function Select({ id, label, options, value, onChange }: SelectProps) {
  return (
    <div className="filter">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      >
        <option value="">All</option>
        {options.map((option, code) => (
          <option key={option} value={code}>
            {option}
          </option>
        ))}
      </select>
    </div>
  )
}
