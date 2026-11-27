# BreatheWise AI — Live Demonstration Script

**Estimated Duration:** 5–7 minutes  
**URL:** `http://localhost:5173/` (local) or deployed Vercel URL  
**Note on Data Mode:** If API keys are not set in `server/.env`, all pages clearly display **`Demonstration Data`** / **`Fallback Mode`** badges without pretending to be live API data.

---

### Demo Walkthrough (10 Steps)

1. **Open Dashboard (`Overview`)**
   - Point out the deep navy/teal SaaS layout, AQI gauge card, live/demo status badge, pollutant summary, and quick health recommendations.
2. **Select a Location**
   - Use the top location selector / search bar to switch between cities (e.g., **Delhi** vs **Bengaluru** vs **Chennai**) and show the AQI, dominant pollutant, and guidance update dynamically.
3. **Explore Air Quality Intelligence (`Air Quality`)**
   - Show the **PM2.5 / PM10 / NO2 / O3** pollutant breakdown, hourly forecast chart, and 24h–30d historical trend selector.
4. **Ask Gemini AI (`AI Assistant`)**
   - Click a quick prompt (e.g., *"How to improve indoor air?"*) or type *"Is it safe for my child to play outside at 5 PM?"* and show how Gemini responds using grounded AQI and family context.
5. **View Family Safety (`Family Safety`)**
   - Show household member cards (with age group & sensitivity tags), add or edit a member, and generate a personalized **Family Daily Safety Plan**.
6. **Check Indoor Air Coach (`Indoor Air Coach`)**
   - Select a room (`Bedroom` or `Living Room`) to inspect room-specific guidance and the forecast-based **Smart Ventilation Window**.
7. **Plan a Smart Commute (`Smart Commute`)**
   - Enter origin & destination, compare all 6 travel modes (Metro, EV, Carpool, Cycling, Walking, Petrol Car), and review the AQI-aware commute recommendation.
8. **Log & View Environmental Impact (`Impact Tracker`)**
   - Log a sustainable trip (e.g., `8 km` by Metro) and show the updated total estimated avoided CO₂e (citing UK DESNZ/DEFRA 2024 factors) and weekly/monthly charts.
9. **Explore Community Hub & Challenges (`Community Hub`)**
   - View the privacy-safe observation list (~1 km grid, labeled *Unverified Observation*), submit a sample observation, and join a Community Challenge.
10. **Review Analytics, Achievements & System Health (`Advanced Analytics`, `Achievements`, `Security & Health`)**
    - Briefly show long-term analytics + badges/leaderboard, then finish on **Security & Health** (`SystemHealthPage`) showing active security controls, measured API latency, and the `30/30` verified test suite inventory.
