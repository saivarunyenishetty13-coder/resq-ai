# Vercel deployment

## Deploy the demonstration

1. Push the project to the GitHub repository.
2. Import it in Vercel and select the Next.js framework preset.
3. Use `npm run build` as the build command; the output directory is managed by Next.js.
4. The `.env.example` threshold values are optional. No database, auth, or AI credentials are required for the limited demo.
5. Deploy and verify `/`, `/weather`, `/routes`, `/agents`, `/resources`, `/fleet`, `/orders`, `/deliveries`, and `/api/health`.
6. On `/agents`, run coordination for the fictional Secunderabad flood order and inspect the seven-stage sequence, resource availability, vehicle fit, route alternatives, and unresolved risks. Follow the link to `/orders`; confirm simulated approval is gated on a non-blocked plan, then simulate reservation, vehicle assignment, departure, and delivery. Confirm dashboard, inventory, fleet, and delivery views stay consistent. Refresh and confirm all session-only state resets.
7. Check runtime logs after testing the weather API and confirm `/api/health` continues to report `dispatchEnabled: false`.
8. Confirm API responses include `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` headers.

## Production limitations and safety

The currently deployed app is a public, non-persistent demo. Its health API accurately reports persistence and authentication as not configured and dispatch as disabled. Open-Meteo is a free external service, but availability and rate limits are controlled by that service; the application caches successful upstream responses for ten minutes and falls back without invented readings.

The read-only POST APIs validate known demo identifiers, cap JSON bodies at 8 KiB, and sanitize unexpected error responses. They do not authenticate callers or provide durable rate limiting; do not send operational or sensitive data.

The workflow controls are client-side demonstrations only. Simulated approvals use no identity check; simulated dispatch does not call an API or move a real vehicle. In-memory actions reset on refresh and are not audit records. Map overlays and any displayed simulated delivery progress are labelled as fictional; only successful weather observations and loaded OSM tiles are classified as live.

Before any real operational use, configure a persistent PostgreSQL service, implement and test migrations and row-level access policies, configure secure server-side authentication and role checks, add transaction-safe mutations and persistent audit storage, and perform security and operational review. These integrations are not present or verified here. Do not put credentials in the client or commit `.env.local`.

No paid service is required for the demo. Vercel deployment readiness does not mean the app is production-ready for emergency operations. Do not configure or advertise real dispatch, persistent approvals, GPS tracking, or database-backed inventory until those services are implemented, secured, and independently verified.
