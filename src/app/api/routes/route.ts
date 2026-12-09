import { NextRequest, NextResponse } from "next/server";
import { ApiInputError, parseRouteRequest, readJsonBody } from "@/lib/operations/api-input";
import { planRoutes } from "@/lib/operations/route-planner";

export async function POST(request: NextRequest) {
  let input;
  try {
    input = parseRouteRequest(await readJsonBody(request));
  } catch (error) {
    if (error instanceof ApiInputError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/routes] Request parsing failed.", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "The route request could not be read." }, { status: 500 });
  }

  try {
    const routes = planRoutes(input.origin, input.destination, input.closures);
    return NextResponse.json({ routes, source: "SIMULATED", notice: "Illustrative graph routing only; routes are not verified safe or based on live road data." });
  } catch (error) {
    console.error("[api/routes] Route calculation failed.", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "The route calculation could not be completed." }, { status: 500 });
  }
}
