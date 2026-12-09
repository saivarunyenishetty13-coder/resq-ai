# Testing summary

Run `npm test`, `npm run lint`, and `npm run build`.

## Current automated test coverage

The Node built-in test suite covers:

- Inventory arithmetic, invalid values, duplicate reservations, and over-allocation.
- Browser-session workflow simulation through approval/rejection, reservation, vehicle assignment, simulated departure, and completed delivery stock reconciliation.
- Approval role checks, valid and invalid order transitions, and dispatch prerequisite rules.
- Vehicle availability, conflicting assignment, and capacity checks.
- Route alternatives, closure exclusion, and invalid nodes/closures.
- Dashboard totals and computed inventory availability.
- Weather risk thresholds, live response parsing, fallback behavior, and unknown risk.
- Six-agent coordination record output and dispatch remaining disabled.

Weather tests use a mocked fetch response; they do not prove Open-Meteo is reachable. Deployment requests should be verified separately.

The browser-session workflow simulation is not an integration test of a protected API. It has no database, identity provider, durable audit store, or dispatch service.

## Not covered / not implemented

There are no integration or end-to-end tests for database transactions, authentication, persistent audit records, incident changes, approvals, dispatch, or delivery lifecycle because these features are not configured or exposed. Mobile-browser and assistive-technology testing has not been executed.

The test command uses Node's experimental built-in TypeScript type stripping. Use Node 22.6 or newer. No third-party test package is required.
