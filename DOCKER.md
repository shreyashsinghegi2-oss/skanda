# Self-Hosting SKANDA with Docker

SKANDA ships as a self-contained Next.js standalone build. This guide covers
running it with Docker / Docker Compose, deploying it as a [CasaOS](https://casaos.io)
app, and configuring the optional API keys.

> **TL;DR:** SKANDA runs fully **without any API keys**. All core feeds
> (aviation, satellites, fires, earthquakes, weather, news, CVEs) use public
> keyless sources. Keys only matter for the optional RECON scanner backend and
> for raising rate limits on a few feeds.

---

## 1. Docker Compose (recommended)

```bash
git clone https://github.com/shreyashsinghegi2-oss/skanda.git
cd skanda

# optional: configure keys / scanner backend
cp .env.template .env        # then edit .env

docker compose up -d
```

Open <http://localhost:3000>.

What the compose file does:

- **`build:`** — compose builds the image locally from the `Dockerfile`, so
  you always run the code you just cloned. To run the prebuilt registry image
  instead, add `image: ghcr.io/shreyashsinghegi2-oss/skanda:latest` to the `skanda`
  service and drop the `build:` block.
- **`env_file: .env` (`required: false`)** — if a `.env` file exists its
  values are injected into the container; if it's missing, SKANDA still starts
  with the keyless feeds.
- **`ports: ${SKANDA_PORT:-3000}:3000`** — the web UI. The container always
  listens on 3000; the published **host** port is `SKANDA_PORT` (default
  `3000`). Set `SKANDA_PORT` in `.env` to remap it, e.g. `SKANDA_PORT=3005`
  when 3000 is already in use — no need to edit the compose file.
- **`restart: unless-stopped`** — survives reboots.

Common commands:

```bash
docker compose logs -f          # follow logs
docker compose up -d --build    # rebuild locally after pulling new code
docker compose down             # stop & remove
```

### Pull the prebuilt image from GHCR

A prebuilt image for `linux/amd64` and `linux/arm64` is published to the GitHub
Container Registry on every push to `master` and every `v*.*.*` tag, so you can
run SKANDA without building anything:

```bash
docker pull ghcr.io/shreyashsinghegi2-oss/skanda:latest   # or a pinned tag, e.g. :0.1.0
docker run -d --name skanda \
  -p 3005:3000 --env-file .env --restart unless-stopped \
  ghcr.io/shreyashsinghegi2-oss/skanda:latest
```

The package is public — no `docker login` is required to pull it.

### Plain `docker run`

```bash
docker build -t skanda:latest .
docker run -d --name skanda -p 3000:3000 --env-file .env --restart unless-stopped skanda:latest
```

### Image details

Multi-stage build on `node:22-alpine`, runs as a non-root user (`nextjs`,
uid 1001), serves Next.js standalone via `node server.js` on port 3000.
Final image is ~220 MB. Build excludes `node_modules`, `.next`, `.git` and the
repo's large `*.diff` artifacts via `.dockerignore`.

---

## 2. CasaOS

The compose file includes an `x-casaos:` metadata block (title, description,
icon, port map, env descriptions) that plain Docker Compose ignores but CasaOS
reads.

**Install:**

1. On the CasaOS host, clone the repo somewhere persistent (e.g.
   `/DATA/AppData/skanda`).
2. CasaOS dashboard → **`+`** → **Install a customized app** → paste the
   contents of `docker-compose.yml`.
   *(or simply run `docker compose up -d` from the cloned directory).*
3. SKANDA appears on the dashboard with its icon, reachable on host port
   `3000` (or whatever `SKANDA_PORT` you set in `.env`).

The app icon is the SKANDA emblem in
`public/casaos-icon.png` (512×512 PNG), referenced by the `icon:` URL in the
metadata.

> CasaOS stores imported compose files under `/var/lib/casaos/apps/`, so a
> relative `build:` context may not resolve there. If importing the YAML
> directly, either build/tag `skanda:latest` first
> (`docker build -t skanda:latest /path/to/skanda`) or replace the `build:`
> block with `image: ghcr.io/shreyashsinghegi2-oss/skanda:latest`.

---

## 3. API keys & data sources

Copy `.env.template` to `.env` and fill in only what you need.

### What the code actually reads today

| Variable | Purpose | Required for |
|----------|---------|--------------|
| `SCANNER_URL` | RECON scanner backend base URL (e.g. `http://scanner:7700`) | RECON toolkit (quick/ssl/headers/rdns/subdomains/tech/whois/geoloc/vuln) |
| `SCANNER_KEY` | Shared secret; **must equal the key set on the scanner backend** | RECON toolkit |

Without `SCANNER_URL`/`SCANNER_KEY` the RECON endpoints return `503` and the
rest of SKANDA works normally. Generate a key with `openssl rand -hex 32`.

### Live ships (AIS)

The Maritime layer's vessels come from server-side AIS feeds. The container
must stay running for them to fill in: it holds the websocket and a short
in-memory history (trails of about the last hour).

| Variable | Default | What it does |
|----------|---------|--------------|
| `AIS_API_KEY` | empty | aisstream.io key for global terrestrial AIS. **aisstream.io has announced it shuts down on 31 Dec 2026, and new keys can't be created**; after that date the feed turns itself off. Get it at <https://aisstream.io/> → **API Keys**. |
| `AIS_DIGITRAFFIC` | on | Keyless Fintraffic Digitraffic feed (Finland and the Baltic Sea, about a minute behind, CC BY 4.0). Set `off` to disable. |
| `AIS_OPENWATERS` | on | Keyless [Open Waters AIS](https://openwaters.io/ais/) feed for the seas around India, polled every 2 minutes in five boxes of 100 square degrees. Coverage depends on community receivers and is partial; the map credits it as its terms ask. Free for personal use; commercial use needs a paid plan or a contributing receiver. Set `off` to disable. |
| `OPENWATERS_CONTACT` | `NEXT_PUBLIC_SITE_URL` | URL or email sent in the User-Agent; Open Waters requires one. |
| `OPENWATERS_API_KEY` | empty | Optional free personal token (raises the area per request to 400 square degrees). |
| `OPENWATERS_BBOXES` | India | Your own areas: `minLat,minLon,maxLat,maxLon;…`, each at most 100 square degrees (400 with a token). |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Public address of the deployment, for page metadata and share links. |
| `NEXT_PUBLIC_ARTHAMIND_URL` | `https://artha-bench-pro.vercel.app` | Where the "Arthamind" buttons go (https only). Read at build time. |

With neither feed live, the layer still shows the curated ports and
chokepoints, and says so in the layer panel.

### Area alerts

| Variable | Default | What it does |
|----------|---------|--------------|
| `ALERTS_ADMIN_TOKEN` | empty (alerts off) | Bearer token every `/api/alerts` call needs. Generate with `openssl rand -hex 32`. |
| `TELEGRAM_BOT_TOKEN` | empty | Bot token from @BotFather, for Telegram delivery. Add the bot to the chat first. |
| `ALERTS_DATA_FILE` | `./data/alerts.json` | Where rules and the 24-hour "already notified" list are kept. Put it on a volume. |

Run the check from cron, for example every 5 minutes:

```bash
curl -fsS -X POST -H "Authorization: Bearer $ALERTS_ADMIN_TOKEN" http://localhost:3000/api/alerts/check
```

Webhooks must be `https` and may not point at private or internal addresses.

### 24-hour replay

`POST /api/history/record` takes one ship and one aircraft snapshot. It needs the
same `ALERTS_ADMIN_TOKEN`. Schedule it every 5 minutes next to the alert check:

```bash
curl -fsS -X POST -H "Authorization: Bearer $ALERTS_ADMIN_TOKEN" http://localhost:3000/api/history/record
```

Snapshots go to `HISTORY_DIR` (default `./data/history`, one file per hour, kept
for 24 hours; roughly 1–3 MB per hour per layer at a few thousand objects).
The **24h Replay** layer (under Maritime) plays them back for ships or aircraft.

### India layers

The **INDIA** layers (official warnings from NDMA SACHET, NCS earthquakes) need
no keys. The server must be able to reach `sachet.ndma.gov.in`,
`riseq.seismo.gov.in` and, as a fallback, `earthquake.usgs.gov`.

### Live conflict events

The **Conflict Events** layer (under Threats) works with no key, using GDELT.
To use analyst-coded data instead, set `ACLED_EMAIL` and `ACLED_PASSWORD`
(free myACLED account), or `UCDP_API_TOKEN` and `UCDP_VERSION` (free UCDP
token). ACLED is preferred, then UCDP, then GDELT. The layer's status line
names the source in use and whether a preferred one was unavailable.

### Optional keys (reserved / for higher rate limits)

These are documented for completeness and forward-compatibility. The current
data routes use **keyless** public feeds, so these are not consumed yet — set
them only if you extend the relevant route or hit rate limits.

| Variable | Service | How to get it (all free) |
|----------|---------|--------------------------|
| `FIRMS_API_KEY` | NASA FIRMS active fires | Enter an email at <https://firms.modaps.eosdis.nasa.gov/api/map_key/> — the `MAP_KEY` is emailed instantly. Limit 5000 req / 10 min. |
| `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET` | OpenSky aviation | Create an account at <https://opensky-network.org/>, open **Account → API client**, create a client and copy id/secret. **OAuth2 only since March 2025** (username/password auth removed). |
| `N2YO_API_KEY` | N2YO satellites | Register at <https://www.n2yo.com/login/register/>, then **Profile → generate API key**. Limit 1000 req / hour; key can't be regenerated. |

### Optional keys for Live Transit

The **Live Buses & Transit** layer needs no key: it reads 185 operators' own
GTFS-Realtime feeds, including all of Great Britain and New York City. Each
variable below adds an operator that publishes only behind a free sign-up. The
key stays on the server; without it that operator is simply not shown.

| Variable | Adds | Get a key |
|----------|------|-----------|
| `TRANSIT_WMATA_KEY` | Washington DC Metrobus and Metrorail | <https://developer.wmata.com/> |
| `TRANSIT_511_KEY` | San Francisco Bay Area, every operator | <https://511.org/open-data/token> |
| `TRANSIT_TRIMET_KEY` | Portland TriMet | <https://developer.trimet.org/appid/registration/> |
| `TRANSIT_TRANSLINK_KEY` | Metro Vancouver TransLink buses (a key allows 1,000 requests a day, so it is read every 90 s) | <https://developer.translink.ca/Account/Register> |
| `TRANSIT_STM_KEY` | Montréal STM | <https://portail.developpeurs.stm.info/> |
| `TRANSIT_NTA_KEY` | All of Ireland | <https://developer.nationaltransport.ie/> |
| `TRANSIT_TRAFIKLAB_KEY` | Stockholm SL | <https://developer.trafiklab.se/> |
| `TRANSIT_TFNSW_KEY` | Sydney buses, trains, metro, ferries and light rail | <https://opendata.transport.nsw.gov.au/> |
| `TRANSIT_METLINK_KEY` | Wellington Metlink | <https://opendata.metlink.org.nz/> |
| `TRANSIT_AT_KEY` | Auckland Transport | <https://dev-portal.at.govt.nz/> |

A refused key shows as "key refused" on that operator in `/api/transit`.

> Keep `.env` out of version control — it is already in `.gitignore`. Only
> `.env.template` (no secrets) is committed.

### Optional runtime overrides

| Variable | Purpose | Default |
|----------|---------|---------|
| `SKANDA_TELEGRAM_CHANNELS` | Comma-separated list of public Telegram channel usernames (no `@`) to scrape for the **Telegram OSINT** map layer. Overrides the curated default set. | `osintdefender,insiderpaper,aljazeeraenglish,nexta_live,war_monitor` |
| `SKANDA_PORT` | Host port the compose file publishes (container itself always listens on 3000). | `3000` |

### Keyless sources (no configuration needed)

Aviation → `adsb.lol` · Satellites → `celestrak.org` (TLE) · Fires →
NASA FIRMS open-data CSV · Earthquakes → USGS · Weather → NASA EONET · Space
weather → NOAA SWPC · CVEs → NVD · News → public RSS / HLS streams · CCTV →
public traffic-authority feeds · Crypto (BTC) → `blockstream.info` · Crypto
(ETH) → `eth.blockscout.com` ([Blockscout](https://github.com/blockscout/blockscout)
open-source explorer) · OFAC SDN sanctions → [OpenSanctions](https://www.opensanctions.org)
mirror (CC-BY 4.0) · Telegram OSINT → public `t.me/s/<channel>` web preview.
