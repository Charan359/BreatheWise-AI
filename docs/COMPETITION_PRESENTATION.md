# BreatheWise AI — Competition Presentation Deck
**Google for Developers — Build with AI | PromptWars: Virtual (Challenge 06)**

---

### Slide 1: Project Title
**BreatheWise AI — Urban Air Quality & Healthy Living Assistant**  
*"Don't just check the air. Know what to do about it."*

### Slide 2: Problem Statement
Urban residents—especially children, seniors, and individuals with respiratory sensitivities—face severe seasonal smog and rapidly shifting air quality, yet most AQI apps only show a raw number without actionable household, indoor, or commuting guidance.

### Slide 3: Why Urban Air Quality Matters
- Air pollution varies by hour, neighborhood, and pollutant (`PM2.5`, `PM10`, `NO2`, `O3`).
- Families need timely decisions: *When should children play outside? Should we open windows or run an air purifier? Which commute mode reduces exposure and emissions?*

### Slide 4: Proposed Solution
**BreatheWise AI** combines real-time Google Air Quality data, Google Maps Routes, and Google Gemini AI into an integrated personal, family, commute, and community action platform.

### Slide 5: Project Objectives
1. Deliver accurate, clearly attributed AQI, pollutant, forecast, and historical intelligence.
2. Ground Gemini AI advice in real location, forecast, and household context.
3. Empower families with room-by-room indoor air coaching and member-specific safety plans.
4. Encourage low-emission commuting with transparent CO₂e estimates and community challenges.
5. Operate securely with backend-only API keys, input sanitization, and graceful fallbacks.

### Slide 6: Key Features (Implemented across Phases 1–8)
- **Overview & Air Quality Intelligence**: Current AQI, India NAQI/Universal AQI, pollutants, 96h forecast, 30d history, interactive map.
- **Gemini AI Assistant & Daily Planner**: Context-aware chat, thread history, and forecast-grounded daily schedules.
- **Family Safety & Indoor Air Coach**: Household member CRUD, per-member daily safety plans, room-wise analysis, ventilation windows.
- **Smart Commute & Impact Tracker**: 6-mode route comparison, AQI-aware commute advice, UK DESNZ/DEFRA 2024 CO₂e estimates, activity CRUD.
- **Community Hub, Challenges, Analytics & Achievements**: Privacy-safe observation map, deduplicated challenges, multi-range trends, badges & leaderboard.
- **Security & System Health**: Live diagnostics, security audit overview, measured API latency, and automated test inventory.

### Slide 7: System Architecture
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + Recharts (lazy-loaded code-split SPA).
- **Backend**: Node.js + Express + TypeScript with security headers, rate limiting, input sanitization, TTL caching, and centralized error handling.
- **Database**: MongoDB (Mongoose) with in-memory demonstration fallback.
- **External APIs**: Google Air Quality API, Google Maps Routes/Geocoding API, Google Gemini API (`@google/genai`) — all proxied strictly on the backend.

### Slide 8: Technologies Used
React 19, TypeScript 5.7, Vite 6, Tailwind CSS, Recharts, Lucide Icons, Node.js, Express 4, Mongoose 8, `@google/genai`, `node:test` + `tsx`.

### Slide 9: Google Technologies Integration
- **Google Air Quality API** (`airquality.googleapis.com`): Current conditions, 96h hourly forecast, 30d history, and heatmap tiles.
- **Google Maps Platform** (`routes.googleapis.com`, `geocoding-backend.googleapis.com`): Route distance/duration and city coordinate resolution.
- **Google Gemini API** (`gemini-2.5-flash`): Structured JSON recommendations, chat, daily plans, room coaching, commute advice, and long-term insights.

### Slide 10: Gemini AI Implementation
- Grounded prompt engineering (`contextService.ts` + `promptService.ts`) injects exact AQI values, units, and family profiles.
- Strict non-fabrication rules and deterministic fallback when `GEMINI_API_KEY` is not set.

### Slide 11: Real-Time Air Quality Intelligence
- 15-minute cache for current conditions; 30-minute cache for forecasts and history.
- Explicit source badges (`Live Air Quality Data`, `Cached Air Quality Data`, or `Demonstration Data`) so users always know the data origin.

### Slide 12: Smart Commute & Environmental Impact
- Compares Metro/Rail, EV, Carpool, Cycling, Walking, and Petrol Car.
- Estimates avoided CO₂e using documented UK DESNZ/DEFRA 2024 conversion factors (explicitly labeled as estimates).

### Slide 13: Family Safety & Community Impact
- Household profiles tailored by age group and respiratory sensitivities.
- Community reports round coordinates to ~1 km (`0.01°`) and use pseudonymous aliases, labeled as *Unverified Observations*.

### Slide 14: Security & Privacy
- Backend-only API keys, defensive HTTP headers (`X-Frame-Options: DENY`, `nosniff`, CSP), NoSQL operator sanitization, per-IP rate limiting, and `1 MB` payload limits.

### Slide 15: Working Application Demonstration
- Live walkthrough across all major modules on `http://localhost:5173/` (with Vercel + Render production blueprints ready).

### Slide 16: Expected Impact *(Qualitative)*
- Helps families reduce outdoor smog exposure through timed routines and ventilation windows.
- Encourages measurable shifts toward lower-emission urban commuting via transparent feedback and community challenges.

### Slide 17: Future Scope *(Not Yet Implemented)*
- Multi-user OAuth2/JWT authentication and push notifications for sudden AQI spikes.
- IoT indoor air purifier / PM2.5 sensor integrations.
- Live deployment to Vercel + Render + MongoDB Atlas with production API keys.

### Slide 18: Conclusion
BreatheWise AI delivers a complete, secure, and extensible urban air quality companion ready for competition demonstration and cloud deployment.
