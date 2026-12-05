# IF4EVER

IF4EVER is a browser-based calculation and visualization workbench for 26 East Asian, Western, and Vedic chart and oracle systems. Users can inspect computed results, replay seeded draws and simulations, and assemble outputs from different systems into a single plain-text export.

[Live app](https://if4ever.work/) · [English user manual](direction/manual-en.md)

**Stack** — JavaScript ES modules, semantic HTML, CSS, Vite, Astronomy Engine, Three.js, cannon-es, Cloudflare Workers, and D1.

## Engineering highlights

### One runtime for 26 systems

The engine registry adapts date-driven charts and seed-driven oracles to a shared result shape, `{ rawText, visualPayload, seed }`. A workspace can use the same result to render a diagram or 3D stage, display the underlying data, and copy it to the clipboard. The bundle builder combines multiple results with an optional question and focus tag while preserving the chart fields. Users can take the export to an AI tool of their choice.

The shared runtime also leaves room for different domain rules. For example, BaZi, Liu Yao, Qi Men Dun Jia, and Da Liu Ren each apply their own rules for evaluating *Kongwang* (void branches), even though they share calendrical inputs and terminology. [Engine registry](src/engines/index.js) · [Rule implementations](src/engines/voidResolver.js) · [Export builder](src/core/promptBuilder.js)

### Time, location, and astronomy in the browser

- **Civil time and calendar boundaries.** Date-specific IANA offsets are resolved separately for birth and event inputs. The time layer accounts for historical Korean UTC+08:30 and daylight-saving periods, corrects true solar time by longitude and the equation of time, and exposes configurable Zi-hour rollover rules. Solar-term boundaries are found by solving for the Sun's target ecliptic longitude. [Time conversion](src/core/solarTime.js) · [Location and time zones](src/core/geo.js)
- **Ephemeris migration.** The browser build moved from Swiss Ephemeris WASM to Astronomy Engine with JavaScript implementations for house cusps, lunar nodes, and Lahiri ayanamsa. It handles 0°/360° wraparound when estimating planetary motion and uses a Porphyry fallback for Placidus cusps in polar conditions. [Western core](src/engines/westAstroCore.js) · [Vedic core](src/engines/vedicAstroCore.js) · [Migration QA notes](direction/qa-report-day1.md)
- **Offline location search.** A lazy-loaded GeoNames index covers 19,658 places and 351 IANA time zones. Search normalizes Korean and Latin-script input and uses administrative regions to distinguish identical place names. The production build emits the index as its own chunk and generates a service worker that caches the app shell, bundles, and card assets after the first online load. Board requests use the online API. [Search index](src/core/geo.js) · [Build pipeline](vite.config.js)

### Reproducible 3D simulations

Web Crypto supplies randomness when generating a new seed. A deterministic PRNG derives an engine-specific sequence from that seed, so users can replay a draw with the same settings. In Liu Yao's physics coin mode, a fixed-step cannon-es simulation records six rounds of three coin tosses. The chart engine reads the landed faces to derive the hexagram, and the Three.js stage replays the same recorded trajectories. [Seed implementation](src/core/entropy.js) · [Coin solver](src/engines/liuyaoPhysics.js) · [3D stage](src/visual/procedural3D.js) · [Try Liu Yao](https://if4ever.work/liuyao)

### HTML-first frontend and a serverless community

The main interface lives in semantic HTML, with native JavaScript for routing, state, and interaction. The production build emits static HTML entry points with route-specific metadata and a sitemap. Chart calculations run in the browser, and saved profiles use local storage. [HTML shell](index.html) · [Router](src/core/router.js) · [State](src/core/state.js)

Cloudflare Workers and D1 power the public notice and community boards. Google OAuth identifies accounts for posting and moderation, while community replies show per-thread anonymous labels. The Worker checks ownership and roles, signs session cookies, and sanitizes rich-text posts before storage. On narrow screens, board titles take a full row and long strings wrap while metadata stays underneath. [Board API](worker/index.js) · [Session handling](worker/auth.js) · [D1 schema](migrations/0001_board_schema.sql) · [Responsive styling](src/css/style.css)

## Project direction

I set the technical requirements and reviewed behavior through AI-assisted development. The decisions I emphasized were keeping the UI in static HTML, preserving computed fields in exports, and making visual outcomes agree with the underlying chart data. I also flagged horizontal overflow in the notice and community boards on mobile, which led to a full-width title layout with wrapping metadata.

[Initial architecture and export requirements](direction/1.md) · [Visualization and output requirements](direction/3.md) · [Mobile board fix](https://github.com/foreversjail/if4ever/commit/46099ed918bde07f1b9b4d9f7719faa278b77e03)

## Run locally

Use Node.js 22, as specified in [`.node-version`](.node-version).

```sh
npm ci
npm run dev
```

Open `http://localhost:5173` to use the chart and oracle workspaces. The production preview includes the generated service worker.

```sh
npm run build
npm run preview
```

### Community API

Run the D1 migrations against local storage, then start the Worker with the built frontend.

```sh
npm run db:migrate:local
npm run dev:worker -- --local
```

Open `http://localhost:8787`. For sign-in, copy [`.dev.vars.example`](.dev.vars.example) to `.dev.vars`, configure your Google OAuth credentials and `SESSION_SECRET`, and register the local callback URL `http://localhost:8787/api/auth/google/callback` with your OAuth client.

## Data and attribution

See [third-party licenses and data attribution](THIRD_PARTY_LICENSES.md) for GeoNames data, astronomical data sources, and runtime dependencies.
