import { useEffect, useMemo, useState } from 'react'
import { loadDataset, type Dataset } from './data'
import { groupRates, pivot, totals } from './aggregate'
import { formatCount, formatDate, formatRate } from './format'
import KeyNumbers from './components/KeyNumbers'
import RateBarChart from './components/RateBarChart'
import SmsChart from './components/SmsChart'

// smaller neighbourhoods have too few appointments for a reliable rate
const MIN_NEIGHBOURHOOD_APPOINTMENTS = 1000

export default function App() {
  const [dataset, setDataset] = useState<Dataset | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadDataset().then(setDataset, (e: Error) => setError(e.message))
  }, [])

  if (error) return <main className="page"><p>Sorry, the data could not be loaded: {error}</p></main>
  if (!dataset) return <main className="page"><p>Loading data…</p></main>
  return <Dashboard dataset={dataset} />
}

function Dashboard({ dataset }: { dataset: Dataset }) {
  const { meta, labels, rows: allRows } = dataset

  // from the full data, not affected by filters
  const fixed = useMemo(() => {
    const smsBands = pivot(allRows, 'waitBand', 'sms', labels)
      .map((row, code) => ({ code, withSms: row.cells[1].appointments }))
      .filter((band) => band.withSms > 0)
      .map((band) => band.code)
    const bigNeighbourhoods = groupRates(allRows, 'neighbourhood', labels)
      .filter((group) => group.appointments >= MIN_NEIGHBOURHOOD_APPOINTMENTS)
      .map((group) => group.code)
    return { overall: totals(allRows), smsBands, bigNeighbourhoods: new Set(bigNeighbourhoods) }
  }, [allRows, labels])

  const rows = allRows

  const overallRate = totals(rows).rate
  const topNeighbourhoods = groupRates(rows, 'neighbourhood', labels)
    .filter((group) => fixed.bigNeighbourhoods.has(group.code) && group.rate !== null)
    .sort((a, b) => b.rate! - a.rate!)
    .slice(0, 10)

  const [firstDate, lastDate] = meta.appointmentDateRange

  return (
    <main className="page">
      <header className="page-header">
        <h1>Missed medical appointments in Vitória, Brazil</h1>
        <p className="summary">
          {formatRate(fixed.overall.rate)} of booked appointments were missed: {formatCount(fixed.overall.missed)} of{' '}
          {formatCount(fixed.overall.appointments)} appointments at public clinics between {formatDate(firstDate)} and{' '}
          {formatDate(lastDate)}.
        </p>
        <p className="definition">
          A missed appointment means the patient had a booked appointment but did not come.
        </p>
      </header>

      <KeyNumbers rows={rows} labels={labels} />

      <section className="charts">
        <RateBarChart
          title="Missed appointment rate by age group"
          subtitle="Patient age in years"
          data={groupRates(rows, 'ageGroup', labels)}
          overallRate={overallRate}
        />
        <SmsChart rows={rows} labels={labels} bands={fixed.smsBands} />
        <RateBarChart
          title="Missed appointment rate by waiting time"
          subtitle="Days between booking and the appointment"
          data={groupRates(rows, 'waitBand', labels)}
          overallRate={overallRate}
        />
        <RateBarChart
          title="Neighbourhoods with the highest missed appointment rate"
          subtitle={`Top 10 of the ${fixed.bigNeighbourhoods.size} neighbourhoods with at least ${formatCount(MIN_NEIGHBOURHOOD_APPOINTMENTS)} appointments`}
          data={topNeighbourhoods}
          overallRate={overallRate}
          horizontal
        />
      </section>
    </main>
  )
}
