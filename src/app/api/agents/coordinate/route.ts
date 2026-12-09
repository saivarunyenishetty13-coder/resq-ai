import { NextRequest, NextResponse } from "next/server";
import { ApiInputError, parseCoordinationRequest, readJsonBody } from "@/lib/operations/api-input";
import { executeCoordination } from "@/lib/operations/agents";
import { getWeatherSnapshot, weatherLocations, type WeatherLocationId } from "@/lib/operations/weather";

export async function POST(request: NextRequest) {
  let input;
  try {
    input = parseCoordinationRequest(await readJsonBody(request));
  } catch (error) {
    if (error instanceof ApiInputError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[api/agents/coordinate] Request parsing failed.", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "The coordination request could not be read." }, { status: 500 });
  }

  try {
    const result = await executeCoordination(
      input.requestId,
      (location) => {
        if (!Object.hasOwn(weatherLocations, location)) throw new Error("Unsupported coordination weather location.");
        return getWeatherSnapshot(location as WeatherLocationId, fetch, request.signal);
      },
      input.closures,
      input.scenario,
    );
    return NextResponse.json(result);
  } catch (error) {
    console.error("[api/agents/coordinate] Coordination failed.", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Coordination could not be completed." }, { status: 500 });
  }
}
