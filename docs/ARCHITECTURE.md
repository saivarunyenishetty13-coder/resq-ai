# Architecture and workflows

## Implemented request path

```mermaid
flowchart LR
  Browser[Next.js UI] --> Sim[In-memory demo workflow simulator]
  Sim --> Seeds[Fictional in-code seed records]
  Browser --> API[Next.js route handlers]
  API --> Weather[Open-Meteo]
  API --> Domain[Deterministic domain functions]
  Domain --> Seeds
  Domain --> Agents[Six structured software agents]
  Agents --> Plan[Review-only plan response]
  API --> Browser
```

No database, authentication provider, persistent event store, or dispatch service is connected. Workflow simulator state survives only client-side route changes, resets on refresh, and is never sent as a mutation to the API. Agent records in the response are execution records for that request only.

## Agent coordination sequence

```mermaid
sequenceDiagram
  participant U as Operator
  participant C as Central Coordinator API
  participant W as Weather Agent
  participant R as Resource Agent
  participant F as Fleet Agent
  participant P as Route Agent
  participant D as Delivery/Order Agent
  U->>C: Request coordination for demo order
  C->>W: Fetch structured current weather
  W-->>C: LIVE observation or FALLBACK unavailable result
  C->>R: Check required quantities against demo stock
  R-->>C: Availability and shortages
  C->>F: Find available capacity
  F-->>C: Candidate vehicles
  C->>P: Calculate route around supplied closure edges
  P-->>C: Candidate graph paths
  C->>D: Validate proposal prerequisites
  D-->>C: Proposal or blocked result
  C-->>U: Six execution records; dispatch always false
```

## Data relationships

The following is a **conceptual relationship map only**. It is not a database schema and no persistence is implemented.

```mermaid
erDiagram
  INCIDENT ||--o{ EMERGENCY_ORDER : concerns
  EMERGENCY_ORDER ||--|{ ORDER_REQUIREMENT : requests
  RESOURCE ||--o{ ORDER_REQUIREMENT : supplies
  EMERGENCY_ORDER ||--o| VEHICLE_ASSIGNMENT : may_propose
  VEHICLE ||--o{ VEHICLE_ASSIGNMENT : candidate
  EMERGENCY_ORDER ||--o| DELIVERY : may_track
  AGENT_TASK ||--|{ AGENT_EXECUTION : records
  INCIDENT {
    string id
    string status
    string severity
  }
  EMERGENCY_ORDER {
    string id
    string status
  }
  ORDER_REQUIREMENT {
    string resource_id
    number quantity
  }
  RESOURCE {
    string id
    number total
    number reserved
  }
  VEHICLE {
    string id
    string status
    number capacity_kg
  }
  VEHICLE_ASSIGNMENT {
    string order_id
    string vehicle_id
  }
  DELIVERY {
    string order_id
    string state
  }
  AGENT_TASK {
    string id
    string status
  }
  AGENT_EXECUTION {
    string id
    string agent_id
  }
```

## Operational guardrails implemented in this demo

- Weather fallback has no invented observation or risk level.
- Route outputs use `SIMULATED` graph data and explicitly disclaim safety guarantees.
- Inventory calculations validate non-negative quantities and avoid mutating input.
- Order transition and assignment helpers reject invalid states/roles/capacity.
- Coordination only prepares a proposal; API responses hard-code `dispatchAllowed: false`.
- UI review/reservation/vehicle/departure/delivery actions are labelled simulations; they neither verify an operator identity nor trigger a real operation.

These in-process helpers are not a substitute for transactional database constraints or server-side user authentication.
