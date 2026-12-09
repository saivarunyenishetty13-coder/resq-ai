import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "RESQ AI",
    mode: "restricted-demo",
    persistence: "not-configured",
    authentication: "not-configured",
    weather: "Open-Meteo checked per request with fallback",
    ai: "deterministic software agents; no external AI service",
    dispatchEnabled: false,
    timestamp: new Date().toISOString(),
  });
}
