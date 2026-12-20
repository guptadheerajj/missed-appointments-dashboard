"""Clean the raw Kaggle CSV and write public/data/appointments.json."""

import json
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW_CSV = ROOT / "data" / "raw" / "noshowappointments.csv"
OUT_JSON = ROOT / "public" / "data" / "appointments.json"

# bins are right-inclusive, -1 so age 0 is included
AGE_BINS = [-1, 17, 35, 55, 200]
AGE_LABELS = ["0-17", "18-35", "36-55", "56+"]

WAIT_BINS = [-1, 0, 2, 7, 14, 30, 10_000]
WAIT_LABELS = ["Same day", "1-2 days", "3-7 days", "8-14 days", "15-30 days", "31+ days"]

# no Sunday appointments in the data
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

GENDERS = {"F": "Female", "M": "Male"}

# must match FIELDS in src/data.ts
ROW_FIELDS = ["date", "gender", "ageGroup", "sms", "waitBand", "weekday", "neighbourhood", "missed"]


def load_clean_data():
    df = pd.read_csv(RAW_CSV)
    start_rows = len(df)

    df = df.rename(columns={"Hipertension": "Hypertension", "Handcap": "Handicap"})

    # No-show == "Yes" means the patient did not come
    df["missed"] = (df["No-show"] == "Yes").astype(int)
    df = df.drop(columns="No-show")

    # compare dates only: AppointmentDay has no time, so same-day bookings
    # would otherwise look like they were made after the appointment
    df["bookingDate"] = pd.to_datetime(df["ScheduledDay"]).dt.tz_localize(None).dt.normalize()
    df["appointmentDate"] = pd.to_datetime(df["AppointmentDay"]).dt.tz_localize(None).dt.normalize()
    df["waitDays"] = (df["appointmentDate"] - df["bookingDate"]).dt.days

    negative_age = df["Age"] < 0
    df = df[~negative_age]

    booked_after = df["waitDays"] < 0
    df = df[~booked_after]

    # some rows have 2-4 (number of disabilities), treat as yes
    handicap_recoded = int((df["Handicap"] > 1).sum())
    df["Handicap"] = (df["Handicap"] > 0).astype(int)

    df["ageGroup"] = pd.cut(df["Age"], bins=AGE_BINS, labels=AGE_LABELS)
    df["waitBand"] = pd.cut(df["waitDays"], bins=WAIT_BINS, labels=WAIT_LABELS)
    df["weekday"] = pd.Categorical(df["appointmentDate"].dt.day_name(), categories=WEEKDAYS)
    df["gender"] = df["Gender"].map(GENDERS)

    assert df[["ageGroup", "waitBand", "weekday", "gender"]].notna().all().all()

    summary = {
        "startRows": start_rows,
        "removedNegativeAge": int(negative_age.sum()),
        "removedAppointmentBeforeBooking": int(booked_after.sum()),
        "finalRows": len(df),
        "handicapRecoded": handicap_recoded,
        "agesOver100": int((df["Age"] > 100).sum()),
        "missedAppointments": int(df["missed"].sum()),
        "patients": int(df["PatientId"].nunique()),
    }
    return df, summary


def to_compact_json(df, summary):
    dates = sorted(df["appointmentDate"].dt.strftime("%Y-%m-%d").unique())
    neighbourhoods = sorted(df["Neighbourhood"].unique())

    labels = {
        "date": dates,
        "gender": list(GENDERS.values()),
        "ageGroup": AGE_LABELS,
        "sms": ["No", "Yes"],
        "waitBand": WAIT_LABELS,
        "weekday": WEEKDAYS,
        "neighbourhood": neighbourhoods,
    }

    # each value is stored as its index in the label list
    codes = pd.DataFrame({
        "date": pd.Categorical(df["appointmentDate"].dt.strftime("%Y-%m-%d"), categories=dates).codes,
        "gender": pd.Categorical(df["gender"], categories=labels["gender"]).codes,
        "ageGroup": df["ageGroup"].cat.codes,
        "sms": df["SMS_received"],
        "waitBand": df["waitBand"].cat.codes,
        "weekday": df["weekday"].cat.codes,
        "neighbourhood": pd.Categorical(df["Neighbourhood"], categories=neighbourhoods).codes,
        "missed": df["missed"],
    })[ROW_FIELDS]

    return {
        "meta": {
            "source": "Medical Appointment No Shows (Kaggle, Joni Hoppen)",
            "sourceUrl": "https://www.kaggle.com/datasets/joniarroba/noshowappointments",
            "appointmentDateRange": [dates[0], dates[-1]],
            "cleaning": summary,
        },
        "fields": ROW_FIELDS,
        "labels": labels,
        "rows": codes.to_numpy().tolist(),
    }


def main():
    sys.stdout.reconfigure(encoding="utf-8")

    df, summary = load_clean_data()

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(to_compact_json(df, summary), f, ensure_ascii=False, separators=(",", ":"))

    s = summary
    print("Cleaning summary")
    print(f"  Starting rows:                          {s['startRows']:>9,}")
    print(f"  Removed, age below 0:                   {s['removedNegativeAge']:>9,}")
    print(f"  Removed, appointment before booking:    {s['removedAppointmentBeforeBooking']:>9,}")
    print(f"  Final rows:                             {s['finalRows']:>9,}")
    print()
    print(f"  Handicap values 2-4 set to 1 (kept):    {s['handicapRecoded']:>9,}")
    print(f"  Ages over 100 (kept):                   {s['agesOver100']:>9,}")
    print(f"  Unique patients:                        {s['patients']:>9,}")
    print(f"  Missed appointments:                    {s['missedAppointments']:>9,}")
    print()
    print(f"Wrote {OUT_JSON.relative_to(ROOT)} ({OUT_JSON.stat().st_size / 1_000_000:.1f} MB)")


if __name__ == "__main__":
    main()
