import type { WeatherSnapshot } from "./types.ts";

export const weatherLocations = {
  hyderabad: { id: "hyderabad", name: "Hyderabad, Telangana", latitude: 17.385, longitude: 78.4867 },
  vijayawada: { id: "vijayawada", name: "Vijayawada, Andhra Pradesh", latitude: 16.5062, longitude: 80.648 },
  mumbai: { id: "mumbai", name: "Mumbai, Maharashtra", latitude: 19.076, longitude: 72.8777 },
  delhi: { id: "delhi", name: "Delhi, India", latitude: 28.6139, longitude: 77.209 },
} as const;

export type WeatherLocationId = keyof typeof weatherLocations;

function threshold(name: string, defaultValue: number): number {
  const configured = Number(process.env[name]);
  return Number.isFinite(configured) && configured > 0 ? configured : defaultValue;
}

export function scoreWeatherRisk(
  precipitationMm: number | null,
  windSpeedKmh: number | null,
): WeatherSnapshot["risk"] {
  if (precipitationMm === null || windSpeedKmh === null) {
    return { level: "UNKNOWN", explanation: "Weather observations are incomplete; no risk level was assigned." };
  }
  const highRain = threshold("RESQ_HIGH_RAIN_MM", 20);
  const moderateRain = threshold("RESQ_MODERATE_RAIN_MM", 5);
  const highWind = threshold("RESQ_HIGH_WIND_KMH", 60);
  const moderateWind = threshold("RESQ_MODERATE_WIND_KMH", 40);
  if (precipitationMm >= highRain || windSpeedKmh >= highWind) {
    return { level: "HIGH", explanation: `Advisory threshold met: precipitation ${precipitationMm} mm/h (high at ${highRain}) or wind ${windSpeedKmh} km/h (high at ${highWind}). This is not a flood or disaster observation.` };
  }
  if (precipitationMm >= moderateRain || windSpeedKmh >= moderateWind) {
    return { level: "MODERATE", explanation: `Advisory threshold met: precipitation ${precipitationMm} mm/h (moderate at ${moderateRain}) or wind ${windSpeedKmh} km/h (moderate at ${moderateWind}). This is not a flood or disaster observation.` };
  }
  return { level: "LOW", explanation: "Current precipitation and wind are below the configured advisory thresholds. This does not guarantee route safety." };
}

function describeWeatherCode(code: number): string {
  if (code === 0) return "Clear sky";
  if (code <= 2) return "Mainly clear or partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 85 && code <= 86) return "Snow showers";
  if (code >= 95) return "Thunderstorm";
  return "Unknown weather conditions";
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function fallbackWeather(locationId: WeatherLocationId, now = new Date()): WeatherSnapshot {
  return {
    location: weatherLocations[locationId],
    source: "FALLBACK",
    observedAt: null,
    refreshedAt: now.toISOString(),
    available: false,
    current: {
      temperatureC: null,
      precipitationMm: null,
      windSpeedKmh: null,
      humidityPercent: null,
      weatherCode: null,
      conditions: "Observation unavailable; no sample values are substituted.",
    },
    forecast: [],
    risk: { level: "UNKNOWN", explanation: "No weather-derived risk was calculated because observations are unavailable." },
    notice: "Open-Meteo is unavailable or returned invalid data. Retry later; no live weather values are shown.",
  };
}

export async function getWeatherSnapshot(
  locationId: WeatherLocationId,
  fetcher: typeof fetch = fetch,
  requestSignal?: AbortSignal,
): Promise<WeatherSnapshot> {
  const location = weatherLocations[locationId];
  if (!location) throw new Error("Unsupported weather location.");
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
    hourly: "precipitation,wind_speed_10m",
    forecast_days: "2",
    timezone: "Asia/Kolkata",
  }).toString();

  try {
    const signal = requestSignal
      ? AbortSignal.any([requestSignal, AbortSignal.timeout(8000)])
      : AbortSignal.timeout(8000);
    const response = await fetcher(url, {
      signal,
      next: { revalidate: 600 },
    });
    if (!response.ok) return fallbackWeather(locationId);
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("current" in data)) return fallbackWeather(locationId);
    const current = (data as { current?: Record<string, unknown> }).current;
    if (!current) return fallbackWeather(locationId);
    const precipitationMm = asNumber(current.precipitation);
    const windSpeedKmh = asNumber(current.wind_speed_10m);
    const weatherCode = asNumber(current.weather_code);
    if (asNumber(current.temperature_2m) === null || precipitationMm === null || windSpeedKmh === null || weatherCode === null) {
      return fallbackWeather(locationId);
    }

    const hourly = (data as { hourly?: Record<string, unknown> }).hourly;
    const times = Array.isArray(hourly?.time) ? hourly.time : [];
    const precipitations = Array.isArray(hourly?.precipitation) ? hourly.precipitation : [];
    const winds = Array.isArray(hourly?.wind_speed_10m) ? hourly.wind_speed_10m : [];
    const currentTime = typeof current.time === "string" ? current.time : "";
    const startIndex = Math.max(0, times.findIndex((time) => typeof time === "string" && time >= currentTime));
    const forecast = times.slice(startIndex, startIndex + 6).flatMap((time, index) => {
      const actualIndex = startIndex + index;
      const rain = asNumber(precipitations[actualIndex]);
      const wind = asNumber(winds[actualIndex]);
      return typeof time === "string" && rain !== null && wind !== null ? [{ time, precipitationMm: rain, windSpeedKmh: wind }] : [];
    });

    return {
      location,
      source: "LIVE",
      observedAt: currentTime || null,
      refreshedAt: new Date().toISOString(),
      available: true,
      current: {
        temperatureC: asNumber(current.temperature_2m),
        precipitationMm,
        windSpeedKmh,
        humidityPercent: asNumber(current.relative_humidity_2m),
        weatherCode,
        conditions: describeWeatherCode(weatherCode),
      },
      forecast,
      risk: scoreWeatherRisk(precipitationMm, windSpeedKmh),
    };
  } catch {
    return fallbackWeather(locationId);
  }
}
