# API reference

All JSON responses in the current demo are read-only; there are no authenticated mutation endpoints. The separate browser workflow simulator does not call these APIs and resets when the page is refreshed. POST endpoints require `Content-Type: application/json`, reject unknown fields/IDs, and cap streamed request bodies at 8 KiB. Unexpected server errors return generic messages rather than internal exception text. These endpoints remain public and have no durable rate limiter or authentication; do not send sensitive or operational data.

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

Valid nodes and edges are defined in `src/lib/operations/route-planner.ts`. Invalid JSON, unsupported fields, unknown node/road IDs, and duplicate closures return HTTP 400; wrong content type returns 415; oversized bodies return 413. Unexpected calculation failures return a generic HTTP 500 response. Successful responses return zero to three routes, `source: "SIMULATED"`, and a notice that the graph is not live or safety-verified. This is not OSRM or OSM road routing.

## `POST /api/agents/coordinate`

Request:

```json
{
  "requestId": "ORD-142",
  "closures": ["malkajgiri-secunderabad"],
  "scenario": {
    "orderStatus": "PENDING_APPROVAL",
    "resources": [
      { "id": "water", "totalQuantity": 12840, "reservedQuantity": 0 },
      { "id": "food", "totalQuantity": 7200, "reservedQuantity": 1200 },
      { "id": "first-aid", "totalQuantity": 840, "reservedQuantity": 0 },
      { "id": "medicine", "totalQuantity": 620, "reservedQuantity": 0 },
      { "id": "blankets", "totalQuantity": 3100, "reservedQuantity": 300 }
    ],
    "vehicles": [
      {
        "id": "VH-021",
        "status": "AVAILABLE",
        "currentLoadKg": 0,
        "assignedOrderId": null,
        "locationNode": "malkajgiri"
      },
      {
        "id": "VH-014",
        "status": "IN_TRANSIT",
        "currentLoadKg": 900,
        "assignedOrderId": "ORD-141",
        "locationNode": "secunderabad"
      },
      {
        "id": "VH-008",
        "status": "ASSIGNED",
        "currentLoadKg": 1600,
        "assignedOrderId": "ORD-140",
        "locationNode": "charminar"
      },
      {
        "id": "VH-027",
        "status": "AVAILABLE",
        "currentLoadKg": 0,
        "assignedOrderId": null,
        "locationNode": "begumpet"
      }
    ]
  }
}
```

Six deterministic agents run through seven ordered execution stages: Central Coordination intake, weather, resources, fleet, route, delivery/order management, and Central Coordination synthesis. Each record contains its agent/stage IDs, execution/task IDs, input summary, decision, concise reasoning summary, structured output, status, timestamps, and a sanitized error when applicable. The central result consumes the earlier assessments and includes available supplies, vehicle and route recommendations, alternatives, warnings, and unresolved risks. Unknown orders or invalid input return HTTP 400; unexpected execution failures return a generic HTTP 500 response. Results are retained in browser memory across navigation (up to five runs) and reset on refresh. The API does not mutate or persist orders, inventory, vehicles, or deliveries. `plan.dispatchAllowed` is always `false`.

The `scenario` object is optional for API callers. When supplied, it must include every known resource and vehicle exactly once; quantities cannot exceed seed stock or vehicle capacity, and vehicle status must be consistent with assignment fields. The browser UI sends its current session-only workflow snapshot so the agent assessment reflects simulated approval, reservation, assignment, or delivery state. Snapshot values are still client-controlled and are used only for this read-only assessment; they are neither authoritative nor persisted.

## Not implemented

There are no incident CRUD, inventory reservation, approval/rejection, dispatch, delivery-update, authentication, or audit-log endpoints. UI workflow actions are in-memory demonstrations only: they do not represent authenticated approval, durable inventory changes, real dispatch, GPS events, or audit records.
