# SKANDA: An Open-Source Spatio-temporal Intelligence Platform for Public-Interest Situational Awareness

**Shreyash** · December 5, 2026

*SKANDA: Spatio-temporal Knowledge Aggregation Network for Detection and Analysis. Engineered by Shreyash. Source code: [github.com/shreyashsinghegi2-oss/skanda](https://github.com/shreyashsinghegi2-oss/skanda), MIT License.*

## Abstract

SKANDA is an open-source web platform that puts dozens of public, real-time data feeds on one interactive 3D globe. It shows aircraft, ships, earthquakes, wildfires, official disaster warnings, conflict events, satellite imagery and public cameras side by side, and labels every layer as live, delayed, curated or estimated. The aim is to cut the time it takes a person to build a trustworthy picture of a place or an event from hours of tab-switching to minutes.

This paper describes why SKANDA was built, who it is for, and how it works. It covers the system architecture, a source-by-source account of the data and its limits, the alerting, replay and AI features, the ethical safeguards, and the work still to do. SKANDA extends the MIT-licensed OSIRIS dashboard with live vessel tracking, satellite imagery, area alerts, 24-hour replay, live conflict data, India-specific hazard coverage and bring-your-own-key AI.

No user study or field evaluation has been carried out yet. Every claim here describes the software as built and tested, not measured outcomes in the field.

**Keywords:** open-source intelligence (OSINT), situational awareness, geospatial visualisation, AIS, disaster response, data provenance, WebGL, India.

## 1. Introduction

The information that matters in a fast-moving event is mostly public, but it is scattered. Ship positions, flight tracks, earthquake catalogues, government warnings, conflict reports, satellite images and news each sit on a different website, in a different format, updated on a different clock. SKANDA exists to bring them into one place, in one consistent shape, with an honest label on each.

### 1.1 Problem statement

A person trying to understand what is happening at a location today faces four problems:

1. **Fragmentation.** Each domain (aviation, maritime, seismic, fire, weather, conflict) has its own portal, map projection and data format.
2. **Unknown freshness.** It is often unclear whether a dot on a map is live, an hour old, or a hand-drawn estimate. Treating stale or curated data as live leads to wrong conclusions.
3. **No memory and no warning.** Most public viewers show only the present. They cannot replay the last day, and they cannot tell you when something enters an area you care about.
4. **Cost and lock-in.** Commercial intelligence and fleet-tracking platforms that solve these problems are priced for governments and large firms, and they keep the data and the method closed.

### 1.2 Purpose

SKANDA's purpose is to give individuals and small teams a free, transparent and self-hostable tool for public-interest situational awareness. Its design follows four principles:

- **One globe, many sources.** Every feed is normalised on the server into a common shape and drawn together.
- **Provenance first.** Every layer states its source and whether it is live, delayed, curated or estimated.
- **Free by default.** Most layers need no API key. Optional free keys unlock more, and the code prefers them when present.
- **The user keeps control.** It runs on the user's own server, and AI keys stay in the user's browser.

### 1.3 Contributions

Building on OSIRIS, SKANDA adds:

- Live AIS vessel tracking with type filters, trails and detailed popups, with keyless fallbacks.
- A satellite imagery overlay from NASA GIBS with a 60-day date slider, kept separate from orbit tracking.
- Area alerts delivered by Telegram and webhook, behind a swappable storage interface.
- 24-hour replay of ship and aircraft positions.
- Live conflict events from GDELT, ACLED or UCDP, clearly separated from curated zones.
- India coverage: official NDMA SACHET warnings (which carry IMD alerts), NCS earthquakes and 17 Indian ports.
- Bring-your-own-key AI across all assistant features, including Mistral, with keys never stored on the server.

## 2. How SKANDA helps people

SKANDA is useful wherever someone needs to see several kinds of public data about one place at one time. The scenarios below describe how its features fit each kind of user. They are illustrations of intended use, not reports of deployments.

| User | Typical question | SKANDA features that help |
| --- | --- | --- |
| Disaster-response and civil-defence teams | Is my district affected, and what is happening there now? | NDMA SACHET warnings, NCS and USGS quakes, NASA FIRMS fires, GDACS and EONET events, area alerts to Telegram |
| Journalists and fact-checkers | Does this claim match what public data shows? | Ships, flights, quakes, imagery by date and cameras in one view, each with its source cited |
| Maritime and logistics operators | Which vessels are near this port or chokepoint, and where were they earlier? | Live AIS with type filters and trails, Indian ports, 24-hour replay |
| Border and coastal-awareness analysts | What moved through this area in the last day? | Area alerts on ships and aircraft, replay, imagery comparison across dates |
| Researchers | How are conflict events or hazards distributed? | GDELT, ACLED and UCDP events, documented REST API and MCP server |
| Students and educators | How do global systems like shipping, aviation and seismology work? | A free, visual, explorable globe with honest data labels |

### 2.1 Disaster response

In the first hours of a cyclone, flood or earthquake, responders need official warnings, the location and size of shocks, and the state of fires and weather. SKANDA draws NDMA SACHET alerts as areas coloured by severity, lists recent NCS earthquakes including small Indian events that global networks may miss, and overlays NASA fire detections and the latest daily satellite image. A team can draw its district once and receive a Telegram message when a new quake or fire appears inside it.

### 2.2 Journalism and verification

Verification depends on cross-checking. A reporter testing a claim about a ship, a strike or a fire can open the date in the imagery slider, check whether AIS shows a vessel there, look for aircraft or fire detections, and see conflict reports for the same place. Because every layer is labelled live, delayed or curated, the reporter can say exactly what the evidence is and how fresh it is.

### 2.3 Maritime and border awareness

The vessel layer shows ship name, MMSI, speed, course and destination, with a short trail of recent positions. The 24-hour replay shows where a vessel was before it stopped transmitting. Area alerts can watch a harbour mouth or a stretch of coast for ships or aircraft entering it. Coverage is limited by which public AIS receivers can hear the area, and that limit is shown in the interface (see Section 5).

### 2.4 Research and education

All data SKANDA uses is exposed through more than 75 documented HTTP endpoints at `/docs` and through an MCP server, so researchers can script against the same normalised data the map uses. For teaching, a single globe that shows aviation, shipping, seismology and space together makes abstract systems visible.

## 3. Related work and lineage

SKANDA sits between single-domain public viewers and closed commercial platforms.

- **Single-domain viewers.** Flight trackers, ship trackers, NASA Worldview (the official front end to GIBS imagery) and the USGS earthquake map each do one domain well. None combines domains or lets the user set alerts across them.
- **Conflict and event dashboards.** ACLED, UCDP and GDELT publish their own explorers. They are strong on events but do not show the physical context (vessels, aircraft, imagery) around them.
- **Commercial intelligence platforms.** These fuse many sources and add alerting, but they are expensive, closed and not self-hostable.
- **OSIRIS.** SKANDA is a fork of [OSIRIS](https://github.com/simplifaisoul/osiris), an MIT-licensed Next.js and MapLibre OSINT dashboard. OSIRIS provided the globe, the server-side normalisation pattern, many existing layers (aircraft, cameras, cables, news, markets) and the OI assistant. SKANDA keeps the original MIT copyright notice in its LICENSE file.

SKANDA's contribution relative to OSIRIS is the set of features in Section 1.3, a consistent provenance label on every layer, India-specific coverage, and a rule that no layer ever shows placeholder or stale data as if it were live.

## 4. System architecture

SKANDA has two halves: a server that fetches and cleans data, and a browser client that draws it. There is no central database; the only server-side state is the alert rules and replay snapshots, kept in files behind a swappable interface.

Public feeds enter on one side; the server normalises, labels and caches them, then serves the globe, the alerts and the open API on the other.

### 4.1 Server: Next.js API routes

The server is a Next.js 16 application written in strict TypeScript. Each data source has its own route under `/api` (53 route groups at the time of writing). A route fetches its upstream source, converts the result into a consistent JSON shape, attaches a source and freshness label, and caches it with a time-to-live suited to how often the source changes. When an upstream fails, the route returns a non-2xx status with an `error` key, and the client shows the layer as unavailable instead of crashing.

Long-lived connections, such as AIS streams, are held by a manager in the server process that keeps an in-memory store of the latest vessel positions. Requests to providers are de-duplicated, and a 429 (rate limited) response triggers back-off rather than retries.

### 4.2 Client: MapLibre GL globe

The browser runs a MapLibre GL map in 3D globe or 2D mode. Every map object is drawn by the GPU through WebGL layers, not as DOM elements, so tens of thousands of points stay smooth. Layers load on demand when switched on and, where the source supports it, only for the visible area. Panels, popups and controls are React components.

### 4.3 How one layer works end to end

1. **Route.** `/api/<layer>` fetches the source, normalises it, labels it and caches it.
2. **Fetch hook.** A client hook polls the route at an interval suited to the layer and keeps the last good result.
3. **Toggle.** The layer panel switches the layer on or off and holds its filters (for ships, the vessel type).
4. **Render.** The map adds a GeoJSON source and a WebGL layer for the data.
5. **Popup.** Clicking a feature opens a card with its details, its source and its freshness label.

### 4.4 Storage, alerts and replay

Alert rules and replay history are stored as files on disk by default (`ALERTS_DATA_FILE`, `HISTORY_DIR`). Both sit behind small store interfaces, so a database can replace them later without touching the rest of the code. Alert checks and history recording run from scheduled calls to `POST /api/alerts/check` and `POST /api/history/record`, protected by an admin token (`ALERTS_ADMIN_TOKEN`).

### 4.5 Deployment

SKANDA ships as a multi-stage `node:22-alpine` Docker image that runs as a non-root user. Live ships, alerts and replay need a long-running server; on serverless hosting those features are limited because there is no persistent process or disk.

## 5. Data sources and their limits

SKANDA is only as good as its sources. The table lists the main ones, how SKANDA labels them, and what a user should keep in mind. Keys marked optional are free; with none set, the layer uses the keyless source.

| Domain | Source | Key | Label | Main limitation |
| --- | --- | --- | --- | --- |
| Aircraft | adsb.lol, OpenSky Network | OpenSky optional | Live | Coverage depends on volunteer receivers; some military and private aircraft do not broadcast |
| Ships | Digitraffic (Finnish Transport Infrastructure Agency) | None | Live | Covers the Baltic Sea only |
| Ships | Open Waters AIS | None (optional personal token) | Live, partial | Free for personal use; India coverage depends on community receivers; not yet verified live from the build environment |
| Ships | aisstream.io | `AIS_API_KEY` | Live | Service closes on 31 December 2026 and no longer accepts sign-ups |
| Ports and chokepoints | Hand-kept list, including 17 Indian ports | None | Curated | Static positions, not live port status |
| Satellites | CelesTrak and SatNOGS orbital elements, with a link to N2YO per satellite | None | Estimated | Positions are computed from orbital elements, so accuracy falls as the elements age |
| Imagery | NASA GIBS daily composites | None | Delayed | Daily resolution of about 250 m to 1 km; clouds hide the surface; usually a day behind |
| Radar scenes | Sentinel-1 catalogue (Element84 Earth Search) | None | Delayed | Lists scenes; does not process imagery |
| Earthquakes | USGS; National Center for Seismology (India) | None | Live | NCS is read from a public web table and can break if the page changes; falls back to USGS M2.5+ |
| Fires | NASA FIRMS | None (`FIRMS_API_KEY` optional) | Delayed | Satellite pass timing means hours of delay; detects heat, not confirmed fires |
| Warnings (India) | NDMA SACHET CAP feed, which carries IMD, CWC, INCOIS and state alerts | None | Live | Read from a public list page; layer reports an error if the format changes |
| Hazards | NASA EONET, GDACS, NOAA, RainViewer | None | Live or delayed | Global scale; local detail varies |
| Conflict | GDELT | None | Live, machine-coded | Coded automatically from news every 15 minutes; locations approximate; duplicates and errors |
| Conflict | ACLED | Free account | Delayed, analyst-coded | Weekly updates; terms limit redistribution |
| Conflict | UCDP candidate events | Free token | Delayed, analyst-coded | Monthly updates |
| Conflict zones | Hand-kept list from OSIRIS | None | Curated | Editorial and not live; labelled as curated |
| Cameras | 17,000+ public cameras catalogued by bekijkhet.nu | None | Live | Operators can withdraw feeds; no Indian feed found that allows reuse |

### 5.1 Principles for using sources

- **Respect terms and rate limits.** Every feed is cached, requests are de-duplicated, and SKANDA backs off when a provider returns 429. Open Waters, for example, asks clients to identify themselves, so SKANDA sends a contact in its User-Agent when one is configured.
- **Never fake data.** If a source is down, the layer says so. Placeholder data is never shown as live.
- **Prefer official sources.** For India, warnings come from the national CAP gateway rather than news reports, and earthquakes from NCS before USGS.

## 6. Key features

SKANDA's features follow one loop: **watch** what is happening now, **remember** what happened, **warn** when it happens where you care, and **understand** it with AI.

### 6.1 Live vessel tracking

The ship layer merges up to three AIS feeds (Digitraffic, Open Waters and aisstream.io) into one store keyed by MMSI. Users can filter by vessel type (cargo, tanker, passenger, fishing and others) and see a short trail of each vessel's recent positions. The popup shows name, MMSI, speed, course and destination. If no live feed covers an area, the layer falls back to the curated ports and chokepoints and says so.

### 6.2 Satellite imagery with a date slider

The imagery bar offers several NASA GIBS daily products, such as true-colour MODIS and VIIRS composites, a 60-day date slider and an opacity control. The browser loads tiles straight from GIBS, so the SKANDA server spends no upstream requests on them. Imagery is kept separate from the satellite orbit layer, which shows where satellites are rather than what they see.

### 6.3 Area alerts

A user draws a polygon or picks a region, chooses which layers to watch (earthquakes, fires, aircraft, ships) and sets a delivery channel: a Telegram bot, a webhook, or both. On each scheduled check, the alert engine compares new features with each rule's area, suppresses duplicates it has already reported, and sends one message per new event.

### 6.4 24-hour replay

A recorder stores snapshots of ship and aircraft positions every few minutes and keeps a rolling 24-hour window. The replay bar lets the user scrub back through that window to see how traffic moved around an incident, or where a vessel was before its signal stopped.

### 6.5 Live and curated conflict data

`/api/conflict-events` prefers ACLED when credentials are set, then UCDP, then keyless GDELT. Each event carries its source and coding method. The older hand-kept conflict zones remain as a separate layer marked curated, so users never confuse an editorial outline with a live event feed.

### 6.6 India coverage

The INDIA layer group needs no keys. It shows official CAP warnings from NDMA SACHET, the national gateway through which IMD, CWC, INCOIS and state disaster authorities publish, drawn as areas coloured by severity. It shows recent NCS earthquakes, including small events below global catalogues' thresholds, and 17 major and large private Indian ports with nearby-ship counts where AIS reaches.

### 6.7 AI on the user's own key

The OI assistant lets users ask questions in plain words; it flies the map, switches on layers, and lists what it finds with links to the source. OI Forecast researches a question from checkable sources and runs simulated scenarios before writing a forecast. Every AI feature, including `/api/ai`, accepts a user-supplied key for Mistral or another supported provider. The key is held in the browser and sent with each request in a header; the server uses it for that request and never stores it.

### 6.8 Open API and agent access

Every endpoint the dashboard uses is documented at `/docs`, so the same normalised data is available to scripts. An MCP server at `/api/mcp` lets AI agents query SKANDA's intelligence directly.

## 7. Engineering quality

SKANDA is built so that a failing source never breaks the whole picture, and so that each change can be checked automatically.

- **Testing.** The repository has 215 Vitest test files with more than 2,000 unit tests. Each new route has its own tests. Tests that call real upstream services run only when `RUN_LIVE_TESTS=1` is set, so the normal suite is fast and does not depend on the network.
- **Continuous integration.** Every pull request is type-checked and tested on GitHub Actions.
- **Type safety.** The code is strict TypeScript.
- **Consistent errors.** Routes return JSON in a stable shape, and a non-2xx status with an `error` key when an upstream fails.
- **Caching and back-off.** Each feed has a cache lifetime suited to its update rate. Concurrent requests for the same data share one upstream call. Rate-limit responses trigger back-off, and per-vessel detail lookups are throttled.
- **Rendering performance.** All large datasets are drawn as WebGL layers rather than DOM markers, and layers load only when switched on.
- **Secrets.** No keys are committed. Server keys live in environment variables documented in `.env.example` and `DOCKER.md`. AI keys stay in the browser.

No formal performance benchmark (frame rate, latency, memory) has been published for SKANDA yet; this is listed as future work.

## 8. Ethics, privacy and responsible use

A tool that gathers public data in one place makes it easier to see things, for good and for harm. SKANDA's design tries to keep it on the right side of that line.

### 8.1 Public, aggregate and attributed data

SKANDA uses only data that its publishers make public, and it credits each source in the interface. It does not identify private individuals, scrape private accounts, or combine data to profile people. Public cameras are linked through to the operator who publishes them, as the camera catalogue's maintainers ask.

### 8.2 Honest labelling

Misleading a user is a harm in itself. Every layer is labelled live, delayed, curated or estimated, curated conflict zones are kept apart from live events, and a layer whose source fails shows an error rather than old data. In a crisis, a false sense of certainty can lead to bad decisions; the labels exist to prevent that.

### 8.3 Active scanning tools: authorised use only

The RECON toolkit, inherited from OSIRIS, includes active tools such as a port scanner and a network sweep (`/api/osint/sweep`). Scanning systems without permission can be illegal and harmful. SKANDA therefore:

- states in `SECURITY.md` that these tools are for defensive, educational and authorised monitoring only, on systems the user owns or is permitted to test;
- refuses private and reserved address ranges and rate-limits requests per client;
- has not expanded these tools in any way.

The scanning endpoints are not yet behind login. Anyone deploying SKANDA publicly should put them behind authentication or disable them; adding built-in authentication is listed as future work.

### 8.4 Privacy and keys

SKANDA has no user accounts and stores no personal data by default. AI keys are kept in the user's browser and sent per request; the server never writes them to disk or logs. Alert rules hold only what the user enters: an area, layers, and a Telegram chat or webhook address.

### 8.5 Respect for providers

Many sources are free because their operators are generous. SKANDA follows their terms (for example, Open Waters is free for personal use, and ACLED limits redistribution), caches aggressively, and backs off when asked. Anyone running SKANDA for commercial purposes must check each provider's terms themselves.

### 8.6 Dual use

Vessel and aircraft tracking can serve rescue and reporting, but could also be misused to follow people or assets. SKANDA shows only what is already public through the same providers, adds no new collection, and is published with its full source code so its behaviour can be inspected.

## 9. Limitations

SKANDA's limits are mostly the limits of free public data, plus some of its own.

1. **Global ship coverage after 2026.** aisstream.io, the only free worldwide AIS stream SKANDA uses, closes on 31 December 2026. After that, keyless live ships cover the Baltic (Digitraffic) and, partially, the seas around India (Open Waters). Satellite AIS for the open ocean is available only from paid providers.
2. **Terrestrial AIS gaps.** Ships far from shore, or near coasts without community receivers, may not appear. Vessels can also switch AIS off or broadcast false data.
3. **Some feeds not verified live in development.** The build environment blocks several hosts (Digitraffic, aisstream, NASA GIBS, Open Waters), so those layers were verified with recorded responses and unit tests rather than live screenshots.
4. **Scraped sources.** NCS earthquakes and the NDMA SACHET list are read from public web pages. If those pages change, the layers report an error until the parser is updated.
5. **Machine-coded conflict data.** GDELT is fast but noisy; locations are approximate and events can be duplicated or wrong. ACLED and UCDP are more reliable but need free accounts and update weekly or monthly.
6. **No Indian traffic cameras.** No public Indian camera feed was found whose terms allow reuse.
7. **Single-instance storage.** Alerts and replay are stored in files, which suits one server but not a cluster. Serverless hosting limits live ships, alerts and replay.
8. **Scanning tools without login.** The inherited RECON tools are rate-limited and restricted but not yet behind authentication.
9. **AI output.** AI briefings and forecasts can be wrong. They cite sources so users can check them, but they are aids to judgement, not facts.
10. **No evaluation yet.** There has been no user study, field trial or published performance benchmark.

## 10. Future work

- **A worldwide free AIS source** to replace aisstream.io, or a documented way for users to feed their own receiver.
- **Built-in authentication** for the RECON scanning tools and admin endpoints.
- **Database-backed alerts and history** (for example SQLite or Postgres behind the existing interfaces) for multi-instance deployments and longer replay windows.
- **Higher-resolution imagery**, such as Sentinel-2 scenes at 10 m, where free and keyless access allows.
- **More Indian sources**: state disaster portals, INCOIS ocean warnings as a dedicated layer, and public cameras if a reusable feed appears.
- **Evaluation**: a published performance benchmark, and a small study with responders, journalists or students to learn what actually helps them.
- **Accessibility and localisation**, including Hindi and other Indian languages.
- **A hosted public demo** with the scanning tools disabled.

## 11. Conclusion

SKANDA brings scattered public data about aircraft, ships, hazards, conflict and imagery onto one globe, labels how far each layer can be trusted, remembers the last 24 hours, and warns users when something enters an area they care about. It is free, open source and self-hostable, and it keeps users' AI keys in their own browser. Its value depends on the openness of the data providers it draws on, and its limits, above all in global ship coverage, are stated plainly. The hope is that it makes careful, evidence-based situational awareness available to people who could not afford it before.

## Acknowledgements

SKANDA builds on [OSIRIS](https://github.com/simplifaisoul/osiris) (MIT License). It depends on the public data of the organisations listed in Section 5, the camera catalogue maintained by [bekijkhet.nu](https://www.bekijkhet.nu/), and the open-source projects Next.js, MapLibre GL and Vitest.

## References

1. SKANDA source code. [github.com/shreyashsinghegi2-oss/skanda](https://github.com/shreyashsinghegi2-oss/skanda)
2. OSIRIS. [github.com/simplifaisoul/osiris](https://github.com/simplifaisoul/osiris)
3. NASA Global Imagery Browse Services (GIBS). [earthdata.nasa.gov](https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api)
4. NASA FIRMS. [firms.modaps.eosdis.nasa.gov](https://firms.modaps.eosdis.nasa.gov/)
5. USGS Earthquake Hazards Program. [earthquake.usgs.gov](https://earthquake.usgs.gov/)
6. National Center for Seismology, India. [seismo.gov.in](https://seismo.gov.in/)
7. NDMA SACHET. [sachet.ndma.gov.in](https://sachet.ndma.gov.in/)
8. Digitraffic marine AIS. [digitraffic.fi](https://www.digitraffic.fi/en/marine-traffic/)
9. Open Waters AIS. [openwaters.io/ais](https://openwaters.io/ais/)
10. aisstream.io. [aisstream.io](https://aisstream.io/)
11. OpenSky Network. [opensky-network.org](https://opensky-network.org/)
12. CelesTrak. [celestrak.org](https://celestrak.org/)
13. GDELT Project. [gdeltproject.org](https://www.gdeltproject.org/)
14. ACLED. [acleddata.com](https://acleddata.com/)
15. UCDP. [ucdp.uu.se](https://ucdp.uu.se/)
16. MapLibre GL JS. [maplibre.org](https://maplibre.org/)
