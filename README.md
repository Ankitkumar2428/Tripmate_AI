# TripMate AI – Multi-Agent Travel Planning Assistant

> An AI-powered, full-stack travel planning platform where **five specialized AI agents** collaborate under a **central Travel Orchestrator** to turn simple travel preferences into complete, budget-checked, map-ready itineraries with live conversational editing.

**Quick Links:** [Full Project Report](./PROJECT_REPORT.md) · [System Architecture](./ARCHITECTURE.md) · [API Documentation](./API_DOCS.md) · [Quick Start](#team-onboarding--quick-start)

---

## Table of Contents

- [Why TripMate AI?](#why-tripmate-ai)
- [How the Multi-Agent System Works](#how-the-multi-agent-system-works)
- [Supported Real-World Scenarios](#supported-real-world-scenarios)
- [Tech Stack](#tech-stack)
- [Team Guide: Where Everything Lives](#team-guide-where-everything-lives)
- [Team Onboarding & Quick Start](#team-onboarding--quick-start)
- [Environment Variables Reference](#environment-variables-reference)
- [Available Scripts](#available-scripts)
- [Testing Guide](#testing-guide)
- [Deployment (Atlas + Render + Vercel)](#deployment-atlas--render--vercel)
- [Troubleshooting for Team Members](#troubleshooting-for-team-members)

---

## Why TripMate AI?

Planning a trip usually means juggling dozens of browser tabs for attractions, day-by-day routing, hotels, trains/buses, weather, and spreadsheets. **TripMate AI** replaces that manual workflow with real backend **multi-agent LLM orchestration**:

- **Not a single prompt wrapper:** Each agent has a dedicated system prompt, temperature/token configuration, and strict JSON schema.
- **Live progress visibility:** Users watch each agent transition from `pending` → `running` → `completed` (or `failed`) in real time over Server-Sent Events (SSE).
- **Grounded & transparent:** Integrates real OpenStreetMap coordinates, Wikipedia GeoSearch landmarks, and Open-Meteo forecasts where available, and explicitly labels all prices and hotel/transit options as AI-generated estimates (never fabricated live bookings).
- **Interactive & persistent:** Users can inspect Recharts budget charts, explore Leaflet maps, chat with an AI Travel Assistant to modify saved plans in MongoDB, and export a formatted multi-page PDF.

---

## How the Multi-Agent System Works

```mermaid
flowchart TD
    U[User Submits Trip Form] --> O1[1. Travel Orchestrator Init\nValidate input + OpenStreetMap & Open-Meteo lookups]
    O1 --> D[2. Destination Research Agent\nAttractions, hidden gems & coordinates]
    D --> I[3. Itinerary Planning Agent\nClustered Morning / Afternoon / Evening days]
    I --> B[4a. Budget Optimization Agent\n5 INR categories + Low/Med/Premium tiers]
    I --> A[4b. Accommodation & Transport Agent\nStays, intercity & local transit estimates]
    I --> T[4c. Travel Assistant Agent\nPacking, weather, local food & safety tips]
    B --> O2[5. Travel Orchestrator Finalize\nBudget-itinerary consistency check & save to MongoDB]
    A --> O2
    T --> O2
```

| Step | Agent | Execution | Responsibility |
| :--- | :--- | :--- | :--- |
| 1 | **Travel Orchestrator (Init)** | Sequential | Validates request via `validateTrip.js` and runs parallel OSM + Open-Meteo lookups. |
| 2 | **Destination Research Agent** | Sequential | Recommends 6–9 attractions (including hidden gems), highlights, and coordinates. |
| 3 | **Itinerary Planning Agent** | Sequential | Creates balanced, proximity-clustered Morning/Afternoon/Evening schedules for every day. |
| 4a | **Budget Optimization Agent** | **Parallel** | Estimates INR costs across 5 categories + Low/Medium/Premium tiers & saving tips. |
| 4b | **Accommodation & Transport Agent** | **Parallel** | Recommends stay categories, neighborhoods, intercity routes, and local transit. |
| 4c | **Travel Assistant Agent** | **Parallel** | Generates packing checklist, local food guide, safety tips, and powers follow-up chat edits. |
| 5 | **Travel Orchestrator (Finalize)** | Sequential | Cross-checks itinerary costs vs budget allocation vs target budget and persists to MongoDB. |

---

## Supported Real-World Scenarios

Pre-built 1-click scenarios are available directly on the Landing Page and Dashboard:
1. **Budget-Friendly Trip:** Delhi → Manali (4 Days, 2 Travellers, ₹12,000, `Budget`)
2. **Family Vacation:** Mumbai → Jaipur (3 Days, 4 Travellers, ₹25,000, `Family`)
3. **Adventure Trip:** Delhi → Rishikesh (2 Days, 2 Travellers, ₹9,000, `Adventure`)

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, React Router v7, Axios, Lucide React, Recharts, Leaflet (OpenStreetMap), jsPDF |
| **Backend** | Node.js (ESM), Express.js, Mongoose ODM, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit` |
| **Database** | MongoDB Atlas (or local `mongod` for development) |
| **AI Gateway** | Google Gemini API (`GEMINI_API_KEY`, `GEMINI_MODEL`, default `gemini-2.5-flash`) with optional OpenRouter fallback |
| **External APIs** | OpenStreetMap Nominatim, Wikipedia GeoSearch API, Open-Meteo Forecast API (modular & optional) |
| **Testing** | Node.js built-in test runner (`node --test`), Supertest |

---

## Team Guide: Where Everything Lives

Use this map when picking up frontend, backend, or AI prompt tasks:

```text
Agentic_project/
├── PROJECT_REPORT.md               # Complete end-to-end project report for team & reviewers
├── ARCHITECTURE.md                 # Multi-agent DAG & schema overview
├── API_DOCS.md                     # REST & SSE API endpoint reference
├── render.yaml                     # Render deployment blueprint (backend)
├── package.json                    # Root convenience scripts
│
├── server/                         # Express + MongoDB + Multi-Agent Backend
│   ├── server.js                   # Express app setup, CORS, Helmet, rate limiter, /api/health
│   ├── config/
│   │   ├── db.js                   # MongoDB connection helper
│   │   └── aiConfig.js             # OpenRouter model, timeouts, per-agent temperatures & token limits
│   ├── agents/                     # Edit prompts & agent schemas here
│   │   ├── orchestratorAgent.js    # Sequential + parallel DAG & SSE progress emitter
│   │   ├── destinationAgent.js
│   │   ├── itineraryAgent.js
│   │   ├── budgetAgent.js
│   │   ├── accommodationAgent.js
│   │   └── travelAssistantAgent.js # Tips generation + conversational itinerary modification
│   ├── services/
│   │   ├── aiService.js            # Reusable OpenRouter HTTP client + retry/timeout + test mock hook
│   │   ├── placesService.js        # OpenStreetMap Nominatim + Wikipedia GeoSearch
│   │   └── weatherService.js       # Open-Meteo forecast/reference weather
│   ├── models/                     # User.js, Trip.js, Conversation.js
│   ├── controllers/                # authController.js, tripController.js, chatController.js
│   ├── routes/                     # authRoutes.js, tripRoutes.js, chatRoutes.js
│   ├── middleware/                 # authMiddleware.js (JWT), errorMiddleware.js
│   ├── utils/                      # validateTrip.js, parseAIResponse.js
│   └── tests/                      # agentsAndUtils.test.js, api.integration.test.js
│
└── client/                         # React + Vite + Tailwind Frontend
    ├── vercel.json                 # SPA rewrite rules for Vercel
    └── src/
        ├── api/client.js           # Axios instance + streamTripGeneration() SSE reader
        ├── context/                # AuthContext.jsx, ToastContext.jsx
        ├── components/             # AgentActivityPanel, BudgetChart, TripMap, EditTripDialog, ConfirmDialog, Navbar
        ├── pages/                  # LandingPage, AuthPage, DashboardPage, PlanTripPage, TripResultsPage, ChatAssistantPage, MyTripsPage
        └── utils/exportTripPdf.js  # Multi-page PDF generator
```

---

## Team Onboarding & Quick Start

### 1. Prerequisites
- **Node.js** `>= 20` (tested on Node `v25.6.0`) and `npm`
- **MongoDB**: Either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or local `mongod`
- **OpenRouter API Key**: Get one at [openrouter.ai](https://openrouter.ai/)

### 2. Install All Dependencies
From the repository root:
```bash
npm run install:all
```

### 3. Configure Environment Variables
Copy the example files if `.env` does not already exist:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Open `server/.env` and fill in your `GEMINI_API_KEY`, `MONGODB_URI`, and `JWT_SECRET`.

### 4. Start Both Servers (2 Terminals)
```bash
# Terminal 1 — Start Express Backend (http://localhost:5050)
npm run dev:server

# Terminal 2 — Start React Vite Frontend (http://localhost:5173)
npm run dev:client
```

### 5. Verify Backend Health
Visit `http://localhost:5050/api/health` in your browser or run:
```bash
curl http://localhost:5050/api/health
```
You should see `"status": "healthy"`, `"database": "connected"`, and `"aiConfigured": true`.

---

## Environment Variables Reference

### Backend (`server/.env`)

| Variable | Required | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5050` | Express server port |
| `NODE_ENV` | No | `development` | Enables production CORS enforcement when `production` |
| `CLIENT_URL` | Yes (prod) | `http://localhost:5173` | Comma-separated allowed frontend origin(s) for CORS |
| `MONGODB_URI` | **Yes** | `mongodb://127.0.0.1:27017/tripmate_ai` | MongoDB Atlas or local connection string |
| `JWT_SECRET` | **Yes** | *(random 32+ char string)* | Secret for signing/verifying auth JWTs |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration window |
| `AI_PROVIDER` | No | `gemini` | AI provider (`gemini` or `openrouter`) |
| `GEMINI_API_KEY` | **Yes** | `AIza...` | Google Gemini API key (never exposed to frontend) |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model ID used across agents |
| `AI_TIMEOUT_MS` | No | `45000` | Per-agent request timeout in milliseconds |
| `OPENROUTER_API_KEY` | Optional | `sk-or-v1-...` | Optional OpenRouter key if `AI_PROVIDER=openrouter` |

### Frontend (`client/.env`)

| Variable | Required | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | Yes | `http://localhost:5050/api` | Base URL for backend REST & SSE requests |

---

## Available Scripts

| Command (from root) | Action |
| :--- | :--- |
| `npm run install:all` | Installs dependencies in both `server/` and `client/` |
| `npm run dev:server` | Runs Express server with `node --watch server.js` |
| `npm run dev:client` | Runs Vite React dev server on port `5173` |
| `npm run test:server` | Runs backend unit and HTTP integration tests |
| `npm run build:client` | Builds production React bundle into `client/dist/` |

---

## Testing Guide

### Backend Unit & Integration Tests
```bash
npm run test:server
```
- **Unit tests (`server/tests/agentsAndUtils.test.js`)**: Tests JSON extraction (`parseAIResponse`), form/input validation (`validateTripInput`), and full 7-step orchestrator event flow (`orchestrateTripPlan`) using deterministic mock AI responses.
- **Integration tests (`server/tests/api.integration.test.js`)**: Tests Register → Login → `/me` → SSE trip generation → Trip CRUD → AI Chat modification & apply-to-DB → Missing-key `503` error handling → Delete. Connects to `TEST_MONGODB_URI` or `mongodb://127.0.0.1:27018/tripmate_ai_test` (skips the DB integration suite gracefully if no test MongoDB instance is running on that port).

### Frontend Build Verification
```bash
npm run build:client
```

---

## Deployment (Atlas + Render + Vercel)

1. **Database (MongoDB Atlas):** Create an M0 cluster, configure database user + IP allowlist, and copy the `mongodb+srv://...` URI.
2. **Backend (Render):** Use [render.yaml](./render.yaml) (Root Directory: `server`, Start: `npm start`, Health Check: `/api/health`). Set `MONGODB_URI`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `JWT_SECRET`, and `CLIENT_URL`.
3. **Frontend (Vercel):** Import the repo with Root Directory set to `client` (Vite framework preset). Set `VITE_API_URL` to your deployed Render API URL (`https://<your-app>.onrender.com/api`). [client/vercel.json](./client/vercel.json) automatically rewrites client routes to `index.html`.

---

## Troubleshooting for Team Members

- **`503 GEMINI_API_KEY is not configured`**: Add a valid Gemini API key in `server/.env` and restart `npm run dev:server`.
- **Database connection failed on startup**: Make sure local `mongod` is running or your Atlas `MONGODB_URI` & IP whitelist are configured.
- **Map markers missing for a niche town**: Nominatim may not return coordinates for ambiguous names; try adding the state/country (e.g., `"Kasol, Himachal Pradesh"`). The app still generates the full itinerary even if geocoding or Open-Meteo is unreachable.
- **Need full project details for documentation/reviews?** Read [PROJECT_REPORT.md](./PROJECT_REPORT.md).
