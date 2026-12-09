# TripMate AI – REST & SSE API Documentation

Base URL (local): `http://localhost:5000/api`

All private endpoints require header:
```http
Authorization: Bearer <jwt_token>
```

---

## Health Check

### `GET /api/health`
Returns service status, MongoDB connection status, and whether OpenRouter is configured.

---

## Authentication

### `POST /api/auth/register`
Body: `{ "name": "Aarav", "email": "aarav@example.com", "password": "Password@123" }`
Response `201`: `{ "success": true, "token": "...", "user": { "id": "...", "name": "...", "email": "..." } }`

### `POST /api/auth/login`
Body: `{ "email": "aarav@example.com", "password": "Password@123" }`
Response `200`: `{ "success": true, "token": "...", "user": { ... } }`

### `GET /api/auth/me` *(Private)*
Response `200`: `{ "success": true, "user": { ... } }`

---

## Travel Planning & Trips *(All Private)*

### `POST /api/trips/generate`
Runs the full multi-agent orchestrator and returns `201` with `{ "success": true, "trip": { ... } }`.

Request body:
```json
{
  "source": "Delhi",
  "destination": "Manali",
  "startDate": "2026-12-20",
  "endDate": "2026-12-23",
  "travellers": 2,
  "budget": 12000,
  "travelStyle": "Budget",
  "interests": ["Nature", "Adventure", "Food"],
  "preferredTransport": "Bus",
  "additionalRequirements": "Prefer hostels in Old Manali"
}
```

### `POST /api/trips/generate/stream`
Same request body. Streams Server-Sent Events (`text/event-stream`):
- `event: progress` — `{ "type": "workflow_init" | "agent_status", "step": { ... }, "steps": [...] }`
- `event: complete` — `{ "success": true, "trip": { ... } }`
- `event: error` — `{ "success": false, "message": "...", "code": "..." }`

### `GET /api/trips`
Returns `{ "success": true, "count": N, "trips": [...] }` sorted newest first.

### `GET /api/trips/:id`
Returns `{ "success": true, "trip": { ... } }`.

### `PUT /api/trips/:id`
Updates editable trip fields (`title`, `budget`, `travellers`, `travelStyle`, `userNotes`, `isSaved`, `itinerary`, `budgetBreakdown`).

### `POST /api/trips/:id/regenerate`
Re-runs the multi-agent orchestrator for an existing saved trip and updates it in MongoDB.

### `DELETE /api/trips/:id`
Deletes the trip and its associated `Conversation` document.

---

## AI Travel Assistant *(All Private)*

### `GET /api/chat/:tripId`
Fetches (or initializes) the `Conversation` for the specified trip.

### `POST /api/chat/:tripId`
Body: `{ "message": "Can you reduce my trip budget?" }`
Response `200`: Returns `{ "success": true, "reply": "...", "message": { ... }, "conversation": { ... } }`. If the assistant proposes itinerary/budget/stay changes, `message.suggestedModification.hasChanges` is `true` and includes a structured `patch`.

### `POST /api/chat/:tripId/apply/:messageId`
Applies the confirmed `suggestedModification.patch` from the specified assistant message to the saved `Trip` document in MongoDB and marks the modification as `applied: true`.
