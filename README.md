<div align="center">

<img src="public/brand/skanda-banner.jpg" alt="SKANDA: Spatio-temporal Knowledge Aggregation Network for Detection and Analysis, engineered by Shreyash" width="100%" />

# SKANDA

**Spatio-temporal Knowledge Aggregation Network for Detection and Analysis**

Real-time open-source intelligence on one globe · Engineered by **Shreyash**

[![CI](https://github.com/shreyashsinghegi2-oss/skanda/actions/workflows/ci.yml/badge.svg)](https://github.com/shreyashsinghegi2-oss/skanda/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-00D4FF?style=flat-square)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-0B1220?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-2D6A73?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-WebGL-C0C6D4?style=flat-square)](https://maplibre.org)
[![Tests](https://img.shields.io/badge/tests-2%2C000%2B-00D4FF?style=flat-square)](#development)

[What it is](#what-skanda-is) · [Author](#about-the-author) · [Live vs curated](#what-is-live-and-what-is-curated) · [Capabilities](#capabilities) · [Quick start](#quick-start) · [Configuration](#configuration) · [Architecture](#architecture) · [Repository structure](#repository-structure) · [Roadmap](#roadmap) · [Research paper](#research-paper)

<img src="docs/screenshots/globe.jpg" alt="SKANDA globe with public cameras, conflict zones and submarine cables" width="100%" />

</div>

> **Attribution:** SKANDA is built on top of [OSIRIS](https://github.com/simplifaisoul/osiris) by simplifaisoul (MIT License). See the LICENSE file for original copyright.

## What I Built on Top of OSIRIS

- 21 new test files (increasing test suite from 200 to 221 files)
- AIS Ship Tracking
- India-specific Feeds (NDMA warnings)
- 24-Hour Replay
- BYOK AI integrations

---

## What SKANDA is

The signals that matter in a crisis are public but scattered. Ship positions, flights, earthquakes, official warnings, conflict reports, satellite images and news each live on a different website, in a different format, on a different clock. Putting them together by hand takes hours, and by then the picture has changed.

**SKANDA puts them on one live globe.** It pulls dozens of open data feeds, normalises them on its own server, and draws them with the GPU so tens of thousands of objects stay smooth. Every layer says where its data comes from and whether it is **live, delayed, curated or estimated**, so you always know how far to trust what you see.

### Who it helps

| You are | SKANDA helps you |
| --- | --- |
| **An OSINT analyst or journalist** | Check a claim against ships, flights, quakes, cameras and imagery in one place, with every source cited |
| **A disaster-response or civil-defence team** | Watch official warnings and earthquakes, draw your district and get alerted when something happens inside it |
| **A maritime or logistics operator** | Follow vessels near ports and chokepoints, and replay the last 24 hours |
| **A researcher or student** | Explore conflict, hazard and infrastructure data with an open API and your own AI model |
| **A developer** | Build on 75+ documented HTTP endpoints and an MCP server instead of wiring each feed yourself |

### How it works, in one line

**Watch** what is happening now → **Remember** what happened → **Warn** you when it happens where you care → **Understand** it with AI on your own key.

---

## About the author

<table>
  <tr>
    <td width="160"><img src="public/team/shreyash-avatar.webp" alt="Shreyash, creator of SKANDA" width="140" /></td>
    <td>
      <b>Shreyash</b> designed and built SKANDA and maintains it.<br/>
      <i>Engineered by Shreyash.</i><br/><br/>
      GitHub: <a href="https://github.com/shreyashsinghegi2-oss">@shreyashsinghegi2-oss</a><br/>
      In the app: the <code>/about</code> page has the developer profile, and <code>/paper</code> has the full research paper.
    </td>
  </tr>
</table>

---

## What is live and what is curated

Every layer in the app carries one of these labels, and every popup names its source.

| Feature | Status | Notes |
| --- | --- | --- |
| Aircraft | Live | adsb.lol keyless; OpenSky key raises limits |
| AIS ships with trails, type filters and popups | Live, partial coverage | Digitraffic (Baltic) and Open Waters (seas around India) keyless; aisstream.io with a key until 31 Dec 2026 |
| Ports and chokepoints, including 17 Indian ports | Curated | Shown where no live AIS covers an area |
| Satellite imagery, 60-day date slider | Live, daily | NASA GIBS |
| Satellites in orbit | Live, computed | CelesTrak and SatNOGS orbital elements |
| Earthquakes, fires, severe weather, wind, rain | Live | USGS, NASA FIRMS, NASA EONET, GDACS, NOAA, RainViewer |
| India warnings and earthquakes | Live | NDMA SACHET CAP alerts; NCS, with USGS fallback that says so |
| Conflict events | Live, places approximate | GDELT keyless; ACLED or UCDP with a free key |
| Conflict zones | Curated | Hand-kept list |
| Area alerts | Live | Telegram or webhook |
| 24-hour replay | Recorded | Snapshots on a schedule you run |
| OI Assist and OI Forecast | Your own AI key | Key stays in the browser |

---

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/start-screen.jpg" alt="SKANDA start screen" /><br/><sub><b>Start screen.</b> The SKANDA emblem and full name while the feeds connect.</sub></td>
    <td width="50%"><img src="docs/screenshots/india-layers.jpg" alt="India layer group" /><br/><sub><b>India group.</b> Official IMD and NDMA warnings and NCS earthquakes, keyless.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/satellite-imagery.jpg" alt="Satellite imagery controls" /><br/><sub><b>Satellite imagery.</b> NASA GIBS daily composites with a product picker, 60-day date slider and opacity.</sub></td>
    <td><img src="docs/screenshots/replay.jpg" alt="24h replay bar" /><br/><sub><b>24h replay.</b> Scrub back through recorded ship and aircraft positions.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/draw-and-alerts.jpg" alt="Drawing tools" /><br/><sub><b>Draw an area.</b> Measure it, see what is inside, and turn it into an alert.</sub></td>
    <td><img src="docs/screenshots/ai-assistant.jpg" alt="OI assistant" /><br/><sub><b>OI assistant.</b> Ask in plain words and it works the map for you, on your own AI key.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/api-docs.jpg" alt="Built-in API documentation" /><br/><sub><b>Built-in docs.</b> Every endpoint the dashboard uses is documented at <code>/docs</code> and open to you.</sub></td>
  </tr>
</table>

<sub>Captured from the running app in a sandbox without internet map tiles or live feeds. The basemap here is a simple offline outline of countries, and layers that need live data (ships, aircraft, imagery tiles, replay history) are empty. On a normal deployment the full dark basemap and live data appear.</sub>

---

## Capabilities

### Watch: live situational awareness

| Domain | What you see | Sources (keyless unless noted) |
| --- | --- | --- |
| **Aviation** | Commercial, private, government and military aircraft | adsb.lol, OpenSky (optional key) |
| **Maritime** | Live AIS ships with trails and type filters, ports, chokepoints | Digitraffic (Baltic), Open Waters (India, partial), aisstream.io (key) |
| **Space** | Satellites in orbit, solar weather | CelesTrak, NOAA SWPC |
| **Satellite imagery** | Daily true colour with a 60-day date slider | NASA GIBS |
| **Hazards** | Earthquakes, active fires, severe weather, wind and rain | USGS, NASA FIRMS, NASA EONET, GDACS, NOAA, RainViewer |
| **Conflict** | Live conflict events, plus a hand-kept list of conflict zones (marked curated) | GDELT; ACLED or UCDP with a free key |
| **Cameras** | 17,000+ public traffic and city cameras | Transport agencies worldwide |
| **Infrastructure** | Submarine cables, internet outages | Public cable maps, Cloudflare Radar (optional key) |
| **News** | Live news streams and geolocated headlines | Public broadcasters and RSS |

### Remember: 24-hour replay

SKANDA records ship and aircraft snapshots every few minutes and lets you scrub back through the last 24 hours. Use it to see where a vessel was before it went dark, or how traffic moved around an incident. Recording runs on a schedule you control (`POST /api/history/record`).

### Warn: area alerts

Draw any area on the map and SKANDA watches it for you. When a new earthquake, fire, aircraft or ship appears inside, it sends you a message on **Telegram** or to any **webhook**. Duplicate alerts are suppressed, and the alert store can be swapped for your own.

### Understand: AI on your own key

**OI Assist**: talk to the map (press O). Ask in words, typed or spoken, and OI flies you there, switches the layers on, finds what is live (flights, military aircraft, ships, quakes, fires, weather, news, cameras, satellites), marks it on the globe in cyan with the area it searched, lists it in cards you can click through, reads the markets, opens panels and starts forecasts, all on your own model key.

**OI Forecast**: a prediction engine inspired by the community-made [Pythia](https://github.com/jangles-byte/Pythia) and by [MiroFish](https://github.com/666ghj/MiroFish). From Pythia comes the idea of forecasting from the live world SKANDA already watches; from MiroFish, the method: cast the actors who shape an outcome and play them against each other in parallel simulated worlds. Ask a question and OI researches it from sources you can check (news, prices, prediction markets and the live feeds), runs the worlds, and has a report agent weigh the result against the crowd's price and a statistical baseline before it writes a calibrated forecast, every claim linked to its source. The whole run plays out on the globe as it happens.
- **Your own data**: add files (CSV, JSON, Markdown, text, logs, web pages) or paste up to 100,000 characters. The world model reads it once; or have every actor read it in every period, and quote it. The extra input tokens are shown before you run, on your own key.
- **Your own key**: OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, DeepSeek, xAI, Mistral or Qwen. Kept in your browser, sent per request in a header, never stored on the server.
- **REST API** under `/api/oi` with live Server-Sent Events, and an **MCP server** at `/api/mcp` so agents such as Hermes and Cursor can run predictions, steer them and read SKANDA intelligence. See the in-app docs at `/docs#oi`.

### India coverage

The **INDIA** group in the layer panel needs no keys:

- **Warnings (IMD, NDMA):** current official CAP alerts from NDMA SACHET, the national gateway that IMD, state disaster authorities, CWC and INCOIS publish through. Alerts with an outline are drawn as areas coloured by severity. If the source page changes, the layer reports an error rather than showing old data as new.
- **Earthquakes (NCS):** recent quakes from the National Center for Seismology, including small Indian events that global networks miss. If NCS can't be read, the layer switches to USGS (M2.5+) and says so.
- **Indian ports:** 17 major and large private ports on the Maritime layer, marked curated, with nearby-ship counts where AIS covers them.

APIs: `GET /api/india/alerts`, `GET /api/india/quakes?min_magnitude=0`.

### Conflict events

| Source | Needs | What it is |
| --- | --- | --- |
| ACLED | `ACLED_EMAIL`, `ACLED_PASSWORD` | Analyst-coded, weekly |
| UCDP | `UCDP_API_TOKEN`, `UCDP_VERSION` | Candidate events, monthly |
| GDELT | nothing | Machine-coded from news every 15 min; places approximate |

ACLED is preferred, then UCDP, then GDELT. API: `GET /api/conflict-events?days=7&limit=1000&bbox=w,s,e,n`.

### OSINT toolkit (RECON)

- **Port Scanner** — TCP connect scan with service fingerprinting
- **DNS Lookup** — Full record resolution (A, AAAA, MX, NS, TXT, CNAME)
- **WHOIS** — Domain/IP registration data (auto-cross-checked against OFAC SDN)
- **SSL/TLS Inspector** — Certificate chain analysis
- **IP Intelligence** — Geolocation, ASN, threat reputation (auto-cross-checked against OFAC SDN)
- **Vulnerability Scanner** — CVE lookup against NVD database
- **Crypto Wallet Trace** — BTC + ETH lookup (balance, tx history, OFAC SDN sanctions flag)
- **OFAC Sanctions Search** — query persons, organizations, vessels and aircraft against the US OFAC SDN list

### Built for trust and speed

- **Every source labelled** as live, delayed, curated or estimated, with attribution in each popup.
- **GPU rendering** of every map object through WebGL, not the DOM.
- **Caching, de-duplication and back-off** on every upstream feed, so free APIs are not hammered and a failed source never shows stale data as new.
- **Keys stay yours.** Server keys live in your environment; AI keys stay in your browser.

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

---

## Configuration

Everything is optional. With no keys, SKANDA still shows aircraft, Baltic ships, ships around India (where community receivers hear them), satellites, earthquakes, fires, weather, imagery, India warnings, GDELT conflict events, cameras and news. Keys unlock the rest. Server keys go in `.env` / `.env.local` (see [.env.example](.env.example)). AI keys are entered in the app and stay in the browser.

| Variable | Unlocks | Cost | Get it |
| --- | --- | --- | --- |
| `BASEMAP_URL`, `BASEMAP_TILESET` | Your own vector basemap (otherwise the free OpenFreeMap dark map is used) | Free, self-hosted | [Martin](https://martin.maplibre.org) + [Protomaps](https://protomaps.com) |
| `NEXT_PUBLIC_SITE_URL` | Correct share links and page metadata | Free | Your domain |
| `AIS_API_KEY` | Global live ships (until 31 Dec 2026) | Free | [aisstream.io](https://aisstream.io) |
| `AIS_DIGITRAFFIC` | Set `off` to disable the keyless Baltic feed | Free | No signup |
| `AIS_OPENWATERS` | Set `off` to disable the keyless Open Waters feed for the seas around India | Free for personal use | No signup |
| `OPENWATERS_CONTACT` | Your URL or email, sent in the User-Agent as Open Waters requires | Free | Your own |
| `OPENWATERS_API_KEY`, `OPENWATERS_BBOXES` | Higher Open Waters limits; your own areas instead of India | Free personal token | [openwaters.io/ais](https://openwaters.io/ais/) |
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

**Your own AI key:** open the OI panel, pick an engine such as Mistral and paste your key. Get a Mistral key at [console.mistral.ai](https://console.mistral.ai).

---

## Architecture

```mermaid
flowchart LR
  subgraph Sources["Open data sources"]
    A1[ADS-B and OpenSky]
    A2[AIS: Digitraffic, Open Waters, aisstream]
    A3[USGS, NCS, NDMA SACHET]
    A4[NASA GIBS, FIRMS, EONET]
    A5[GDELT, ACLED, UCDP]
    A6[Cameras, news, RSS]
  end
  subgraph Server["SKANDA server (Next.js API routes)"]
    N[Normalise and label]
    C[Cache, de-duplicate, back off]
    H[(24h history)]
    AL[Area alert engine]
  end
  subgraph Client["Browser"]
    M[MapLibre GL globe, WebGL]
    P[Panels, layer controls]
    OI[OI assistant, your AI key]
  end
  Sources --> N --> C --> M
  C --> H --> M
  C --> AL --> T[Telegram / webhook]
  P --> M
  OI --> M
  C --> API[REST API and MCP server]
```

- **Server:** Next.js 16 API routes fetch each source, convert it to one shape, label it, cache it and expose it under `/api/*`. The same API serves the dashboard, your scripts and AI agents.
- **Client:** a MapLibre GL globe draws every layer with the GPU. Panels and controls are React.
- **Storage:** alert rules and replay snapshots are files on disk by default (`ALERTS_DATA_FILE`, `HISTORY_DIR`), behind an interface you can swap.

### How a layer is built

Every layer follows the same path, so adding one is predictable:

1. **Route** under `src/app/api/<layer>/route.ts` fetches the source, normalises it to one shape, labels its status, caches it and backs off on 429s. On upstream failure it returns a non-2xx status with an `error` key.
2. **Client hook** fetches the route for the current viewport.
3. **Toggle** in the layer panel (`src/components/LayerPanel.tsx`).
4. **Rendering** as a MapLibre GL WebGL layer in `src/components/SkandaMap.tsx`, never DOM markers for large sets.
5. **Popup** that shows the fields, the source and the live/curated label.

### Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Map engine | MapLibre GL JS (WebGL) |
| Tests | Vitest |
| Animation | Framer Motion |
| Icons | Lucide |
| Deployment | Docker, or any Node 22 host |

---

## Repository structure

| Path | What lives there |
| --- | --- |
| `src/app/page.tsx` | The live map console at `/` |
| `src/app/about`, `src/app/paper` | Developer landing page and the research paper |
| `src/app/docs` | Built-in API documentation at `/docs` |
| `src/app/api/*` | One route group per feed (`aircraft`, `maritime`, `imagery`, `alerts`, `history`, `conflict-events`, `india`, `oi`, `mcp`, …) |
| `src/components` | React UI: map, layer panel, imagery and replay bars, alert form, OI and RECON panels, landing page |
| `src/lib` | Shared logic: `ais/` feeds and store, `alerts/` engine and notifiers, `history/` snapshot store, source cache, AI engines |
| `intel/` | Optional entity-resolution service (OpenSanctions, Wikidata) |
| `public/` | Brand assets, icons, map styles, paper PDF, developer portrait |
| `docs/` | `RESEARCH_PAPER.md` and README screenshots |
| `tools/` | Build scripts for the map worker, place index and camera catalogues |
| `Dockerfile`, `docker-compose.yml`, `nginx/` | Self-hosting |

Tests sit next to the code they cover as `*.test.ts`.

---

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `O` | Open the OI assistant |
| `L` | Show or hide the layer panel |
| `S` | Search places |
| `R` | Reset the view |
| `G` | Switch between 3D globe and 2D map |
| `M` | Markets panel |
| `I` | RECON toolkit |
| `F` | Full screen |
| `Esc` | Close panels |

---

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build and server |
| `npm test` | Unit tests (Vitest, 2,000+ tests) |
| `npm run test:live` | Tests against the real upstream services |
| `npx tsc --noEmit` | Type check |

Every pull request is type-checked and tested in CI.

---

## Roadmap

- [x] Live AIS ships with trails and type filters
- [x] NASA GIBS satellite imagery with a date slider
- [x] Area alerts to Telegram and webhooks
- [x] 24-hour replay of ships and aircraft
- [x] Live conflict events (GDELT, ACLED, UCDP)
- [x] India coverage: official warnings, NCS earthquakes, ports
- [x] Every AI feature on your own key (Mistral and others)
- [ ] A worldwide free AIS source to replace aisstream.io after 31 December 2026
- [x] Live ship coverage around Indian waters (Open Waters, keyless; partial, depends on community receivers)
- [ ] Indian public cameras, where a reusable feed exists
- [x] `/about` landing page with the developer profile, and the research paper at `/paper`
- [ ] Login protection for the RECON scanning tools
- [ ] Database-backed alerts and history for multi-instance and serverless deployments
- [ ] Hosted public demo

---

## Research paper

The design, data sources, safeguards and limits of SKANDA are written up in a research paper by Shreyash: read it in the app at `/paper`, as Markdown in [`docs/RESEARCH_PAPER.md`](docs/RESEARCH_PAPER.md), or as a [PDF](public/files/skanda-research-paper.pdf). No user study or field evaluation has been done yet; the paper describes the software as built and tested.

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

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) first.

- New data sources are the most useful contribution. Follow [How a layer is built](#how-a-layer-is-built).
- Prefer free or keyless sources, respect each provider's terms and rate limits, and label curated, delayed or approximate data as such.
- Add Vitest tests for every new route; tests that call live services run only under `npm run test:live`.
- The RECON scanning tools are for authorised use only. Do not widen them without authentication.

Report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

SKANDA is created and maintained by **Shreyash** ([@shreyashsinghegi2-oss](https://github.com/shreyashsinghegi2-oss)) and released under the MIT License. See [LICENSE](LICENSE).
