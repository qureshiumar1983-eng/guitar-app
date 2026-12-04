# Guitar App

A friendly, mobile-first guitar-learning PWA: tuner, chord library, lessons in
three levels, play-along with YouTube songs at reduced speed, listening
feedback and progress tracking.

> Status: planning. See [docs/PLAN.md](docs/PLAN.md) for the phased build plan
> and [docs/chart.schema.json](docs/chart.schema.json) for the song chart
> format. Sample charts are in [samples/](samples/).

## Stack

- React + TypeScript + Vite, installable PWA
- Web Audio API (pitch detection for notes, chroma matching for chords)
- IndexedDB behind a storage interface
- Later: ASP.NET Core API + PostgreSQL for accounts and sync

## Prerequisites

- Node.js 22 LTS or newer and npm
- A YouTube Data API v3 key (only for searching songs; paste-a-link works without it)
- For phone testing: `mkcert` or `cloudflared` (see below)

## Setup

```bash
git clone https://github.com/<your-account>/guitar-app.git
cd guitar-app
npm install
cp .env.example .env    # then put your key in VITE_YOUTUBE_API_KEY
```

Never commit `.env`. It is git-ignored; only `.env.example` is tracked.
Restrict the key in Google Cloud Console to the YouTube Data API and to your
site's HTTP referrers, because `VITE_*` values end up in the browser bundle.

## Run

```bash
npm run dev          # http://localhost:5173 (desktop; mic works on localhost)
npm run dev:https    # https on your LAN for phone testing (needs certs/, see below)
npm run build        # production build into dist/
npm run preview      # serve the production build
npm test             # unit tests
```

These scripts arrive in phase 1.

### On your phone (HTTPS is required for the microphone)

1. Create trusted dev certificates with mkcert:
   ```bash
   mkcert -install
   mkdir -p certs
   mkcert -cert-file certs/dev.pem -key-file certs/dev-key.pem 192.168.1.50 localhost
   ```
   Replace `192.168.1.50` with your computer's LAN IP.
2. Install mkcert's root CA on the phone (`mkcert -CAROOT` shows where it is).
   - **iPhone**: send `rootCA.pem` to the phone, install the profile, then turn
     it on in Settings › General › About › Certificate Trust Settings.
   - **Android**: Settings › Security › Encryption & credentials › Install a
     certificate › CA certificate.
3. Run `npm run dev:https` and open `https://192.168.1.50:5173` on the phone
   (same Wi-Fi network).

Alternative without certificates: run `npm run dev` and
`cloudflared tunnel --url http://localhost:5173`, then open the printed
`https://…trycloudflare.com` URL on the phone.

Use headphones in listening mode so the microphone hears your guitar, not the
song.

## Song charts

Songs are JSON chord charts (no lyrics) that you paste or import from a
file. See `docs/chart.schema.json` and the examples in `samples/`.
