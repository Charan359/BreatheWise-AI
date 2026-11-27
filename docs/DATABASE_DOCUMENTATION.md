# BreatheWise AI — Database Documentation

BreatheWise AI uses **MongoDB** via **Mongoose** (`server/src/models/`) when `MONGODB_URI` is configured, and gracefully falls back to an **in-memory store** when MongoDB is unavailable so local evaluation and demonstration mode work without external dependencies.

---

## Collections Overview

### 1. `CommutePreference` (`server/src/models/CommutePreference.ts`)
Stores user commuting preferences for route planning.
- **Key Fields**: `userId` (indexed), `preferredModes[]`, `avoidHighTraffic`, `prioritizeLowAqi`
- **Indexes**: `userId`

### 2. `CommuteHistory` (`server/src/models/CommuteHistory.ts`)
Stores planned commute evaluations.
- **Key Fields**: `userId`, `origin`, `destination`, `travelMode`, `distanceKm`, `durationMinutes`, `estimatedCO2eKg`, `routeSource`, `createdAt`

### 3. `SustainableActivity` (`server/src/models/SustainableActivity.ts`)
Tracks user-logged low-emission trips and estimated avoided CO₂e against a petrol car baseline (UK DESNZ/DEFRA 2024 factors).
- **Key Fields**: `activityId` (unique), `userId`, `activityType`, `distanceKm`, `estimatedCO2eKg`, `baselineAvoidedCO2eKg`, `emissionFactorReference`, `activityDate`, `notes`
- **Indexes**:
  - `activityId` (unique)
  - `userId`
  - `activityDate`
  - Compound `{ userId: 1, activityDate: -1 }` (optimizes weekly/monthly impact queries)

### 4. `EmissionFactor` (`server/src/models/EmissionFactor.ts`)
Reference collection for documented kg CO₂e/km factors per transport mode.
- **Key Fields**: `modeId` (unique), `label`, `kgCO2ePerKm`, `sourceReference`

### 5. `CommunityReport` (`server/src/models/CommunityReport.ts`)
Stores privacy-safe, citizen-submitted air quality observations (explicitly labeled as *unverified observations*, never converted to official AQI).
- **Key Fields**: `reportId` (unique), `reportCategory`, `description`, `city`, `areaLabel`, `latitude` (rounded to 2 decimals / ~1 km grid), `longitude` (rounded to 2 decimals), `displayAlias` (pseudonymous), `verificationStatus` (`Unverified Observation`, `Under Review`, `Acknowledged`, `Archived`), `createdAt`

### 6. `CommunityChallenge` (`server/src/models/CommunityChallenge.ts`)
Defines community sustainability challenges (e.g., *Clean Air Week*, *Zero-Car Commute Sprint*).
- **Key Fields**: `challengeId` (unique), `title`, `description`, `targetDistanceKm`, `badgeReward`, `startDate`, `endDate`

### 7. `ChallengeParticipation` (`server/src/models/ChallengeParticipation.ts`)
Links users to challenges with deduplicated activity tracking.
- **Key Fields**: `userId`, `challengeId`, `progress`, `countedActivityIds[]` (prevents double-counting the same `SustainableActivity`), `completionStatus` (`In Progress` | `Completed`), `joinedAt`, `completedAt`
- **Indexes**:
  - Compound unique `{ userId: 1, challengeId: 1 }`

### 8. `Achievement` (`server/src/models/Achievement.ts`)
Catalog of environmental badges and transparent unlock criteria.
- **Key Fields**: `achievementId` (unique), `title`, `description`, `category`, `threshold`, `points`

### 9. `UserAchievement` (`server/src/models/UserAchievement.ts`)
Tracks earned achievements per user.
- **Key Fields**: `userId`, `achievementId`, `earnedAt`
