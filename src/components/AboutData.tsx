import type { Dataset } from "../data";
import { formatCount, formatDate } from "../format";

const rows = (n: number) => `${formatCount(n)} ${n === 1 ? "row" : "rows"}`;

export default function AboutData({ meta }: { meta: Dataset["meta"] }) {
	const c = meta.cleaning;
	const [from, to] = meta.appointmentDateRange;

	return (
		<section className="text-section" aria-labelledby="about-heading">
			<h2 id="about-heading">About the data</h2>
			<ul>
				<li>
					<strong>Source:</strong> the “Medical Appointment No Shows” dataset by
					Joni Hoppen on <a href={meta.sourceUrl}>Kaggle</a>. It covers
					appointments at public clinics in Vitória, Brazil, from{" "}
					{formatDate(from)} to {formatDate(to)}.
				</li>
				<li>
					<strong>Cleaning:</strong> the data had {rows(c.startRows)}. I removed{" "}
					{rows(c.removedNegativeAge)} with an age below zero and{" "}
					{rows(c.removedAppointmentBeforeBooking)} where the appointment came
					before the booking. That leaves {formatCount(c.finalRows)} appointments
					from {formatCount(c.patients)} patients.
				</li>
				<li>
					<strong>Other fixes:</strong> {rows(c.handicapRecoded)} had a Handicap
					value of 2, 3 or 4 instead of yes or no. I counted these as yes.{" "}
					{formatCount(c.agesOver100)} appointments have an age over 100. I kept
					them.
				</li>
				<li>
					<strong>How rates are counted:</strong> percentages are of appointments,
					not patients. Waiting time is the number of days from booking to
					appointment.
				</li>
			</ul>
		</section>
	);
}
