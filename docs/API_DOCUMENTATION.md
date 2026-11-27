# BreatheWise AI — API Documentation

Base URL (local): `http://localhost:5000/api`  
Session Scope: Requests use `sessionId` or `userId` (default: `default-session`) to scope household, activity, and challenge records in demonstration mode.  
Error Format: All errors return a uniform JSON envelope:
```json
{
  "error": {
    "code": "BAD_REQUEST | NOT_FOUND | RATE_LIMITED | INTERNAL_ERROR",
    "message": "Human-readable error description",
    "retryable": false
  }
}
```

---

## 1. Air Quality Intelligence (`/api/air-quality`)

| Method | Endpoint | Purpose | Parameters | Response Highlights |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/air-quality/health` | Check Air Quality API readiness | — | `status`, `configured` (boolean), `mode` |
| `GET` | `/api/air-quality/locations` | Search/resolve city coordinates | `q` (string) | `locations[]` (`city`, `state`, `latitude`, `longitude`) |
| `GET` | `/api/air-quality/current` | Current hourly AQI, pollutants & advice | `lat`, `lng`, `city?` | `status` (`live`/`cached`/`demo`), `primaryIndex`, `pollutants[]`, `healthRecommendations` |
| `GET` | `/api/air-quality/forecast` | Hourly AQI forecast (up to 96h) | `lat`, `lng`, `hours?` (`1..96`) | `records[]` (`dateTime`, `aqi`, `category`, `dominantPollutant`) |
| `GET` | `/api/air-quality/history` | Historical hourly AQI (up to 720h) | `lat`, `lng`, `hours?` (`1..720`) | `records[]` (`dateTime`, `aqi`, `pm25`, `pm10`) |
| `GET` | `/api/air-quality/heatmap/:z/:x/:y` | Proxy Google AQI heatmap tile | `z`, `x`, `y` | PNG tile binary (or `503` when key unset) |

---

## 2. Gemini AI Intelligence (`/api/ai`)

| Method | Endpoint | Purpose | Parameters | Response Highlights |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/ai/health` | Check Gemini API key & model | — | `configured`, `model` |
| `POST` | `/api/ai/chat` | Context-aware AI assistant chat | `message`, `location?`, `conversationId?` | `reply`, `conversationId`, `groundedContext`, `isFallback` |
| `POST` | `/api/ai/daily-plan` | Forecast-grounded daily routine | `location?`, `preferences?` | `summary`, `timeBlocks[]`, `precautions[]` |
| `POST` | `/api/ai/recommendations` | 5-category family-aware guidance | `location?`, `sessionId?` | `categories[]` |
| `POST` | `/api/ai/indoor-guidance` | Indoor air & ventilation advice | `location?` | `status`, `ventilationWindow`, `actions[]` |
| `GET` | `/api/ai/conversations` | List saved chat threads | — | `conversations[]` |
| `DELETE` | `/api/ai/conversations/:id` | Delete a chat thread | `id` | `deleted: true` |

---

## 3. Family Safety & Indoor Air Coach (`/api/family`, `/api/indoor-air`)

