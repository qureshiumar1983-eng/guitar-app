# Guitar App

A friendly, mobile-first guitar-learning PWA: tuner, chord library, lessons in
three levels, play-along with YouTube songs at reduced speed, listening
feedback and progress tracking.

See [docs/PLAN.md](docs/PLAN.md) for the phased build plan and
[docs/chart.schema.json](docs/chart.schema.json) for the song chart format.
Sample charts are in [samples/](samples/).

## Status

| Phase | Scope | State |
|---|---|---|
| 1 | App shell, design system, tuner, chord library | ✅ done |
| 2 | Lessons and levels with checked exercises | ✅ done |
| 3 | Song import, YouTube play-along, sync, speed and loop | ✅ done |
| 4 | Listening feedback, progress dashboard | ✅ done |
| 5 | Accounts and sync (ASP.NET Core + Postgres) | ✅ done |

## Stack

- React 19 + TypeScript + Vite, installable PWA (`vite-plugin-pwa`)
- Web Audio API, `pitchy` (McLeod pitch method) for single notes, a
  Karplus–Strong synth for chord and string sounds (no audio files)
- IndexedDB (`idb`) behind a storage interface in `src/storage`
- Vitest + Testing Library
- Later: ASP.NET Core API + PostgreSQL for accounts and sync

## Prerequisites

- Node.js 22 LTS or newer (`node -v`)
- For phone testing: `mkcert` (recommended) or `cloudflared`
- Optional: a YouTube Data API v3 key for song search (pasting a link works without one)

## Setup

Works the same on macOS (Terminal) and Windows (PowerShell):

```bash
git clone https://github.com/qureshiumar1983-eng/guitar-app.git
```

```bash
cd guitar-app
```

```bash
npm install
```

Then create your `.env` from the example and put your key in
`VITE_YOUTUBE_API_KEY` (only needed from phase 3). On macOS:

```bash
cp .env.example .env
```

On Windows PowerShell:

```bash
Copy-Item .env.example .env
```

`.env` is git-ignored; only `.env.example` is tracked. Never commit a real key.
Because `VITE_*` values end up in the browser bundle, restrict the key in
Google Cloud Console to the YouTube Data API and to your site's HTTP referrers.

## YouTube API key (for song search)

1. Open https://console.cloud.google.com and create a project (any name).
2. **APIs & Services › Library**: search for **YouTube Data API v3** and click **Enable**.
3. **APIs & Services › Credentials › Create credentials › API key**. Copy the key.
4. Click the new key and restrict it:
   - **API restrictions**: YouTube Data API v3 only.
   - **Application restrictions › Websites**: add `http://localhost:5173/*` and any
     address you open the app from (e.g. `https://*.trycloudflare.com/*`).
5. Put it in `.env` as `VITE_YOUTUBE_API_KEY=…` and restart `npm run dev`.

The free quota allows about 100 searches a day. Videos always play through
YouTube's official embedded player; nothing is downloaded.

## Run

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at http://localhost:5173 (desktop; the mic works on localhost) |
| `npm run dev:https` | HTTPS dev server on your network, for the phone (see below) |
| `npm test` | Unit tests |
| `npm run build` | Typecheck and production build into `dist/` |
| `npm run preview` | Serve the production build |

## Testing on your iPhone

Safari only gives a web page the microphone over HTTPS, and it only installs the
app to the Home Screen (with offline support) when it trusts the certificate.
Pick one of these.

### Option A: mkcert (recommended, one-time setup)

1. Install mkcert on the computer.
   - macOS: `brew install mkcert`
   - Windows: `winget install FiloSottile.mkcert` (or `choco install mkcert`)
2. Find the computer's local IP address.
   - macOS: `ipconfig getifaddr en0`
   - Windows: `ipconfig`, then use the "IPv4 Address" of your Wi-Fi adapter
3. In the project folder, create the certificate (replace the IP with yours):
   ```bash
   mkcert -install
   ```
   ```bash
   mkdir certs
   ```
   ```bash
   mkcert -cert-file certs/dev.pem -key-file certs/dev-key.pem 192.168.1.50 localhost
   ```
   `certs/` is git-ignored.
4. Trust mkcert's root certificate on the iPhone (once):
   - Run `mkcert -CAROOT` to find the folder holding `rootCA.pem`.
   - Send `rootCA.pem` to the iPhone: AirDrop from the Mac, or from Windows
     email it to yourself or put it in iCloud Drive and open it in the Files app.
   - iPhone: **Settings › Profile Downloaded › Install**.
   - Then **Settings › General › About › Certificate Trust Settings** and turn on
     full trust for the mkcert certificate.
   - Keep `rootCA-key.pem` private and never share it.
5. Run `npm run dev:https`. On Windows, allow Node.js through the firewall on
   **private networks** when asked.
6. On the iPhone (same Wi-Fi), open **https://192.168.1.50:5173** in Safari.
   To install: **Share › Add to Home Screen**.

### Option B: Cloudflare quick tunnel (nothing to install on the phone)

1. Install `cloudflared`: macOS `brew install cloudflared`, Windows
   `winget install --id Cloudflare.cloudflared`.
2. Run `npm run dev` in one terminal, and in a second one:
   ```bash
   cloudflared tunnel --url http://localhost:5173
   ```
3. Open the printed `https://….trycloudflare.com` address on the iPhone.
   Anyone with that address can reach your dev server while it runs, and the
   address changes each time.

### iPhone tips

- The first tap on **Start tuner** asks for microphone permission. If you
  denied it: tap **aA** in Safari's address bar › Website Settings ›
  Microphone › Allow.
- On iOS 17 and later, sounds play even with the silent switch on. On older
  iOS, turn the silent switch off to hear chords.
