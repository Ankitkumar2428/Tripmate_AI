# TripMate AI – System & Multi-Agent Architecture

## 1. High-Level Overview

TripMate AI separates concerns cleanly into a React SPA (`client/`), an Express REST/SSE API (`server/`), MongoDB persistence (`User`, `Trip`, `Conversation`), modular external context providers (`placesService`, `weatherService`), and an OpenRouter-backed multi-agent orchestration layer (`server/agents/`).

---

## 2. Multi-Agent Orchestration Workflow

```text
User Request (POST /api/trips/generate or /api/trips/generate/stream)
   │
   ▼
[1] Travel Orchestrator (Init)
   ├── Validate & normalize inputs (validateTrip.js)
   ├── Parallel external lookups:
   │     ├── placesService.js (OpenStreetMap Nominatim + Wikipedia GeoSearch)
   │     └── weatherService.js (Open-Meteo Forecast API)
   │
   ▼ (Sequential)
[2] Destination Research Agent (destinationAgent.js)
   ├── Inputs: User preferences + OSM coordinates/landmarks + weather context
   └── Output: Summary, highlights, 6–9 attractions (with coordinates), hidden gems
   │
   ▼ (Sequential — depends on Destination Research)
[3] Itinerary Planning Agent (itineraryAgent.js)
   ├── Inputs: Researched attractions + durationDays + travelStyle + interests
   └── Output: Day 1..N (Morning, Afternoon, Evening clustered by proximity)
   │
   ├──────────────────────────┬──────────────────────────┐
   ▼ (Parallel)               ▼ (Parallel)               ▼ (Parallel)
[4a] Budget Optimization    [4b] Accommodation &       [4c] Travel Assistant
     Agent                       Transport Agent            Agent (Tips Mode)
   - 5 INR categories          - Stay categories          - Packing checklist
   - Low/Med/Premium tiers     - Intercity & local        - Weather notes
   - Saving tips               - AI estimate disclaimers  - Local food & safety
   └──────────────────────────┴──────────────────────────┘
   │
   ▼ (Sequential)
[5] Travel Orchestrator (Finalize)
   ├── Checks itinerary daily costs vs Budget Agent total vs User target budget
   ├── Classifies budgetStatus (within_budget | tight_budget | exceeds_budget)
   ├── Records execution durations & statuses for all 7 workflow steps
   └── Saves unified Trip document to MongoDB & emits SSE 'complete' event
```

---

## 3. Centralized AI Service (`server/services/aiService.js`)

- Configured via `server/config/aiConfig.js` and environment variables (`AI_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `AI_TIMEOUT_MS`, plus optional OpenRouter fallback).
- Never exposes API keys to the client.
- Enforces `AbortController` timeouts and retries transient HTTP 429/5xx errors.
- Parses and validates every agent response with `parseAIResponse.js` before passing data downstream.

---

## 4. Database Schema Relationships

- **User** (`users`): `_id`, `name`, `email` (unique), `password` (bcrypt hashed), timestamps.
- **Trip** (`trips`): `_id`, `userId` → `User._id`, trip parameters, `overview`, `itinerary[]`, `budgetBreakdown`, `accommodation`, `transportation`, `attractions[]`, `travelTips`, `weatherInfo`, `coordinates`, `agentExecution`.
- **Conversation** (`conversations`): `_id`, `userId` → `User._id`, `tripId` → `Trip._id` (unique pair), `messages[]` (including `suggestedModification.patch` and `applied` state).
