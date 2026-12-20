# IncidentIQ – Incident & Postmortem Tracker

IncidentIQ is a MERN-stack incident management platform for logging production incidents, tracking investigation timelines, calculating MTTR and maintaining structured postmortems.

## Workspace

- `server/` — Express API, Mongoose models and modular backend services
- `client/` — React/Vite/Tailwind frontend

## Setup

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`.
2. Copy `client/.env.example` to `client/.env` if you need a different API origin.
3. Install dependencies:
   ```powershell
   npm install
   ```
4. Start MongoDB, then run the development apps:
   ```powershell
   npm run dev
   ```

The API health endpoint is `GET http://localhost:5000/api/health`.

## Planned data model

### Incident

- `title`, `description`
- `severity`: `SEV-1`, `SEV-2`, `SEV-3`, `SEV-4`
- `status`: `Open`, `Investigating`, `Identified`, `Monitoring`, `Resolved`
- `affectedService`, `assignedEngineer`
- `resolvedAt`
- `timeline[]`: `{ type, message, status, timestamp }`
- Mongoose timestamps for `createdAt` and `updatedAt`

Status changes automatically add timeline entries. Resolving sets `resolvedAt`; moving away from `Resolved` clears it so reopened incidents cannot keep stale MTTR duration.

### Postmortem

- One report associated with an incident
- Incident summary, impact assessment, timeline, root cause, contributing factors
- Resolution/recovery, what went well, what went wrong
- Corrective/preventive actions, lessons learned
- Reports are generated for resolved incidents and can then be edited.

## API contract

All routes are prefixed with `/api`.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/dashboard` | Calculate incident totals, distributions, seven-day trend, recent incidents, and MTTR |
| `GET` | `/incidents` | List incidents; optional `search`, `severity`, `status`, and `sort` (`newest`, `oldest`, `severity`) query parameters |
| `POST` | `/incidents` | Create an incident |
| `GET` | `/incidents/:id` | Retrieve an incident and timeline |
| `PATCH` | `/incidents/:id` | Edit incident details (change status through the dedicated route) |
| `DELETE` | `/incidents/:id` | Delete an incident |
| `PATCH` | `/incidents/:id/status` | Change status and append an automatic timeline entry |
| `POST` | `/incidents/:id/timeline` | Append a manual timeline update |
| `POST` | `/incidents/:id/postmortem` | Generate a postmortem template for a resolved incident |
| `GET` | `/incidents/:id/postmortem` | Retrieve its saved postmortem |
| `PATCH` | `/incidents/:id/postmortem` | Update postmortem sections |

Validation errors return `400`; missing records return `404`; attempting to create a postmortem before resolution returns `409`. Unexpected server errors return a generic `500` response while the server logs the underlying error.

The dashboard endpoint aggregates live incident records. `open` counts every incident not currently Resolved, `critical` counts SEV-1 incidents, and `mttrMinutes` averages `resolvedAt - createdAt` only for currently Resolved incidents with valid timestamps. MTTR is `null` when no qualifying incidents exist. `weeklyTrends` contains seven UTC calendar days, including days with zero incidents; severity and status distributions include every supported category.

## Incident workflows

The client incident log supports API-backed search, severity/status filters, sorting, create/edit/delete actions, and a detail view. Incident detail provides the status transition control and timestamped manual timeline updates. The API origin defaults to `http://localhost:5000/api` and can be changed through `VITE_API_URL`.

The overview page visualizes live dashboard metrics, seven-day trends, severity and status distributions, and recent incidents. The postmortem workspace lists resolved incidents, generates the structured template from the incident record, and saves edits to the API. A resolved incident detail page links directly to its postmortem.

## Verification

```powershell
npm test --workspaces --if-present
npm run build --workspace client
```