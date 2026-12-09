import { NextRequest, NextResponse } from "next/server";
import { planRoutes } from "@/lib/operations/route-planner";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "A route request object is required." }, { status: 400 });
  }
  const input = body as { origin?: unknown; destination?: unknown; closures?: unknown };
  if (typeof input.origin !== "string" || input.origin.length > 50 || typeof input.destination !== "string" || input.destination.length > 50) {
    return NextResponse.json({ error: "Origin and destination must be route node IDs." }, { status: 400 });
  }
  if (input.closures !== undefined && (!Array.isArray(input.closures) || input.closures.length > 10 || input.closures.some((id) => typeof id !== "string" || id.length > 100))) {
    return NextResponse.json({ error: "Closures must be a list of at most 10 road IDs." }, { status: 400 });
  }
  try {
    const routes = planRoutes(input.origin, input.destination, (input.closures as string[] | undefined) ?? []);
    return NextResponse.json({ routes, source: "SIMULATED", notice: "Illustrative graph routing only; routes are not verified safe or based on live road data." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The route request could not be calculated.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