- The screen stays awake while the tuner is listening.

## Project layout

```
src/
  app/        shell, routing, theme, bottom nav, wake lock
  design/     tokens, global and component CSS, icons
  audio/      AudioContext, mic, pitch tracker, guitar synth
  music/      notes, tuning, chord shapes
  features/   tuner, chords, home, settings (one folder per feature)
  storage/    storage interfaces + IndexedDB implementation
  progress/   streak, weekly minutes, chord accuracy, practice timer
  songs/      chart schema, timeline, sync fitting, YouTube, listening checker
  sync/       API client, change tracking, sync engine and merge rules
server/
  GuitarApp.Api/        ASP.NET Core minimal API (Identity, EF Core, Npgsql)
  GuitarApp.Api.Tests/  integration tests against a real Postgres
docker-compose.yml      Postgres + API for local use
docs/         plan and chart schema
samples/      sample song charts
```

## Songs and play-along

1. **Songs › Import a song**: paste a JSON chord chart or choose a `.json` file.
   The two samples in `samples/` are added automatically the first time.
2. **Find the song on YouTube**: search, or paste a link. Videos whose owners
   block embedding are skipped or flagged.
3. **Sync** (once per video): start the video and tap on every beat from the
   first chord for a few bars. The app works out the tempo and start time.
4. **Play along**: the chart scrolls with the video, showing the current and
   next chord. Use 50% / 75% / 100% speed and loop any section. If the chart
   runs ahead or behind, nudge it with − / +.
5. **Edit chords** fixes a wrong chord; **Export** shares the corrected JSON.
6. **Click track** practises a song at its chart tempo without a video.

Chart format: `docs/chart.schema.json`. On iPhone, if the video doesn't start
from the Play button the first time, tap the video itself once.

## Listening and progress

- **Listen while you play.** In play-along, tap **Listen** (top right). The app asks
  you to put headphones on, because the microphone would otherwise hear the song
  too. Each chord change, and the start of each bar, is checked:
  ✓ **Right**, ⏱ **Late** (more than ~180 ms after the beat, measured in real
  time, so slowed-down playback is judged fairly), ✗ **Wrong** (with the chord it
  heard), or – **Missed**. Marks appear on the chart, and pausing shows a summary.
- Charts written for a capo are matched at the pitch that actually sounds.
- **A song counts as learned** after a listening run at 100% speed with at least
  30 chords checked and 80% or better (late counts half).
- **Progress** on the home screen: practice streak (a day counts after one
  minute), minutes in the last 7 days, lessons done, songs learned, and accuracy
  per chord (weakest first, from lessons and song listening; tap one to see its
  diagram). Practice time counts while a lesson is open or a song is playing.

## Accounts and sync (optional)

The app works fully offline without this. The sync server backs up your
lessons, songs, syncs and progress and keeps several devices in step.

**What it is:** an ASP.NET Core (.NET 10) minimal API in `server/`, with
ASP.NET Core Identity for accounts (email + password, bearer tokens),
EF Core + Npgsql for Postgres, and three groups of endpoints:

| Endpoint | What it does |
|---|---|
| `POST /api/auth/register`, `/login`, `/refresh` | Identity API endpoints |
| `POST /api/auth/delete-account` | Deletes the account and its server data |
| `GET /api/sync?since=N` / `POST /api/sync` | Pull changes since a version / push changes |
| `GET /api/youtube/search?q=` | YouTube search with the key kept on the server |
| `GET /api/health` | Is the server up, is search configured |

Each record (a song, a lesson's progress, a day's practice…) is stored as
JSON in one `sync_records` table, keyed by user, collection and key. The
server keeps whichever copy changed last; the app merges before pushing so
progress never goes backwards (best scores and completions are kept, chord
stats keep the larger count). If you practise on two devices on the same
day, the larger of the two daily totals counts.

### Run it on your Mac

Easiest, with Docker Desktop installed:

```bash
docker compose up -d
```

That starts Postgres and the API on http://localhost:5080. Then run the web
app as usual (`npm run dev` or `npm run dev:https`). The dev server forwards
`/api` to the API, so it also works from your iPhone over the same HTTPS
address. Open **Settings › Account & sync** and create an account.

Or run the API yourself, for debugging in Rider/VS Code/Visual Studio
(install the [.NET 10 SDK](https://dotnet.microsoft.com/download)):

```bash
docker compose up -d db
```

```bash
cd server/GuitarApp.Api && dotnet run
```

The database schema is created automatically on start (EF Core migrations
in `server/GuitarApp.Api/Data/Migrations`). To add a migration after
changing the model:

```bash
cd server && dotnet tool restore && dotnet ef migrations add <Name> -p GuitarApp.Api -o Data/Migrations
```

### YouTube search through the server (optional)

Instead of `VITE_YOUTUBE_API_KEY` in `.env`, you can keep the key on the
server; signed-in users then search through it. With `dotnet run`:

```bash
cd server/GuitarApp.Api && dotnet user-secrets set YouTube:ApiKey "your-key"
```

With Docker, put `YOUTUBE_API_KEY=your-key` in a `.env` file next to
`docker-compose.yml` (it is git-ignored). If both are set, the web app uses
its own key.

### Server tests

The integration tests run the real API against a Postgres database named
`guitarapp_test` (created automatically):

```bash
docker compose up -d db
```

```bash
cd server && dotnet test
```

Set `TEST_DATABASE_URL` to use a different database.

The passwords in `appsettings.json` and `docker-compose.yml` are for a
local database only. If you ever host this, set
`ConnectionStrings__Default` from a secret store and put the API behind HTTPS.

