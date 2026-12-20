# Missed Medical Appointments in Vitória, Brazil

An interactive dashboard of 110,521 medical appointments at public clinics in Vitória, Brazil, from April to June 2016.

**Live dashboard:** https://missed-appointments-dashboard.vercel.app

## Main finding

The longer people wait for an appointment, the more likely they are to miss it. Only 4.6% of same-day appointments were missed, compared with 33.0% when people booked more than 30 days ahead.

**Recommendation:** send an SMS reminder for every appointment booked 3 or more days ahead. 40.9% of these appointments got no reminder. People who got one missed fewer appointments than people who waited just as long without one.

A missed appointment means the patient had a booked appointment but did not come.

## What the dashboard shows

- Four key numbers: appointments, missed appointment rate, same-day bookings and SMS reminders
- Filters for gender, age group, SMS reminder and appointment date
- Four charts: missed appointment rate by waiting time, with and without an SMS reminder, by age group, and the neighbourhoods with the highest rates
- A pivot table where you pick the rows, columns and value, with a "Download CSV" button
- Notes on the data and how it was cleaned

## The data

Source: the [Medical Appointment No Shows](https://www.kaggle.com/datasets/joniarroba/noshowappointments) dataset by Joni Hoppen on Kaggle.

Cleaning (done once by `scripts/clean_data.py`):

- The data had 110,527 rows. I removed 1 row with an age below zero and 5 rows where the appointment came before the booking. That leaves 110,521 appointments from 62,298 patients.
- Booking and appointment are compared by date only. The booking time is ignored, otherwise same-day bookings look like they happened after the appointment.
- 199 rows had a Handicap value of 2, 3 or 4 instead of yes or no. I counted these as yes.
- 7 appointments have an age over 100. I kept them.

Every percentage is a share of appointments, not patients.

## How it is built

- **Data cleaning:** Python and pandas. The script writes a small file, `public/data/appointments.json`, with one short row per appointment.
- **Dashboard:** React, TypeScript and Vite, with Recharts for the charts. The browser loads the data file once and does all the filtering and grouping itself, so every chart and the pivot table always use the same numbers.
- **Hosting:** Vercel. Every push to `main` redeploys the site.

## Run it yourself

You need Node.js 22 or newer and Python 3.

1. Download the dataset from Kaggle and save it as `data/raw/noshowappointments.csv`. The Kaggle file is called `KaggleV2-May-2016.csv`.
2. Set up Python and clean the data:

   ```bash
   python -m venv .venv
   .venv/Scripts/python -m pip install -r requirements.txt   # on Mac or Linux: .venv/bin/python
   .venv/Scripts/python scripts/clean_data.py
   ```

   This prints the cleaning summary and writes `public/data/appointments.json`. The cleaned file is already in the repo, so you can skip this step if you only want to run the dashboard.

3. Start the dashboard:

   ```bash
   npm install
   npm run dev
   ```

   Then open http://localhost:5173.

To see the tables behind the findings, run `.venv/Scripts/python scripts/findings.py`.

## Project layout

```
scripts/clean_data.py     cleans the raw CSV and writes the data file
scripts/findings.py       prints missed appointment rates by group
public/data/              the cleaned data the page loads
src/aggregate.ts          the grouping used by every chart and the pivot table
src/filters.ts            the filters
src/components/           key numbers, charts, pivot table and text sections
```
