import { NextRequest, NextResponse } from "next/server";
import { executeCoordination } from "@/lib/operations/agents";
import { getWeatherSnapshot, weatherLocations, type WeatherLocationId } from "@/lib/operations/weather";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || typeof (body as { requestId?: unknown }).requestId !== "string" || (body as { requestId: string }).requestId.length > 40) {
    return NextResponse.json({ error: "A demo order requestId is required." }, { status: 400 });
  }
  const input = body as { requestId: string; closures?: unknown };
  const closures = input.closures ?? ["malkajgiri-secunderabad"];
  if (!Array.isArray(closures) || closures.length > 10 || closures.some((id) => typeof id !== "string" || id.length > 100)) {
    return NextResponse.json({ error: "Road closures must be a list of at most 10 road IDs." }, { status: 400 });
  }
  try {
    const result = await executeCoordination(
      input.requestId,
      (location) => {
        if (!Object.hasOwn(weatherLocations, location)) throw new Error("Unsupported coordination weather location.");
        return getWeatherSnapshot(location as WeatherLocationId, fetch, request.signal);
      },
      closures as string[],
    );
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Coordination could not be completed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
