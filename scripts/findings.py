"""Print missed appointment rates by group, compared with the overall rate."""

import sys

from clean_data import load_clean_data

HEALTH_COLUMNS = {
    "Scholarship": "Scholarship (Bolsa Família welfare programme)",
    "Hypertension": "Hypertension",
    "Diabetes": "Diabetes",
    "Alcoholism": "Alcoholism",
    "Handicap": "Handicap",
}

MIN_NEIGHBOURHOOD_APPOINTMENTS = 1_000


def group_rates(df, column):
    return df.groupby(column, observed=True)["missed"].agg(
        appointments="count", missed="sum", rate="mean"
    )


def print_table(title, groups, baseline):
    groups = groups.sort_values("rate", ascending=False)
    print(f"\n{title}")
    print(f"  {'Group':<30}{'Appointments':>13}{'Missed':>9}{'Missed rate':>13}{'vs baseline':>14}")
    for name, row in groups.iterrows():
        # + 0.0 avoids printing -0.0
        diff = round((row["rate"] - baseline) * 100, 1) + 0.0
        print(
            f"  {str(name):<30}{int(row['appointments']):>13,}{int(row['missed']):>9,}"
            f"{row['rate']:>13.1%}{diff:>+10.1f} pts"
        )


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    df, _ = load_clean_data()

    df["sms"] = df["SMS_received"].map({0: "No", 1: "Yes"})
    for column in HEALTH_COLUMNS:
        df[column] = df[column].map({0: "No", 1: "Yes"})

    baseline = df["missed"].mean()
    print(
        f"Baseline: {df['missed'].sum():,} of {len(df):,} appointments were missed "
        f"= {baseline:.1%} missed appointment rate"
    )

    print_table("Age group", group_rates(df, "ageGroup"), baseline)
    print_table("Gender", group_rates(df, "gender"), baseline)
    print_table("SMS reminder", group_rates(df, "sms"), baseline)
    print_table("Waiting time", group_rates(df, "waitBand"), baseline)
    print_table("Weekday", group_rates(df, "weekday"), baseline)
    for column, title in HEALTH_COLUMNS.items():
        print_table(title, group_rates(df, column), baseline)

    neighbourhoods = group_rates(df, "Neighbourhood")
    big = neighbourhoods[neighbourhoods["appointments"] >= MIN_NEIGHBOURHOOD_APPOINTMENTS]
    print_table(
        f"Neighbourhood ({len(big)} of {len(neighbourhoods)} with at least "
        f"{MIN_NEIGHBOURHOOD_APPOINTMENTS:,} appointments)",
        big,
        baseline,
    )

    print("\nSMS reminder within each waiting time band")
    print("  '-' means no appointments, so there is no rate.")
    print(f"  {'':<14}{'Without SMS reminder':>28}{'With SMS reminder':>28}")
    print(f"  {'Waiting time':<14}" + f"{'Appointments':>15}{'Missed rate':>13}" * 2)
    for band, part in df.groupby("waitBand", observed=True):
        cells = group_rates(part, "sms")
        line = f"  {band:<14}"
        for sms in ["No", "Yes"]:
            if sms in cells.index:
                line += f"{int(cells.loc[sms, 'appointments']):>15,}{cells.loc[sms, 'rate']:>13.1%}"
            else:
                line += f"{0:>15,}{'-':>13}"
        print(line)


if __name__ == "__main__":
    main()
