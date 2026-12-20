import type { KeyFacts } from "../keyFacts";
import { formatCount, formatRate } from "../format";

export default function KeyFinding({ facts }: { facts: KeyFacts }) {
	return (
		<section className="text-section" aria-labelledby="finding-heading">
			<h2 id="finding-heading">Key finding and recommendation</h2>

			<h3>The longer the wait, the more appointments are missed</h3>
			<p>
				When people booked for the same day, only{" "}
				{formatRate(facts.sameDay.rate)} of appointments were missed. The longer
				they waited, the more appointments were missed. For waits of more than
				30 days it was {formatRate(facts.longestWait.rate)}, about 1 in 3.
				Across all appointments it was {formatRate(facts.overall.rate)}.
			</p>

			<h3>
				Recommendation: send an SMS reminder for every appointment booked 3 or
				more days ahead
			</h3>
			<p>
				{formatRate(facts.withoutSms / facts.bookedAhead)} of appointments
				booked 3 or more days ahead got no reminder (
				{formatCount(facts.withoutSms)} of {formatCount(facts.bookedAhead)}).
				People who got a reminder missed fewer appointments than people who
				waited just as long without one. For waits of more than 30 days, {formatRate(facts.longWaitWithSms)}{" "}
				of appointments with a reminder were missed, compared with{" "}
				{formatRate(facts.longWaitWithoutSms)} without one.
			</p>
		</section>
	);
}
