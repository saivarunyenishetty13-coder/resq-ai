# RESQ AI

**Live demo:** [https://resq-ai-sooty.vercel.app](https://resq-ai-sooty.vercel.app)

RESQ AI is a Next.js emergency operations command centre for coordinating incidents, relief inventory, vehicles, routes, approvals and deliveries. The Hyderabad flood scenario is fictional and clearly labelled demonstration data.


## Features

- Central emergency dashboard
- Incident, weather, inventory, fleet, route, order and delivery views
- Six specialised operational agent activity views
- Human approval-oriented dispatch workflow
- Simulated road closure and route reassessment
- Audit and data-source status views
- Responsive dark operations interface
- Optional Supabase and Gemini configuration

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Core functionality works in restricted demo mode without credentials.

## Configuration

Copy `.env.example` to `.env.local` and configure only if available:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

Never expose service-role or Gemini keys in client code.

## Integrations

- Weather: Open-Meteo-compatible with deterministic simulated fallback
- Maps: Leaflet/OpenStreetMap-compatible presentation
- Routing: deterministic demo route comparison
- AI: optional Gemini integration; core logic does not require AI
- Database: Supabase-ready; current demo works without database credentials

## Verification

```bash
npm run lint
npm run build
curl http://localhost:3000/api/health
```
