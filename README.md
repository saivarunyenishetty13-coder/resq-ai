# RESQ AI

**Live demo:** [https://resq-ai-sooty.vercel.app](https://resq-ai-sooty.vercel.app)

RESQ AI is an emergency-response coordination **demonstration**, not an operational emergency service. The Hyderabad incident, stock, vehicles, orders, locations, and road network are fictional. Do not use the public demo for real emergency decisions or enter personal or sensitive information.

## What works in this version

- Dashboard metrics are computed from one shared fictional dataset.
- Every in-code operational record is marked `SIMULATED`.
- Weather is fetched from Open-Meteo on request for Hyderabad, Vijayawada, Mumbai, or Delhi. Responses are marked `LIVE` only after a successful, validated response; failures return an explicit `FALLBACK` with unknown risk and no fabricated weather values.
- Weather thresholds provide advisory risk levels only. They are not flood detection or route-safety determinations.
- Route planning uses a deterministic shortest-time algorithm over a small illustrative road graph; configured graph closures are excluded. It is not live OSM/OSRM routing and does not guarantee safety.
- Six deterministic software agents run from the Agents page, return structured execution records, and prepare a review-only plan. The execution results exist only in the response/current browser page session.
- Pure domain helpers validate inventory reservation arithmetic, order-state transitions, role eligibility, and vehicle capacity.
- Public read-only POST APIs accept only known demo IDs and road nodes, enforce an 8 KiB JSON body limit, and return generic server errors rather than internal exception text. Browser security headers deny framing and unused device permissions.
- Inventory, fleet, orders, and deliveries include an explicitly labelled browser-session simulator: fictional review, reservation, vehicle assignment, departure, and delivery steps update the related views and dashboard metrics. Refreshing the page resets this state.
- `/api/health` reports that persistence, authentication, and dispatch are not configured.

## Important limitations

This deployment is a non-persistent demonstration:

- There is no configured PostgreSQL/Supabase database, authentication, role verification, persistent audit log, or durable agent history.
- API endpoints are public and have no identity verification or durable rate limiting. They are read-only demonstration services; do not send sensitive or operational data.
- The approval and lifecycle helpers are tested domain logic, not a protected operational API. UI approvals are hypothetical demo actions and do not verify a user or create real approvals.
- Workflow controls change only in-memory browser demo state. They do not call mutation endpoints, and no stock, vehicle, order, delivery, or audit changes are persisted. “Simulate dispatch” never contacts a dispatch service or moves a real vehicle.
- The map is an interactive Leaflet map with OpenStreetMap tiles when available; incident, facility, vehicle, and closure overlays use fictional coordinates. There is no live road routing or GPS tracking.
- Delivery progress appears only after a user advances the simulated workflow. Seed delivery states are fictional; no ETA or real-time tracking is inferred.
- No Google services or external AI models are used. Agents are deterministic software services.

Consequently this project is **not production-ready for real emergency response**. A secured persistent backend, identity provider, database migrations/RLS, and operational review are required before enabling mutations or dispatch.

## Architecture

- **Next.js App Router / TypeScript:** dashboard, operational views, and route handlers.
- **Domain services:** shared seed data, inventory calculations, order transitions, route graph search, weather parsing, and agent orchestration.
- **External service:** Open-Meteo forecast endpoint, called server-side with a 10-minute upstream cache and an 8-second timeout.
- **Simulation:** incident, inventory, request, vehicle, workflow, and graph records have a `SIMULATED` data source. Client workflow changes reset on refresh and are not written to local storage or a server.
- **No database or authentication integration is currently configured.**

See [architecture and workflow diagrams](./docs/ARCHITECTURE.md), [API documentation](./docs/API.md), and [testing summary](./docs/TESTING.md).

## The six deterministic agents

1. **Weather Intelligence:** consumes a structured Open-Meteo result or explicit unavailable fallback.
2. **Resource Intelligence:** checks requested quantities against available fictional inventory.
3. **Fleet Monitoring:** selects vehicles from fictional fleet records with sufficient unoccupied capacity.
4. **Route Optimisation:** calculates candidate paths over an illustrative graph and excludes supplied closure edges.
5. **Delivery and Order Management:** validates prerequisites and prepares a proposal only; does not dispatch.
6. **Central Coordination:** records execution outcomes, consolidates warnings, and ensures the plan is marked as requiring approval or blocked.

An agent execution is not an independent AI model. The implementation uses deterministic code; it does not depend on paid AI APIs.

## Local setup

Requirements: Node.js 22.6+ and npm.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. `.env.local` is optional; the example contains only advisory threshold values and no credentials.

## Data-source labels

- `LIVE`: validated data returned by Open-Meteo.
- `DATABASE`: reserved classification; no database source is configured in this build.
- `SIMULATED`: fictional records or illustrative graph data.
- `FALLBACK`: live weather could not be obtained; values remain unknown rather than being presented as observations.
- Map tile status describes the OpenStreetMap tile request only; it does not make the fictional overlays live.

## APIs

- `GET /api/health` — current capability/configuration disclosure.
- `GET /api/weather?location=hyderabad` — weather observations/forecast or labelled fallback.
- `POST /api/routes` — calculate illustrative graph routes; body: `{"origin":"malkajgiri","destination":"secunderabad","closures":["malkajgiri-secunderabad"]}`.
- `POST /api/agents/coordinate` — execute review-only coordination; body: `{"requestId":"ORD-142"}`. This does not mutate or persist records.

Detailed requests and responses are described in [API docs](./docs/API.md).

## Tests and checks

```powershell
npm test
npm run lint
npm run build
```

The test command uses Node's built-in test runner and Node's TypeScript type stripping; no separate test framework or service is required. See [testing summary](./docs/TESTING.md).

## Vercel deployment

See [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md). Vercel can host the demonstration and weather/route APIs, but its serverless functions do not provide durable in-memory state. Do not enable operational mutation without a configured persistent database and server-side authentication/authorization.
