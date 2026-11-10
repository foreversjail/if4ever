# IF4EVER User & Reading Manual {#top}

> **IF4EVER Integrated Divination & Oracle Archive**  
> A unified handbook for computing lossless raw telemetry and reading 26 classical Eastern and Western astrological, metaphysical, yarrow/coin, cartomantic, and ancient lot-casting traditions directly on your device.

---

## Table of Contents {#toc}

Every section and all 26 systems carry dedicated section anchors so you can jump straight to the exact tradition from anywhere in the workspace.

### Part I. Core Principles & Global Interface
- [1. Design Purpose: Why Lossless Raw Data Matters](#overview)
- [2. Quick Start Guide](#quick-start)
- [3. Top Utility Bar](#topbar)
  - [Manual View & Direct Section Jump](#manual-link)
  - [Collapsing & Expanding Controls](#collapse-controls)
  - [Prompt Bundle Cart](#bundle-cart)
  - [Korean · English Language Switch](#lang-toggle)
- [4. Row 01 — Spatio-Temporal Basis & Entropy Seed](#row-01-time)
  - [Birth · Moment · Seed Modes](#time-basis)
  - [Gender Polarity & Automatic Significator Sync](#gender-sync)
  - [True Solar Time & Historical Timezone Restoration](#true-solar-time)
  - [Zi-Hour Division: Split · Midnight · Unified Zi](#zi-hour-rule)
  - [Cryptographic & Physical Entropy Seeds](#csprng-seed)
- [5. Row 02 — Dual Geography & Observation Coordinates](#row-02-geo)
- [6. Row 03 — Inquiry Input & Analytical Focus](#row-03-prompt)
- [7. Row 04 — Saved Profiles & Local Privacy](#row-04-profile)
- [8. Individual Workspaces & 3D / Diagram Stages](#workspace-guide)

### Part II. 10 Natal Birth-Chart Systems
- [01. Four Pillars of Destiny (BaZi)](#saju)
- [02. Zi Wei Dou Shu (Purple Star Astrology)](#ziwei)
- [03. Qi Men Dun Jia Natal Chart](#qimen-natal)
- [04. Da Liu Ren Natal Chart](#liuren-natal)
- [05. He Luo Li Shu](#heluo)
- [06. Sukuyo 27 Lunar Mansions](#sukuyo)
- [07. Nine Star Ki](#kyusei)
- [08. Western Natal Astrology](#west-natal)
- [09. Western Transits to Natal](#west-transit)
- [10. Vedic Jyotish Natal](#vedic-natal)

### Part III. 5 Horary & Moment Divination Systems
- [01. Qi Men Dun Jia Horary](#qimen-horary)
- [02. Da Liu Ren Horary](#liuren-horary)
- [03. Tai Yi Shen Shu](#taiyi)
- [04. Classical Western Horary](#west-horary)
- [05. Vedic Prashna Horary](#vedic-prashna)

### Part IV. 3 Eastern Metaphysical Oracles
- [01. I Ching 50-Yarrow-Stalk Sortilege](#iching)
- [02. Liu Yao Wen Wang Gua](#liuyao)
- [03. Mei Hua Yi Shu (Plum Blossom Numerology)](#meihua)

### Part V. 8 Western Symbolic & Cartomantic Oracles
- [01. Rider-Waite-Smith Tarot](#tarot)
- [02. Elder Futhark Runes](#runes)
- [03. Astrological Dice](#astrodice)
- [04. Petit Lenormand](#lenormand)
- [05. Medieval Geomancy](#geomancy)
- [06. Bavarian Kipper Cards](#kipper)
- [07. Playing Card Cartomancy](#playing-cards)
- [08. Ancient Greek Astragalomancy](#astragaloi)

---

## 1. Design Purpose: Why Lossless Raw Data Matters {#overview}

Conventional fortune apps calculate a chart behind closed doors and return a few generic paragraphs of canned text. Conversely, asking a language model to compute Four Pillars, planetary longitudes, or Najia hexagram lines from scratch invites mathematical hallucination—a single wrong stem-branch or a few degrees of planetary drift invalidates the entire reading.

**IF4EVER** solves both problems at the root by serving as a **precision astronomical and metaphysical calculation engine paired with a lossless reading archive**.

1. **Mathematical & Astronomical Integrity:** Apparent geocentric ecliptic coordinates of date—incorporating precession, nutation, and aberration—are combined with analytical spherical trigonometry, exact solar-term root finding, and canonical classical algorithms to compute every chart locally without external server calls.
2. **Zero-Abbreviation Output:** Every diagnostic factor required by a seasoned practitioner is laid out in structured plain text: hidden stems, twelve life stages, and Shensha in BaZi; four-transformation star flights in Zi Wei Dou Shu; nine-palace formations and door pressure in Qi Men Dun Jia; classical essential dignities and lunar aspect sequences in Western Horary; 36-house chains and knighting geometry in Petit Lenormand.
3. **Strict Separation of Classical Domain Rules:** Terms that share a name across traditions obey distinct canonical laws. "Void" (`Kongwang`), for example, is judged differently in Four Pillars, in Liu Yao (`Month Break`, `Return-Head Clash`, `Moving Lines Cannot Be Void`), in Qi Men Dun Jia (`Orphan-Empty` and Duty Chief overrides), and in Da Liu Ren (`Broken Bridge` across the Middle Transmission). Each tradition is evaluated strictly by its own classical canon.
4. **Minimal Prompt Framing:** Copied output pairs your question and chosen focus with pure, unembellished chart telemetry—ready to paste into any AI model or study directly on screen.

---

## 2. Quick Start Guide {#quick-start}

You can perform a single-system reading or a multi-system cross-check in four steps:

1. **Set Time & Location (Row 01 – Row 02):**
   - Choose **`Birth (Natal)`** and enter birth date, time, gender, and birth city for lifelong charts.
   - Choose **`Moment (Horary)`** or **`Crypto Seed`** when casting for an immediate question or event outcome.
2. **Enter Your Question (Row 03):**
   - State the concrete situation and question, then optionally pick an analytical focus (`Holistic Temperament & Life Path`, `Event Outcome`, `Partner Psychology & Synastry`, or `Timing & Forecast`).
3. **Open a Workspace or Add to Bundle:**
   - Click any system card in the directory to enter its dedicated workspace.
   - To cross-verify multiple traditions at once, click **`[+ Bundle]`** on multiple cards (for example: `Four Pillars` + `Zi Wei Dou Shu` + `Western Natal`, or `Qi Men Horary` + `Liu Yao` + `Classical Horary`).
4. **Copy & Read:**
   - Click **`[Copy Question + Raw Data]`** inside a workspace, or open **`[Bundle]`** in the top bar to copy the combined multi-system telemetry in a single click.

---

## 3. Top Utility Bar {#topbar}

The sticky top bar keeps four global utilities within reach on every screen:

### 3.1 Manual View & Direct Section Jump {#manual-link}
- Clicking **`[📖 Manual]`** opens this integrated archive manual. When clicked from inside a specific divination workspace (either in the top bar or the workspace header), it jumps directly to that system's dedicated section.

### 3.2 Collapsing & Expanding Controls {#collapse-controls}
- Clicking **`[▲ Fold Controls]`** condenses Rows 01–04 into a single summary strip so the 3D stage and chart telemetry occupy maximum screen height. Click the summary strip anytime to expand the controls again.

### 3.3 Prompt Bundle Cart {#bundle-cart}
- **`[Bundle]`** collects outputs from multiple traditions into one unified document.
- Inside the drawer you can reorder systems (`↑` / `↓`), remove individual items, inspect the combined preview, and copy everything at once.
- **Recommended Cross-Check Combinations:**
  - **Lifelong Destiny Triad:** `Four Pillars` + `Zi Wei Dou Shu` + `Western Natal Astrology`
  - **East–West Horary Triad:** `Qi Men Horary` + `Da Liu Ren Horary` + `Classical Western Horary`
  - **Tactile & Symbolic Triad:** `Liu Yao Wen Wang Gua` + `Rider-Waite-Smith Tarot` + `Petit Lenormand`

### 3.4 Korean · English Language Switch {#lang-toggle}
- By default, IF4EVER automatically selects **Korean** when your browser language is set to Korean, and **English** for all other browser languages.
- Clicking **`[🌐 KO / 🌐 EN]`** switches both the interface and the structured chart telemetry between Korean and English at any time, remembering your preference across the workspace and manual.

---

## 4. Row 01 — Spatio-Temporal Basis & Entropy Seed {#row-01-time}

The first control row governs **Time**, **Entropy Seed**, and **Gender Polarity**.

### 4.1 Three Operating Bases: Birth · Moment · Seed {#time-basis}
- **`Birth (Natal)`:** Anchors calculations to the native's birth date and time. All 10 Natal systems always read from this timestamp, and systems such as `Liu Yao` or `Mei Hua Yi Shu` can also cast from birth time when this tab is active.
- **`Moment (Horary)`:** Anchors calculations to the moment a question arises. Initialized to the current clock time on launch and refreshable to the exact second via **`[Set Now]`**. Default basis for all 5 Horary systems.
- **`Crypto Seed`:** Dedicated to tactile sortilege and cartomantic oracles where yarrow stalks, coins, cards, runes, dice, or knucklebones are drawn by entropy.

### 4.2 Gender Polarity & Automatic Significator Sync {#gender-sync}
- Selecting **`Male (乾)` / `Female (坤)`** governs forward vs. reverse 10-year luck pillars in Four Pillars and Zi Wei Dou Shu, as well as trigram palace assignment and Yuantang line polarity in He Luo Li Shu.
- **Automatic Cartomancy Sync:** Switching gender automatically aligns the Querent Significator in `Petit Lenormand` (`Male → 28 Gentleman`, `Female → 29 Lady`) and the Main Person in `Bavarian Kipper` (`Male → 01 Main Male`, `Female → 02 Main Female`). You can still override either manually inside its workspace.

### 4.3 True Solar Time & Historical Timezone Restoration {#true-solar-time}
Standard civil clock time is tied to an administrative meridian rather than the sun's actual transit over your local sky. IF4EVER performs three sequential time corrections automatically:

1. **Historical Korean Meridian & Daylight Saving Time Restoration:**
   - For coordinates on the Korean Peninsula, historical shifts between the `127.5°E` (`UTC+8:30`) meridian (`1908–1911`, `1954–1961`) and historical Daylight Saving Time periods (`1948–1951`, `1955–1960`, `1987–1988`) are automatically detected to the second and stripped so birth pillars are never distorted by artificial clock shifts.
2. **Longitude Correction (Mean Solar Time):**
   - Adjusts civil time by **4 minutes (240 seconds) per degree** of difference between the standard timezone meridian and actual observation longitude. Seoul (`126.978°E`), for instance, lies `8.022°` west of the `135°E` meridian, making local mean solar time **32 minutes 05 seconds** behind standard clock time.
3. **Equation of Time Correction:**
   - Because Earth's orbit is elliptical and its axis tilted, apparent solar motion varies between roughly `-14` and `+16` minutes across the year. The exact Greenwich apparent solar hour angle is computed for that moment and added to Mean Solar Time, with the full breakdown displayed live beside the checkbox.

### 4.4 Zi-Hour Division: Split · Midnight · Unified Zi {#zi-hour-rule}
Classical schools differ on how to treat the double-hour of Zi (`23:00–01:00` True Solar Time) spanning midnight:

- **`Split Zi / Yajasi (23:00 Same Day · Next Hour Stem)` [Default]:** Between `23:00` and `23:59`, the **Day Pillar remains the current day**, while the Hour Pillar adopts the incoming Zi hour stem derived from the next day's stem.
- **`Midnight Zi (00:00 Day & Hour Switch)`:** Both the Day Pillar and Hour Pillar switch together strictly at `00:00` midnight.
- **`Unified Zi (23:00 Next Day & Hour Switch)`:** Classical unified Zi rule where the new day begins at `23:00` sharp, advancing both Day and Hour Pillars together.

### 4.5 Cryptographic & Physical Entropy Seeds {#csprng-seed}
1. **Hardware Cryptographic Randomness + Human Micro-Motion:** An operating-system cryptographic random pool is continuously mixed with physical micro-entropy from pointer trajectories, tap coordinates, keystroke intervals, and high-resolution clock jitter.
2. **Deterministic Seed Replay:** Clicking **`[🎲 Reroll Seed]`** mints a unique seed identifier (`IF4E-...`). Entering the same seed string anywhere reproduces the **exact same coin throws, yarrow divisions, dice trajectories, and card spreads**, allowing you to archive and revisit meaningful readings verbatim.

---

## 5. Row 02 — Dual Geography & Observation Coordinates {#row-02-geo}

Latitude, longitude, and timezone determine both True Solar Time longitude offsets and the Ascendant (`Lagna`) and house cusps in Western and Vedic astrology.

- **Method A (Built-in Presets & Device GPS):**
  - Select instantly from 30 major South Korean districts and 20 global cities, or click **`[Detect GPS]`** to read your current coordinates and local timezone from your device.
- **Method B (Built-in Offline Multilingual City & Timezone Search):**
  - Over 19,600 global cities and administrative districts—paired with 351 IANA timezones—are built directly into the app and loaded on demand. Even in airplane mode with zero network connectivity, you can search in English, Korean, or accented Latin script (`Zurich`, `Sao Paulo`, `Gangnam`, `Reykjavik`) in milliseconds, with historical and seasonal Daylight Saving Time resolved automatically for the active date.
- **Manual Coordinates:**
  - Fine-tune `Latitude`, `Longitude`, and `UTC Offset` down to `0.0001°` (including quarter-hour zones such as India `UTC+5.5` and Nepal `UTC+5.75`).

---

## 6. Row 03 — Inquiry Input & Analytical Focus {#row-03-prompt}

Defines the question context and interpretive angle prepended when copying chart data:

- **Inquiry Field:** Write the concrete background and question you want answered.
- **Analytical Focus Presets (5 Modes):**
  - **`None (Raw Data Only)`:** Pairs only your question with the unedited chart telemetry.
  - **`Holistic Temperament & Life Path`:** Focuses on innate character, vocation, wealth/relationship capacity, and long-term luck cycles.
  - **`Event Outcome`:** Directs judgment toward clear fulfillment vs. obstruction and the decisive factors behind success or failure.
  - **`Partner Psychology & Synastry`:** Focuses on the other party's motives, reception, gaze, and elemental compatibility with you.
  - **`Timing & Forecast`:** Pinpoints concrete maturation windows across solar terms, transits, Dashas, or emerging void/tomb triggers.

---

## 7. Row 04 — Saved Profiles & Local Privacy {#row-04-profile}

- **One-Click Profile Recall:** Save birth date, time, gender, coordinates, and solar-time preferences under labels such as `Self` or `Partner` for instant recall via profile chips.
- **100% On-Device Privacy:** Birth details, questions, city searches, profiles, and bundle contents never leave your browser or device—zero backend servers and zero external geocoding calls. *(Built-in geographic and timezone reference data derived from GeoNames under CC-BY 4.0.)*

---

## 8. Individual Workspaces & 3D / Diagram Stages {#workspace-guide}

Selecting any card from the directory opens its dedicated workspace:

1. **Workspace Header & `[📖 Manual]` Deep Link:**
   - The **`[📖 Manual]`** button in the top-right corner of every workspace jumps straight to that tradition's interpretive guide in this manual.
2. **Tradition-Specific Control Slot:**
   - Exposes authentic parameters per school: Ju determination methods (`Chaibu / Zhiyun / Maoshan`) in Qi Men Dun Jia, Nobleman formulas in Da Liu Ren, House systems (`Placidus / Regiomontanus / Whole Sign / Equal / Alcabitius`) in Western Astrology, and spread layouts, reversals, and plate styles in Tarot and Cartomancy.
3. **Interactive 3D Rigid-Body Physics & Precision Diagrams:**
   - **3D Rigid-Body Rituals:** Qianlong brass coins (`3 coins × 6 lines`), 50 yarrow stalks, the Pre-Heaven Bagua Luopan and counting rods, Elder Futhark river stones, three dodecahedral Astrodice, and five Greek sheep knucklebones tumble under simulated gravity, friction, and restitution. Drag to orbit or zoom freely and click **`[🎥 Reset Camera]`** anytime.
   - **2D Plates & Geometric Overlays:** Switch seamlessly between 1909 Pamela Colman Smith Tarot plates and minimal vector engravings; inspect Knighting and Mirroring lines across 36-card Grand Tableaux in Lenormand and Kipper; examine 15-cell Geomantic Shield Charts alongside 12-House astrological figures.
   - **1:1 Visual-to-Text Synchronization:** Every coin face, stalk count, die face, and card position on stage matches the lossless raw telemetry below without discrepancy.
4. **Copy & Bundle Actions:**
   - **`[Copy Question + Raw Data]`:** Copies your Row 03 inquiry and focus together with the full chart output.
   - **`[Copy Raw Data Only]`:** Copies pure chart telemetry without wrapper text.
   - **`[+ Add to Prompt Bundle]`:** Queues the current system into the top-bar Bundle Cart for multi-system synthesis.
