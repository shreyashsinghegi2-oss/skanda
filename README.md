<div align="center">

<img src="public/brand/skanda-banner.jpg" alt="SKANDA: Spatio-temporal Knowledge Aggregation Network for Detection and Analysis, engineered by Shreyash" width="100%" />

# SKANDA

**Spatio-temporal Knowledge Aggregation Network for Detection and Analysis**

*Raumzeitliches Wissensaggregationsnetz zur Detektion und Analyse*

Engineered by **Shreyash**

[![CI](https://github.com/shreyashsinghegi2-oss/skanda/actions/workflows/ci.yml/badge.svg)](https://github.com/shreyashsinghegi2-oss/skanda/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-00D4FF?style=flat-square)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-0B1220?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-2D6A73?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-WebGL-C0C6D4?style=flat-square)](https://maplibre.org)

A real-time, open-source geospatial intelligence platform. SKANDA fuses live aircraft, ships, satellites, earthquakes, fires, weather, conflict events, cameras, cyber signals and news on one GPU-rendered globe, and keeps every source labelled as live, delayed, curated or estimated.

[Quick start](#quick-start) · [Configuration](#configuration) · [Features](#features) · [Architecture](#architecture) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

</div>

---

## Highlights

| Domain | What you see | Sources (keyless unless noted) |
| --- | --- | --- |
| **Aviation** | Commercial, private, government and military aircraft | adsb.lol, OpenSky (optional key) |
| **Maritime** | Live AIS ships with trails and type filters, ports, chokepoints | Digitraffic (Baltic), aisstream.io (key, ends 31 Dec 2026) |
| **24h replay** | Ships and aircraft over the last 24 hours | Recorded by SKANDA |
| **Satellite imagery** | Daily true colour with a 60-day date slider | NASA GIBS |
| **Space** | Satellites in orbit, solar weather | CelesTrak, NOAA SWPC |
| **Hazards** | Earthquakes, active fires, severe weather | USGS, NASA FIRMS, NASA EONET, GDACS |
| **India** | IMD and NDMA warnings, NCS earthquakes, major ports | NDMA SACHET, National Center for Seismology |
| **Conflict** | Live conflict events, curated conflict zones | GDELT; ACLED or UCDP with a free key |
| **Alerts** | Draw an area, get Telegram or webhook alerts | Your Telegram bot (optional) |
| **Cameras** | 17,000+ public traffic and city cameras | Transport agencies worldwide |
| **AI analysis** | Briefings and analysis with your own model | Gemini, Mistral, OpenAI and more (your key) |
| **Cyber and OSINT** | CVEs, RECON toolkit, sanctions, wallet tracing | NVD, OpenSanctions, Shodan (optional) |

## Screenshots

<p align="center">
  <img src="docs/screenshots/skanda-splash.png" alt="SKANDA start screen with the emblem, wordmark and full name" width="49%" />
  <img src="docs/screenshots/skanda-hud.png" alt="SKANDA interface with the layer rail, tools and status bar" width="49%" />
</p>
<p align="center"><sub>Start screen and interface. These were taken in a sandbox with no basemap or live feeds, so the globe is empty here.</sub></p>

---

## Quick start

Requirements: Node.js 22 and npm.

```bash
git clone https://github.com/shreyashsinghegi2-oss/skanda.git
cd skanda
npm ci
cp .env.example .env.local   # optional: add keys, see Configuration
npm run dev
```

Open <http://localhost:3000>. Most layers work with no keys at all.

### Docker

```bash
cp .env.example .env
docker compose up -d
```

The image is a multi-stage `node:22-alpine` standalone build that runs as a non-root user. Live ships, alerts and replay need a long-running server like this one rather than serverless hosting. See [DOCKER.md](DOCKER.md) for volumes, cron jobs and ports.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build and server |
| `npm test` | Unit tests (vitest) |
| `npm run test:live` | Tests against the real upstream services |
| `npx tsc --noEmit` | Type check |

---

## Configuration

Everything is optional. Without any keys SKANDA still shows aircraft, Baltic ships, satellites, earthquakes, fires, weather, imagery, India warnings, GDELT conflict events, cameras and news. Keys unlock the rest. Server keys go in `.env` / `.env.local` (see [.env.example](.env.example)); AI keys are entered in the app and stay in the browser.

| Variable | Unlocks | Cost | Get it |
| --- | --- | --- | --- |
| `BASEMAP_URL`, `BASEMAP_TILESET` | Your own vector basemap (otherwise the free OpenFreeMap dark map is used) | Free, self-hosted | [Martin](https://martin.maplibre.org) + [Protomaps](https://protomaps.com) |
| `NEXT_PUBLIC_SITE_URL` | Correct share links and page metadata | Free | Your domain |
| `AIS_API_KEY` | Global live ships (until 31 Dec 2026) | Free | [aisstream.io](https://aisstream.io) |
| `AIS_DIGITRAFFIC` | Set `off` to disable the keyless Baltic feed | Free | No signup |
| `ALERTS_ADMIN_TOKEN` | Area alerts and 24h replay recording (admin token you choose) | Free | `openssl rand -hex 32` |
| `TELEGRAM_BOT_TOKEN` | Telegram delivery of alerts | Free | [@BotFather](https://t.me/BotFather) |
| `ACLED_EMAIL`, `ACLED_PASSWORD` | Analyst-coded conflict events | Free account | [acleddata.com](https://acleddata.com) |
| `UCDP_API_TOKEN`, `UCDP_VERSION` | UCDP conflict events | Free token | [ucdp.uu.se/apidocs](https://ucdp.uu.se/apidocs/) |
| `GEMINI_API_KEY_1` … | Server default for AI briefings | Free tier | [Google AI Studio](https://aistudio.google.com/apikey) |
| `CLOUDFLARE_API_TOKEN` | Internet outage and attack layers | Free | [Cloudflare API tokens](https://dash.cloudflare.com/profile/api-tokens) (Radar read) |
| `SHODAN_API_KEY` | Full port-scan detail in RECON | Free account | [account.shodan.io](https://account.shodan.io) |
| `ETHERSCAN_API_KEY`, `HELIUS_API_KEY` | Deeper Ethereum and Solana tracing | Free tier | [etherscan.io/apis](https://etherscan.io/apis), [helius.dev](https://helius.dev) |
| `OPENSKY_CLIENT_ID`, `OPENSKY_CLIENT_SECRET` | Higher aviation rate limits | Free | [opensky-network.org](https://opensky-network.org) |
| `SCANNER_URL`, `SCANNER_KEY` | RECON scanner backend | Self-hosted | See `.env.example` |
| `SKANDA_GEOCODER_URL` | Street-level place search | Self-hosted | [Photon](https://github.com/komoot/photon) |

**Your own AI key (Mistral and others):** open the OI panel, pick an engine such as Mistral and paste your key. It stays in your browser and is sent only with your own requests. Get a Mistral key at [console.mistral.ai](https://console.mistral.ai).

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  SKANDA CLIENT                   │
│  ┌──────────┐  ┌──────────┐  ┌───────────────┐ │
│  │ MapLibre  │  │  HUD     │  │  RECON Toolkit│ │
│  │  GL (GPU) │  │ Panels   │  │  Port Scan    │ │
│  │  WebGL    │  │ Layers   │  │  DNS / WHOIS  │ │
│  │  Render   │  │ Controls │  │  Vuln Scanner │ │
│  └──────────┘  └──────────┘  └───────────────┘ │
├─────────────────────────────────────────────────┤
│               NEXT.JS API ROUTES                 │
│  /api/flights         /api/earthquakes          │
│  /api/cctv            /api/news                 │
│  /api/fires           /api/maritime             │
│  /api/gdelt           /api/satellites           │
│  /api/weather         /api/scanner              │
│  /api/sentinel        /api/telegram-feed        │
│  /api/osint/*  (whois, dns, ip, cve, sanctions, │
│                 crypto, sweep, threats, …)      │
├─────────────────────────────────────────────────┤
│              EXTERNAL DATA SOURCES               │
│  OpenSky · USGS · NASA · NOAA · TfL · NVD      │
│  GDACS · EONET · FIRMS · N2YO · RSS Feeds      │
│  blockstream.info · Blockscout · OpenSanctions  │
│  t.me public previews                            │
└─────────────────────────────────────────────────┘
```

---

---

## Features

### Intelligence Layers
- **16 toggleable data layers** with real-time entity counts
- **GPU-accelerated rendering** — all map data rendered via WebGL, not DOM
- **Progressive loading** — data fetched on-demand when layers are activated
- **Viewport-aware** — only loads relevant data for the visible region

### OI — a prediction engine (bring your own key)
**OI Assist**: talk to the map (press O). Ask in words, typed or spoken, and OI flies you there, switches the layers on, finds what is live (flights, military aircraft, ships, quakes, fires, weather, news, cameras, satellites), marks it on the globe in cyan with the area it searched, lists it in cards you can click through, reads the markets, opens panels and starts forecasts, all on your own model key.

**OI Forecast**: a prediction engine inspired by the community-made [Pythia](https://github.com/jangles-byte/Pythia) and by [MiroFish](https://github.com/666ghj/MiroFish). From Pythia comes the idea of forecasting from the live world SKANDA already watches; from MiroFish, the method: cast the actors who shape an outcome and play them against each other in parallel simulated worlds. Ask a question and OI researches it from sources you can check (news, prices, prediction markets and the live feeds), runs the worlds, and has a report agent weigh the result against the crowd's price and a statistical baseline before it writes a calibrated forecast, every claim linked to its source. The whole run plays out on the globe as it happens.
- **Your own data**: add files (CSV, JSON, Markdown, text, logs, web pages) or paste up to 100,000 characters. The world model reads it once; or have every actor read it in every period, and quote it. The extra input tokens are shown before you run, on your own key.
- **Your own key**: OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, DeepSeek, xAI, Mistral or Qwen. Kept in your browser, sent per request in a header, never stored on the server.
- **REST API** under `/api/oi` with live Server-Sent Events, and an **MCP server** at `/api/mcp` so agents such as Hermes, Claude and Cursor can run predictions, steer them and read SKANDA intelligence. See the in-app docs at `/docs#oi`.

### Texas CCTV
Public TxDOT ITS snapshots are integrated with the existing camera markers, preview grid and viewer. Use `/api/cctv?region=texas` for Texas only; global and Texas location queries include the same source. District inventories are cached independently, with stale data retained during outages. Availability varies by district and camera; these are refreshing JPEG snapshots, not video streams.

Source: [TxDOT ITS](https://its.txdot.gov/its/District/DAL/cameras).

Run `npm test` for offline checks or `RUN_LIVE_TESTS=1 npx vitest run src/app/api/cctv/texas.test.ts` to check the public Texas inventory.

### RECON Toolkit
- **Port Scanner** — TCP connect scan with service fingerprinting
- **DNS Lookup** — Full record resolution (A, AAAA, MX, NS, TXT, CNAME)
- **WHOIS** — Domain/IP registration data (auto-cross-checked against OFAC SDN)
- **SSL/TLS Inspector** — Certificate chain analysis
- **IP Intelligence** — Geolocation, ASN, threat reputation (auto-cross-checked against OFAC SDN)
- **Vulnerability Scanner** — CVE lookup against NVD database
- **Crypto Wallet Trace** — BTC + ETH lookup (balance, tx history, OFAC SDN sanctions flag)
- **OFAC Sanctions Search** — query persons, organizations, vessels and aircraft against the US OFAC SDN list

### Live Broadcast Network
- **23 live 24/7 news streams** from global broadcasters
- Click any news dot on the map to open the live stream
- Feeds from NBC, CBS, ABC, Sky News, Al Jazeera, France 24, NHK, WION, and more

### Telegram OSINT Layer
- **Public-channel feed** scraped from the unauthenticated `t.me/s/<channel>` web preview — no Bot API token, no MTProto
- Default curated set of 5 channels (EN + RU/UA war reporting), overridable via `SKANDA_TELEGRAM_CHANNELS`
- Posts are geoparsed against a multilingual place dictionary (EN + Cyrillic + Arabic) and plotted on the map
- Click any cyan dot to read the post and jump to the original on Telegram

### Crypto Wallet Intelligence
- **BTC** lookups via [blockstream.info](https://blockstream.info) (Esplora API, keyless)
- **ETH** lookups via [Blockscout](https://github.com/blockscout/blockscout)'s public ETH instance (`eth.blockscout.com`, keyless)
- Every lookup is cross-checked against the OFAC SDN sanctioned-address list (mirrored from [`0xB10C/ofac-sanctioned-digital-currency-addresses`](https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses))
- Sanctioned wallets surface a red **SANCTIONED — OFAC SDN** badge in the RECON panel

### OFAC SDN Cross-Check
- Standalone `SANCTIONS` tab in the RECON toolkit — full-text search across persons, organisations, vessels and aircraft
- WHOIS and IP-intel routes auto-cross-check registrant / ASN-owner names against the SDN list and surface an inline alert
- Data sourced from [OpenSanctions](https://www.opensanctions.org) (CC-BY 4.0) — keyless, ~7 MB cached in-memory for 24h

### Conflict Zone Monitoring
- **15 conflict/tension zones** with severity-coded warning markers. The zones and their severity are a list kept by hand, not a live measurement, and each zone's popup says so
- Active Wars: Ukraine, Gaza, Sudan, Myanmar, DRC, Yemen
- High Tension: Syria, Lebanon, Sahel, Somalia, Red Sea
- Elevated: Taiwan Strait, Korean DMZ, Iraq, Ethiopia
- Each zone lists the current world-news headlines that mention it, with their outlet and link. Headlines are not plotted as points: a story names a place, not where something happened. For geocoded events, turn on the GDELT Events layer

### Performance Optimized
- **75% reduction in edge requests** vs initial release
- Aggressive polling relaxation (15-30 min intervals for stable data)
- Static data served from memory (zero external API calls for news feeds)
- `layerFetchedRef` prevents duplicate API requests

---

### Live conflict events

**Conflict Events** (under Threats) shows recent conflict events from one source, labelled on the map:

| Source | Needs | What it is |
| --- | --- | --- |
| ACLED | `ACLED_EMAIL`, `ACLED_PASSWORD` | Analyst-coded, weekly |
| UCDP | `UCDP_API_TOKEN`, `UCDP_VERSION` | Candidate events, monthly |
| GDELT | nothing | Machine-coded from news every 15 min; places approximate |

ACLED is preferred, then UCDP, then GDELT. **Conflict Zones** is a separate, hand-kept list and is marked as curated. API: `GET /api/conflict-events?days=7&limit=1000&bbox=w,s,e,n`.

### India coverage

The **INDIA** group in the layer panel needs no keys:

- **Warnings (IMD, NDMA):** current official CAP alerts from NDMA SACHET, the national gateway that IMD, state disaster authorities, CWC and INCOIS publish through. Alerts with an outline are drawn as areas coloured by severity. SACHET has no formal API, so SKANDA reads its public alert list. If that page changes, the layer reports an error rather than showing old data as new.
- **Earthquakes (NCS):** recent quakes from the National Center for Seismology's public table, which includes small Indian events that global networks miss. If the table can't be read, the layer switches to USGS (M2.5+ only) and says so.
- **Indian ports:** 17 major and large private ports are on the Maritime ports layer, marked curated, with live nearby-ship counts where AIS covers them.

Not included: Indian traffic cameras. I found no public camera feed that allows reuse, so none were added. Live AIS around India also needs a source beyond the free Baltic feed (see Live ships).

APIs: `GET /api/india/alerts`, `GET /api/india/quakes?min_magnitude=0`.

### Bring your own AI key (Mistral and others)

Every AI feature (OI Assist, OI Forecast, and the `/api/ai` overview, analysis and
briefing) works with a key you supply for Mistral, OpenAI, Anthropic, Google,
OpenRouter, Groq, DeepSeek, xAI or Qwen. Choose the engine and paste the key in
OI's model picker. The key stays in your browser and is sent with each request
(`X-OI-Provider`, `X-OI-Key`, optional `X-OI-Model`); the server never stores it.
Without one, `/api/ai` uses the server's Gemini keys, or a built-in heuristic.

### Satellite imagery

The **Satellite Imagery** layer (under Space) draws a NASA GIBS daily true-colour
composite under the map labels, with a product picker (MODIS Terra/Aqua, VIIRS
Suomi NPP/NOAA-20, and an experimental Sentinel-2 HLS layer), a date slider over
the last 60 days and an opacity control. No key is needed. These are daily
composites, not live imagery, and they are separate from the orbit-tracking
satellites layer.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Map engine | MapLibre GL JS (WebGL) |
| Tests | Vitest |
| Animation | Framer Motion |
| Icons | Lucide |
| Deployment | Docker, or any Node 22 host |

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `F` | Toggle flight layers |
| `E` | Toggle earthquakes |
| `S` | Toggle satellites |
| `D` | Toggle day/night |
| `Esc` | Close panels |

---

## Acknowledgements

**Public webcams** — the cameras in this layer are open data: each one is broadcast
publicly by whoever runs it, on their own site or their own channel. What the web
lacked was a catalogue of them.

[bekijkhet.nu](https://www.bekijkhet.nu/) is that catalogue, and it is the basis for
every camera in the layer. Bram and Annelies have kept it by hand since 2012, and
without their index these cameras would still be scattered across several hundred
unrelated sites with no way to find them.

SKANDA links every one of them straight through to the operator who runs it, which is
also how bekijkhet.nu asks to be read.

**OI** — the method behind OI follows [MiroFish](https://github.com/666ghj/MiroFish),
the open-source swarm-intelligence prediction engine: seed a parallel world from real
material, populate it with agents, let them interact while variables are injected, and
hand the simulation to a report agent. SKANDA rebuilds that method natively for its own
feeds and globe; no MiroFish code is used.

---

## Brand

The SKANDA emblem, app icons, banner and brand board are in [`public/brand/`](public/brand). Colours: Deep Navy `#0B1220`, Electric Cyan `#00D4FF`, Titanium Silver `#C0C6D4`, Graphite `#2A2F3A`, Military Teal `#2D6A73`. Wordmark in Orbitron, subtitle in Exo 2.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) first. Report security issues privately as described in [SECURITY.md](SECURITY.md).

## License and credits

SKANDA is created and maintained by **Shreyash** ([@shreyashsinghegi2-oss](https://github.com/shreyashsinghegi2-oss)) and released under the MIT License. See [LICENSE](LICENSE).

SKANDA began as a fork of [OSIRIS](https://github.com/simplifaisoul/osiris) by simplifaisoul (MIT). The original copyright notice is kept in [LICENSE](LICENSE). Some camera relays still use servers run by that project; see `.env.example`.
