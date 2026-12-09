# API reference

All JSON responses in the current demo are read-only; there are no authenticated mutation endpoints. The separate browser workflow simulator does not call these APIs and resets when the page is refreshed.

## `GET /api/health`

Returns application mode and capability status. Does not verify live weather connectivity. Current expected values include:

```json
{
  "status": "ok",
  "mode": "restricted-demo",
  "persistence": "not-configured",
  "authentication": "not-configured",
  "dispatchEnabled": false
}
```

## `GET /api/weather?location=hyderabad`

Supported `location` values: `hyderabad`, `vijayawada`, `mumbai`, `delhi`. Unknown values return HTTP 400. The route calls Open-Meteo with an 8-second timeout and upstream revalidation of 600 seconds. A validated response uses `source: "LIVE"`; upstream errors or invalid data return HTTP 200 with `source: "FALLBACK"`, null observation fields, `risk.level: "UNKNOWN"`, and a notice.

Weather risk is a configurable precipitation/wind advisory, not a disaster observation:

- `RESQ_MODERATE_RAIN_MM` (default 5)
- `RESQ_HIGH_RAIN_MM` (default 20)
- `RESQ_MODERATE_WIND_KMH` (default 40)
- `RESQ_HIGH_WIND_KMH` (default 60)

## `POST /api/routes`

Request:

```json
{
  "origin": "malkajgiri",
  "destination": "secunderabad",
  "closures": ["malkajgiri-secunderabad"]
}
```

Valid nodes and edges are defined in `src/lib/operations/route-planner.ts`. Invalid JSON or IDs return HTTP 400. Successful responses return zero to three routes, `source: "SIMULATED"`, and a notice that the graph is not live or safety-verified. This is not OSRM or OSM road routing.

## `POST /api/agents/coordinate`

Request:

```json
{
  "requestId": "ORD-142",
  "closures": ["malkajgiri-secunderabad"]
}
```

The six deterministic agents execute in sequence and return task/execution IDs, input/output summaries, timestamps, status, a proposed route/vehicle, and warnings. Unknown orders or invalid input return HTTP 400. It does not persist results or mutate orders, inventory, vehicles, or deliveries. `plan.dispatchAllowed` is always `false`.

## Not implemented

There are no incident CRUD, inventory reservation, approval/rejection, dispatch, delivery-update, authentication, or audit-log endpoints. UI workflow actions are in-memory demonstrations only: they do not represent authenticated approval, durable inventory changes, real dispatch, GPS events, or audit records.
