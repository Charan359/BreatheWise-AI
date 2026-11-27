# BreatheWise AI — Urban Air Quality Assistant

> *"Don't just check the air. Know what to do about it."*

Developed for **Google for Developers — Build with AI, PromptWars: Virtual (Challenge 06: Urban Air Quality Assistant)**.

---

## Problem Statement & Proposed Solution

- **Problem**: Urban residents—especially children, seniors, and people with respiratory sensitivities—face severe seasonal smog and rapidly shifting air quality, yet most AQI tools only show a raw number without actionable household, indoor, or commuting guidance.
- **Proposed Solution**: **BreatheWise AI** combines real-time Google Air Quality data, Google Maps Routes, and Google Gemini AI into an integrated personal, family, commute, and community action platform with explicit data-source attribution and privacy-safe defaults.
- **Key Objectives**:
  1. Deliver accurate, clearly attributed AQI, pollutant, 96-hour forecast, and 30-day historical intelligence.
  2. Ground Gemini AI recommendations in real location, forecast, and household context.
  3. Empower families with member-specific safety plans and room-by-room indoor air coaching.
  4. Encourage low-emission commuting with transparent UK DESNZ/DEFRA 2024 CO₂e estimates and community challenges.
  5. Operate securely with backend-only API keys, input sanitization, rate limiting, and graceful demonstration fallbacks.

---

## System Architecture

```mermaid
flowchart LR
    U["User Browser (React 19 + Vite + Tailwind + Recharts)"] -->|HTTPS / JSON| API["Express + TypeScript Backend"]
    API -->|Security Headers, Rate Limit, Sanitizer| MW["Middleware Layer"]
    MW --> AQ["Air Quality & Analytics Services"]
    MW --> AI["Gemini AI Context & Prompt Engine"]
    MW --> FAM["Family Safety & Indoor Coach"]
    MW --> COM["Smart Commute, Impact & Community"]
    AQ -->|Server-side Key + TTL Cache| GAQ["Google Air Quality API"]
    COM -->|Server-side Key| GMR["Google Maps Routes & Geocoding API"]
    AI -->|Server-side Key| GEM["Google Gemini API"]
    FAM & COM --> DB["MongoDB (Mongoose) / In-Memory Fallback"]
```

---

## Phase 1–8 Overview

- **Phase 1**: Foundation, deep-navy/teal SaaS design system, 9 navigable pages, and demonstration dataset.
- **Phase 2**: Real-time Air Quality Intelligence powered by the **Google Maps Platform Air Quality API** (`airquality.googleapis.com`), secure backend API proxy, location search/geocoding, 24h–30d historical trends, up to 96h hourly forecasts, interactive AQI map with optional heatmap tiles, and comprehensive loading/error/status states.
- **Phase 3**: **Gemini-Powered AI Intelligence** (`@google/genai`), context-aware AI chat workspace with conversation history, personalized forecast-grounded daily routine generator, family-aware recommendations engine, and indoor air quality coach.
- **Phase 4**: **Family Safety & Indoor Air Intelligence** — Full household member profile CRUD, family daily safety plan with per-member guidance, room-wise AI indoor air guidance (`Living Room`, `Bedroom`, `Kitchen`, `Study Room`), and forecast-grounded ventilation intelligence.
- **Phase 5**: **Smart Commute Intelligence & Environmental Impact Tracker** — Google Maps Routes API integration (`routes.googleapis.com`) with Haversine demonstration fallback, multi-mode route comparison, AQI-aware Gemini commute recommendations, transparent UK DESNZ/DEFRA 2024 CO₂e estimation, and full Sustainable Activity CRUD with weekly/monthly impact analytics.
- **Phase 6**: **Community Impact, Advanced Analytics & Achievements** — Community Impact Hub (privacy-safe unverified observation map, submission & moderation), Community Challenges linked to Phase 5 activities without double counting, Advanced Air Quality Analytics (`24h/7d/14d/30d`), Gemini personalized long-term insights, and transparent Environmental Achievements & pseudonymous leaderboard.
- **Phase 7**: **Security, Performance & Complete System Integration** — Defensive HTTP security headers, NoSQL/control-character input sanitization, startup environment validation, centralized error handling, React.lazy + Vite vendor chunk splitting, MongoDB compound indexes, real-time API performance monitoring, and the **Security & Health** diagnostics dashboard.
- **Phase 8**: **Final Deployment, Documentation & Competition Readiness** — Production blueprints (`client/vercel.json`, `render.yaml`), multi-origin CORS support, end-to-end API verification, full API/Database/Presentation/Demo documentation in `docs/`.

