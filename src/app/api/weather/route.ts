import { NextRequest, NextResponse } from "next/server";
import { getWeatherSnapshot, weatherLocations, type WeatherLocationId } from "@/lib/operations/weather";

export async function GET(request: NextRequest) {
  const requestedLocation = request.nextUrl.searchParams.get("location") ?? "hyderabad";
  if (!Object.hasOwn(weatherLocations, requestedLocation)) {
    return NextResponse.json({ error: "Unsupported location. Choose Hyderabad, Vijayawada, Mumbai, or Delhi." }, { status: 400 });
  }
  const result = await getWeatherSnapshot(requestedLocation as WeatherLocationId, fetch, request.signal);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
  });
}
