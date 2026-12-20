import { memo, useDeferredValue, useEffect, useMemo, useState } from "react";
import { loadDataset, type Appointment, type Dataset } from "./data";
import { groupRates, totals } from "./aggregate";
import { applyFilters, noFilters, type Filters } from "./filters";
import { formatCount, formatDate, formatRate } from "./format";
import { keyFacts, type KeyFacts } from "./keyFacts";
import AboutData from "./components/AboutData";
import FilterBar from "./components/FilterBar";
import KeyFinding from "./components/KeyFinding";
import KeyNumbers from "./components/KeyNumbers";
import PivotTable from "./components/PivotTable";
import RateBarChart from "./components/RateBarChart";
import SmsChart from "./components/SmsChart";

// smaller neighbourhoods have too few appointments for a reliable rate
const MIN_NEIGHBOURHOOD_APPOINTMENTS = 1000;
const MIN_FILTERED_NEIGHBOURHOOD_APPOINTMENTS = 200;

export default function App() {
	const [dataset, setDataset] = useState<Dataset | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		loadDataset().then(setDataset, (e: Error) => setError(e.message));
	}, []);

	if (error)
		return (
			<main className="page">
				<p>Sorry, the data could not be loaded: {error}</p>
			</main>
		);
	if (!dataset)
		return (
			<main className="page">
				<p>Loading data…</p>
			</main>
		);
	return <Dashboard dataset={dataset} />;
}

interface Fixed {
	facts: KeyFacts;
	bigNeighbourhoods: Set<number>;
}

function Dashboard({ dataset }: { dataset: Dataset }) {
	const { meta, labels, rows: allRows } = dataset;

	// from the full data, not affected by filters
	const fixed: Fixed = useMemo(() => {
		const bigNeighbourhoods = groupRates(allRows, "neighbourhood", labels)
			.filter((group) => group.appointments >= MIN_NEIGHBOURHOOD_APPOINTMENTS)
			.map((group) => group.code);
		return {
			facts: keyFacts(allRows, labels),
			bigNeighbourhoods: new Set(bigNeighbourhoods),
		};
	}, [allRows, labels]);
	const { facts } = fixed;

	const [filters, setFilters] = useState(() => noFilters(labels));
	// buttons update at once; the charts catch up a moment later and are dimmed meanwhile
	const shownFilters = useDeferredValue(filters);
	const updating = filters !== shownFilters;
	const rows = useMemo(
		() => applyFilters(allRows, shownFilters, labels),
		[allRows, shownFilters, labels],
	);

	const [firstDate, lastDate] = meta.appointmentDateRange;

	return (
		<main className="page">
			<header className="page-header">
				<h1>Missed medical appointments in Vitória, Brazil</h1>
				<p className="summary">
					The longer people wait for an appointment, the more likely they are to
					miss it. Only {formatRate(facts.sameDay.rate)} of same-day
					appointments were missed, compared with{" "}
					{formatRate(facts.longestWait.rate)} when people booked more than 30
					days ahead.
				</p>
				<p className="definition">
					Based on {formatCount(facts.overall.appointments)} appointments at
					public clinics from {formatDate(firstDate)} to {formatDate(lastDate)}.
					A missed appointment means the patient had a booked appointment but
					did not come.
				</p>
			</header>

			<div className={updating ? "updating" : undefined}>
				<KeyNumbers rows={rows} labels={labels} total={allRows.length} />
			</div>

			<FilterBar
				filters={filters}
				labels={labels}
				onChange={setFilters}
				shown={rows.length}
				total={allRows.length}
			/>

			<div className={updating ? "updating" : undefined}>
				<Charts
					allRows={allRows}
					rows={rows}
					filters={shownFilters}
					labels={labels}
					fixed={fixed}
				/>
				<PivotTable rows={rows} labels={labels} />
			</div>

			<KeyFinding facts={facts} />
			<AboutData meta={meta} />

			<footer className="page-footer">
				<span>Made by Dheeraj Gupta</span>
				<a
					href="https://www.linkedin.com/in/guptadheerajj"
					target="_blank"
					rel="noreferrer noopener"
				>
					LinkedIn
				</a>
				<a
					href="https://github.com/guptadheerajj"
					target="_blank"
					rel="noreferrer noopener"
				>
					GitHub
				</a>
				<a
					href="https://github.com/guptadheerajj/missed-appointments-dashboard"
					target="_blank"
					rel="noreferrer noopener"
				>
					Source code
				</a>
				<a
					href="mailto:guptadheeraj150104@gmail.com"
					target="_blank"
					rel="noreferrer noopener"
				>
					guptadheeraj150104@gmail.com
				</a>
			</footer>
		</main>
	);
}

interface ChartsProps {
	allRows: Appointment[];
	rows: Appointment[];
	filters: Filters;
	labels: Dataset["labels"];
	fixed: Fixed;
}

const Charts = memo(function Charts({
	allRows,
	rows,
	filters,
	labels,
	fixed,
}: ChartsProps) {
	// a chart split by a field ignores the filter on that field, otherwise it would show one bar
	const rowsAllAges = applyFilters(
		allRows,
		{ ...filters, ageGroup: null },
		labels,
	);
	const rowsAllSms = applyFilters(allRows, { ...filters, sms: null }, labels);

	const overallRate = totals(rows).rate;
	const rankedNeighbourhoods = groupRates(rows, "neighbourhood", labels).filter(
		(group) =>
			fixed.bigNeighbourhoods.has(group.code) &&
			group.appointments >= MIN_FILTERED_NEIGHBOURHOOD_APPOINTMENTS,
	);
	const topNeighbourhoods = rankedNeighbourhoods
		.sort((a, b) => b.rate! - a.rate!)
		.slice(0, 10);

	return (
		<section className="charts">
			<RateBarChart
				title="The longer patients wait, the more appointments they miss"
				subtitle="Days between booking and the appointment"
				data={groupRates(rows, "waitBand", labels)}
				overallRate={overallRate}
			/>
			<SmsChart
				rows={rowsAllSms}
				labels={labels}
				bands={fixed.facts.smsBandCodes}
			/>
			<RateBarChart
				title="Missed appointment rate by age group"
				subtitle="Patient age in years"
				data={groupRates(rowsAllAges, "ageGroup", labels)}
				overallRate={totals(rowsAllAges).rate}
				highlight={filters.ageGroup}
			/>
			<RateBarChart
				title="Neighbourhoods with the highest missed appointment rate"
				subtitle={`Top 10 of the ${fixed.bigNeighbourhoods.size} neighbourhoods with at least ${formatCount(MIN_NEIGHBOURHOOD_APPOINTMENTS)} appointments (${MIN_FILTERED_NEIGHBOURHOOD_APPOINTMENTS} when filtered)`}
				data={topNeighbourhoods}
				overallRate={overallRate}
				horizontal
				emptyMessage={`No neighbourhood has ${MIN_FILTERED_NEIGHBOURHOOD_APPOINTMENTS} or more appointments matching these filters.`}
			/>
		</section>
	);
});