---

## Documentation Suite

- [API Documentation](docs/API_DOCUMENTATION.md) — Complete endpoint reference, parameters, and error envelope
- [Database Documentation](docs/DATABASE_DOCUMENTATION.md) — MongoDB collections, indexes, and in-memory fallback behavior
- [Competition Presentation](docs/COMPETITION_PRESENTATION.md) — 18-slide competition deck structure
- [Live Demo Script](docs/LIVE_DEMO_SCRIPT.md) — 10-step guided demonstration workflow

---

## Production Deployment Guide (Vercel + Render + MongoDB Atlas)

1. **Database (MongoDB Atlas)**: Create a cluster and copy the connection string for `MONGODB_URI`.
2. **Backend (Render)**: Connect the repository using [render.yaml](render.yaml) (`rootDir: server`, `buildCommand: npm install && npm run build`, `startCommand: npm start`, `healthCheckPath: /api/system/health`). Set `CLIENT_URL`, `MONGODB_URI`, `GOOGLE_AIR_QUALITY_API_KEY`, `GOOGLE_MAPS_API_KEY`, `GOOGLE_ROUTES_API_KEY`, and `GEMINI_API_KEY` in Render Environment Variables.
3. **Frontend (Vercel)**: Deploy `client/` using [client/vercel.json](client/vercel.json) (`npm run build`, output `dist`). Set `VITE_API_BASE_URL` to your deployed Render backend URL (`https://<your-backend>.onrender.com/api`).

## Known Limitations & Future Enhancements

- **Current Scope**: Uses session-scoped identification (`sessionId`/`userId`, default `default-session`) for demonstration convenience rather than multi-tenant OAuth2/JWT login.
- **Future Enhancements**: Multi-user authentication, real-time push alerts for AQI spikes, and IoT indoor air purifier/sensor integrations.

---

## Google Air Quality API Setup Instructions

All Google API keys are kept **strictly on the backend** (`server/.env`) and are never exposed in frontend code.

