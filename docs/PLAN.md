# Guitar App: Build Plan

A mobile-first, installable PWA that teaches guitar through lessons and real
songs, plays along with YouTube at reduced speed, listens to your playing and
tracks progress.

## Architecture

```
src/
  app/          shell, routing, theme, bottom navigation
  design/       tokens (colour, type, spacing), Button, Card, BigNumber, Sheet...
  audio/        mic access, AudioContext lifecycle, pitch detector (pitchy / MPM),
                chroma extractor, chord matcher, Karplus-Strong guitar synth
  music/        notes, tuning, chord shapes + voicings, chord-name parser, scales
  features/
    tuner/  chords/  lessons/  songs/  playalong/  listen/  progress/
  storage/      Storage interface + IndexedDB implementation (idb)
  content/      lesson definitions (JSON/TS), built-in sample charts
```

* **Storage interface**: `ChartRepo`, `SyncRepo`, `ProgressRepo`, `SettingsRepo`.
  Phase 1–4 use IndexedDB. Phase 5 adds an HTTP implementation that syncs with
  the API, so UI code doesn't change (think of it as an `IRepository` swap).
* **Audio**: one shared `AudioContext`, started on a tap (mobile browsers require
  this). Single notes: McLeod pitch method via `pitchy`. Chords: FFT, then a
  12-bin chroma vector, then cosine similarity against chord templates built
  from the actual voicing's notes. Confidence threshold, then right/wrong.
* **Timing**: chart position comes from `player.getCurrentTime()` with
  requestAnimationFrame interpolation, mapped through the per-video sync
  (`offsetMs`, `bpm`) to bar/beat.
* **Libraries**: React Router, `idb`, `pitchy`, `vite-plugin-pwa`, `zod`
  (chart validation), Vitest + Testing Library. No UI framework; a small
  design system with CSS variables keeps the bundle small and the look custom.

## Phases (I stop after each one for you to test on your phone)

### 1. App shell, design system, tuner, chord library
- PWA manifest, icons, offline service worker, dark/light/system theme.
- Bottom nav: Home · Learn · Songs · Tools. One main action per screen,
  tap targets ≥ 56 px, large type for reading at arm's length.
- Tuner: standard EADGBE, auto string detection plus manual string pick, big
  needle and cents readout, "in tune" hold-to-confirm, reference tone per string.
- Chord library: ~40 common chords (open, power, barre E/A shapes, 7ths, sus).
  SVG finger diagrams with finger numbers, muted/open strings, barre. Tap to
  strum (synthesised), tap a string to hear it. Search and filter.

### 2. Lessons and levels with checked exercises
- Lesson engine: steps (text + diagram, then demo, then exercise). Exercise
  types: play a note, play a chord, chord changes against a metronome (counted
  clean changes per minute), strum pattern against a click (onset timing).
- Beginner: holding the guitar, first open chords (Em, Am, C, G, D, E, A),
  down strums, then 8th-note patterns, one-minute changes.
- Intermediate: F and B♭ barres, E/A-shape barres, minor pentatonic and major
  scale positions, Travis-style fingerpicking basics.
- Advanced: pentatonic soloing over a backing loop, bends/vibrato pitch check,
  intervals and the CAGED system, call-and-response improvisation.
- Levels unlock progressively (you can skip ahead).

### 3. Song import, YouTube play-along, sync, speed and loop
- Import by paste or file, validated against `docs/chart.schema.json` with
  clear error messages. Song list, song detail, edit screen (tap a beat, pick
  a chord), toggle simplified version.
- YouTube search (Data API, key from `VITE_YOUTUBE_API_KEY`) plus paste-a-link.
  Playback only through the official IFrame Player API; nothing downloaded.
  Videos that refuse embedding (`onError` 101/150, or `status.embeddable` false
  in search results) are filtered out or flagged.
- Sync setup: play the video, tap along for 4+ bars on the downbeat. The app
  fits tempo and offset (least squares), you confirm with a click preview, and
  it saves per (chart, video).
- Play-along: scrolling chart with current chord highlighted and next chord
  previewed with a diagram, 50/75/100% speed (video `setPlaybackRate` + chart
  clock together), A-B loop of any one section.
- Includes the two sample charts in `samples/`.

### 4. Listening feedback and progress dashboard
- Headphones prompt, then a mic check. Per chord change: right / wrong / late
  (detected within a beat window after the change), with a gentle summary.
- Progress: lessons completed, songs learned (≥ 80% at 100% speed), accuracy
  per chord, daily streak, minutes practised (only counted while actively
  playing or in a lesson). Home dashboard with "continue where you left off".

### 5. Accounts and sync (ASP.NET Core + Postgres)
- ASP.NET Core minimal API (.NET 10), EF Core + Npgsql, ASP.NET Identity with
  JWT (or passkeys), endpoints for charts, sync data, progress events.
- YouTube search moves server-side so the API key leaves the browser.
- Offline-first sync: local writes queue; last-writer-wins per record with
  `updatedAt`; progress stored as append-only events.
- Docker Compose for local Postgres; deploy notes (Azure App Service + Azure
  Database for PostgreSQL, or a container host of your choice).

## Running over HTTPS on your phone

The browser only allows microphone access on HTTPS (or localhost), and the
service worker needs a *trusted* certificate before you can install the PWA.

1. **mkcert (recommended for development)**: trusted local certificate.
   `mkcert -install`, then `mkcert -cert-file certs/dev.pem -key-file certs/dev-key.pem <your-LAN-IP> localhost`.
   Install mkcert's root CA on the phone (`mkcert -CAROOT` shows the file):
   on iPhone, AirDrop/email `rootCA.pem`, install the profile, then enable it in
   Settings › General › About › Certificate Trust Settings; on Android,
   Settings › Security › Install certificate › CA. Then `npm run dev:https` and
   open `https://<your-LAN-IP>:5173` on the phone (same Wi-Fi).
2. **Tunnel (quickest)**: `npm run dev` then `cloudflared tunnel --url http://localhost:5173`
   (or ngrok). You get a public HTTPS URL with a real certificate and nothing
   to install on the phone. Anyone with the URL can reach it while it runs.
3. **Deploy a build**: `npm run build` and host `dist/` on any static host
   with HTTPS (Azure Static Web Apps, Netlify, Cloudflare Pages). Best for
   installing the PWA and daily use.

The README will carry exact commands once phase 1 adds the scripts.
