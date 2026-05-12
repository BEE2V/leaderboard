# Event Leaderboard

A Vercel-ready web app that reads event times from a spreadsheet, sorts by fastest result, and displays the top 10 with a podium for places 1-3.

## Spreadsheet Format

The app is already pointed at this Google Sheet:

```text
https://docs.google.com/spreadsheets/d/1Oo8j4Z-qY5i1IAATClKC5hHLDaI938Ie1yjP9ZzFmn4/edit?usp=sharing
```

It reads the `Data` sheet as CSV. Make sure the spreadsheet sharing is set to `Anyone with the link` can view, or publish the sheet to the web and set `SHEET_CSV_URL` in Vercel.

Use these column names in the Teams table:

```text
Team no | Team Name | Members | Time
```

`Members` is ignored. The leaderboard displays `Team Name (Team no)` and the time.

`Time` supports these formats:

```text
12.84
00:12.84
1:05.42
```

Only valid time rows are ranked. Lower time is better.

## Optional Published CSV Setup

The default direct CSV export should work when the sheet is link-viewable. If you prefer a published CSV:

1. Open the Google Sheet.
2. Choose `File` -> `Share` -> `Publish to web`.
3. Publish the `Data` sheet as CSV.
4. Copy the CSV URL.
5. In Vercel, add an environment variable:

```text
SHEET_CSV_URL=https://docs.google.com/spreadsheets/d/e/.../pub?gid=...&single=true&output=csv
```

Redeploy after adding the environment variable.

## Deploy To Vercel

From this folder:

```powershell
cd leaderboard-app
vercel
```

When Vercel asks for the project settings, the defaults are fine for this app. There is no build command.

## Local Development

If you have the Vercel CLI installed:

```powershell
cd leaderboard-app
vercel dev
```

Without `SHEET_CSV_URL`, the app shows demo data so the layout can still be tested.

For a dependency-free local preview:

```powershell
node scripts/local-preview.mjs
```