| Method | Endpoint | Purpose | Parameters | Response Highlights |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/family` | List household member profiles | `sessionId?` | `members[]` |
| `POST` | `/api/family/members` | Create household member | `name`, `relation`, `ageGroup`, `sensitivities[]` | `member`, `members[]` |
| `PUT` | `/api/family/members/:id` | Update household member | `id`, partial member fields | `member`, `members[]` |
| `DELETE` | `/api/family/members/:id` | Remove household member | `id`, `sessionId?` | `deleted: true`, `members[]` |
| `GET` | `/api/family/recommendations` | Per-household safety guidance | `lat?`, `lng?`, `city?`, `sessionId?` | `outdoorSummary`, `recommendations[]` |
| `POST` | `/api/family/daily-plan` | Family daily safety plan | `location?`, `sessionId?` | `memberGuidance[]`, `schedule[]` |
| `POST` | `/api/indoor-air/guidance` | General indoor smog guidance | `location?` | `guidance`, `isFallback` |
| `POST` | `/api/indoor-air/room-analysis` | Room-wise indoor air analysis | `roomType` (`living-room`, `bedroom`, `kitchen`, `study-room`), `location?` | `riskLevel`, `checklist[]`, `purifierAdvice` |
| `POST` | `/api/indoor-air/ventilation-guidance` | Best ventilation window | `location?` | `shouldVentilateNow`, `bestWindow`, `reasoning` |

---

## 4. Smart Commute & Environmental Impact (`/api/commute`, `/api/activities`, `/api/impact`)

| Method | Endpoint | Purpose | Parameters | Response Highlights |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/commute/plan` | Plan route & estimate CO₂e | `origin`, `destination`, `travelMode` | `distanceKm`, `durationMinutes`, `estimatedCO2eKg`, `source` |
| `POST` | `/api/commute/compare` | Compare all 6 travel modes | `origin`, `destination` | `options[]` (`metro`, `ev`, `carpool`, `cycling`, `walking`, `petrol_car`) |
| `POST` | `/api/commute/recommendations` | AQI-aware commute guidance | `origin`, `destination`, `outdoorAqi?` | `recommendedModes[]`, `precautions[]`, `aiSummary` |
| `GET` | `/api/activities` | List logged sustainable trips | `userId?` | `activities[]` |
| `POST` | `/api/activities` | Log sustainable trip | `activityType`, `distanceKm`, `activityDate`, `notes?` | `activity`, `estimatedCO2eKg`, `baselineAvoidedCO2eKg` |
| `PUT` | `/api/activities/:id` | Update trip & recalculate CO₂e | `id`, fields | `activity` |
| `DELETE` | `/api/activities/:id` | Delete trip | `id` | `deleted: true` |
| `GET` | `/api/impact/summary` | Total estimated & avoided CO₂e | `userId?` | `totalCO2eKg`, `avoidedCO2eKg`, `byMode[]` |
| `GET` | `/api/impact/weekly` | Last 7 days impact trend | `userId?` | `days[]` |
| `GET` | `/api/impact/monthly` | Last 6 months & DEFRA factors | `userId?` | `months[]`, `emissionFactors[]` |

---

## 5. Community, Challenges, Analytics & Achievements

| Method | Endpoint | Purpose | Parameters | Response Highlights |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/community/reports` | List unverified observations | `city?` | `reports[]` (coordinates rounded to ~1 km) |
| `POST` | `/api/community/reports` | Submit observation | `reportCategory`, `description`, `city`, `areaLabel`, `latitude?`, `longitude?` | `report`, `reports[]` |
| `PATCH` | `/api/community/reports/:id/status` | Update moderation status | `status` | `report` |
| `GET` | `/api/community/impact` | Individual vs community cohort impact | `userId?` | `individual`, `community` |
| `GET` | `/api/challenges` | List community challenges | — | `challenges[]` |
| `GET` | `/api/challenges/progress` | Deduplicated challenge progress | `userId?` | `items[]` |
| `POST` | `/api/challenges/:id/join` | Join a challenge | `id`, `userId?` | `participation` |
| `GET` | `/api/analytics/air-quality` | Historical trends & distribution | `range` (`24h`/`7d`/`14d`/`30d`), `lat?`, `lng?`, `city?` | `series[]`, `distribution`, `forecastPreview[]` |
| `GET` | `/api/analytics/environmental-impact` | Combined impact analytics | `userId?` | `summary`, `weekly`, `monthly` |
| `GET` | `/api/achievements` | Badge definitions & criteria | — | `achievements[]` |
| `GET` | `/api/achievements/user` | Earned badges & leaderboard | `userId?` | `earned[]`, `ecoPoints`, `leaderboard[]` |
| `GET` | `/api/insights/advanced` | Long-term Gemini insights | `range?`, `city?`, `userId?` | `insights[]`, `isFallback` |

---

## 6. System Health & Diagnostics (`/api/system`)

| Method | Endpoint | Purpose | Parameters | Response Highlights |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/system/health` | Runtime, DB, integrations & latency | — | `status`, `components`, `performance` |
| `GET` | `/api/system/security-audit` | Active security controls & notes | — | `overallStatus`, `controls[]`, `limitations[]` |
| `GET` | `/api/system/test-results` | Automated test suite inventory | — | `suiteCount`, `totalTests`, `suites[]` |