1. **Create or select a Google Cloud Project** in [Google Cloud Console](https://console.cloud.google.com/).
2. **Enable the required APIs**:
   - **Air Quality API** (`airquality.googleapis.com`) — required for current conditions, 96-hour forecast, 30-day history, and heatmap tiles.
   - **Geocoding API** (`geocoding-backend.googleapis.com`) — optional, enables global city/area coordinate resolution in the search bar.
3. **Create an API Key** under *APIs & Services → Credentials*.
4. **Configure `server/.env`** (copy from `.env.example`):
   ```env
   PORT=5000
   CLIENT_URL=http://localhost:5173
   GOOGLE_AIR_QUALITY_API_KEY=your_google_air_quality_api_key_here
   GOOGLE_MAPS_API_KEY=your_google_maps_geocoding_api_key_here
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   ```
5. **Restart the backend server**:
   - When `GOOGLE_AIR_QUALITY_API_KEY` is configured, the dashboard displays **`Live Air Quality Data`** (or **`Cached Air Quality Data`** within the 15-minute hourly cache window).
   - When `GOOGLE_AIR_QUALITY_API_KEY` is omitted, the app runs in an explicitly labeled **`Demonstration Data`** mode and never presents demo data as live data.

---

## Backend Endpoints (`server/`)

| Endpoint | Description |
| :--- | :--- |
| `GET /api/air-quality/health` | Service status & whether Google Air Quality credentials are configured |
| `GET /api/air-quality/locations?q=` | Location search & coordinate resolution |
| `GET /api/air-quality/current?lat=&lng=` | Current hourly AQI, local India NAQI / Universal AQI, pollutants & health advice |
| `GET /api/air-quality/forecast?lat=&lng=&hours=` | Hourly forecast up to 96 hours |
| `GET /api/air-quality/history?lat=&lng=&hours=` | Historical hourly AQI up to 30 days (720 hours) |
| `GET /api/air-quality/heatmap/:z/:x/:y` | Secure backend proxy for Google Air Quality Heatmap tiles |
| `GET /api/ai/health` | Gemini AI service status & active model |
| `POST /api/ai/chat` | Context-aware AI assistant chat grounded in AQI & household data |
| `POST /api/ai/daily-plan` | Forecast-grounded personalized daily routine generator |
| `POST /api/ai/recommendations` | 5-category family-aware AI recommendations |
| `POST /api/ai/indoor-guidance` | Outdoor-AQI-grounded indoor ventilation & smog guidance |
| `GET /api/ai/conversations` | List saved AI conversation threads |
| `DELETE /api/ai/conversations/:id` | Delete a conversation thread |
| `GET /api/family` | List household member profiles |
| `POST /api/family/members` | Add a household member profile |
| `PUT /api/family/members/:id` | Update a household member profile |
| `DELETE /api/family/members/:id` | Remove a household member profile |
| `GET /api/family/recommendations` | Family-aware AI recommendations for the household |
| `POST /api/family/daily-plan` | Forecast-grounded family daily safety plan |
| `POST /api/indoor-air/guidance` | Outdoor-AQI-grounded indoor ventilation & smog guidance |
| `POST /api/indoor-air/room-analysis` | Room-wise AI indoor air analysis (`living-room`, `bedroom`, `kitchen`, `study-room`) |
| `POST /api/indoor-air/ventilation-guidance` | Smart ventilation timing based on outdoor AQI & 24h forecast |
| `POST /api/commute/plan` | Plan a commute route & estimate CO₂e emissions |
| `POST /api/commute/compare` | Compare all travel modes (Metro, EV, Carpool, Cycling, Walking, Car) |
| `POST /api/commute/recommendations` | AQI-aware Gemini commute recommendations & precautions |
| `GET /api/activities` | List sustainable commuting activities |
| `POST /api/activities` | Log a sustainable commuting activity (with duplicate protection) |
| `PUT /api/activities/:id` | Update a logged activity & recalculate CO₂e estimates |
| `DELETE /api/activities/:id` | Delete a logged activity |
| `GET /api/impact/summary` | Total estimated CO₂e, avoided CO₂e, and mode breakdown |
| `GET /api/impact/weekly` | Last 7 days estimated CO₂e & avoided CO₂e |
| `GET /api/impact/monthly` | Last 6 months estimated CO₂e & documented emission factors |
| `GET /api/community/reports` | List community air-quality observations |
| `POST /api/community/reports` | Submit a privacy-safe unverified community observation |
| `PATCH /api/community/reports/:id/status` | Moderate observation status (`Unverified Observation`, `Under Review`, `Acknowledged`, `Archived`) |
| `GET /api/community/impact` | Individual vs. community environmental impact summary |
| `GET /api/challenges` | List available community environmental challenges |
| `GET /api/challenges/progress` | Deduplicated challenge progress linked to sustainable activities |
| `POST /api/challenges/:id/join` | Join a community challenge |
| `GET /api/analytics/air-quality` | Historical AQI, PM2.5/PM10 trends, distribution & forecast preview (`24h/7d/14d/30d`) |
| `GET /api/analytics/environmental-impact` | Combined summary, weekly & monthly environmental impact analytics |
| `GET /api/achievements` | List environmental achievement definitions & criteria |
| `GET /api/achievements/user` | Evaluate earned badges, eco points & pseudonymous leaderboard |
| `GET /api/insights/advanced` | Gemini-powered long-term air quality & sustainability insights |
| `GET /api/system/health` | Live server health, MongoDB state, integration readiness & measured API latency |
| `GET /api/system/security-audit` | Active security controls & session-scope transparency notes |
| `GET /api/system/test-results` | Automated backend test suite inventory & runner command |

---

## Running Locally & Testing

### 1. Backend
```bash
cd server
npm install
npm test        # Runs unit & integration tests
npm run build   # TypeScript build check
npm run dev     # Starts Express server on http://localhost:5000
```

### 2. Frontend
```bash
cd client
npm install
npm run build   # TypeScript + Vite production build
npm run dev     # Starts Vite dev server on http://localhost:5173
```
