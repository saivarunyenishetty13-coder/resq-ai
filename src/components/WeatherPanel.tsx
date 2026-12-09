"use client";

import { useEffect, useState } from "react";
import { CloudRain, RefreshCw } from "lucide-react";
import DataSourceBadge from "@/components/DataSourceBadge";
import type { WeatherLocationId } from "@/lib/operations/weather";
import type { WeatherSnapshot } from "@/lib/operations/types";

const locationOptions: Array<{ id: WeatherLocationId; name: string }> = [
  { id: "hyderabad", name: "Hyderabad" },
  { id: "vijayawada", name: "Vijayawada" },
  { id: "mumbai", name: "Mumbai" },
  { id: "delhi", name: "Delhi" },
];

const riskTone: Record<WeatherSnapshot["risk"]["level"], string> = {
  LOW: "text-emerald-300 bg-emerald-400/10",
  MODERATE: "text-amber-300 bg-amber-400/10",
  HIGH: "text-red-300 bg-red-400/10",
  UNKNOWN: "text-slate-300 bg-slate-400/10",
};

export default function WeatherPanel({ compact = false }: { compact?: boolean }) {
  const [location, setLocation] = useState<WeatherLocationId>("hyderabad");
  const [snapshot, setSnapshot] = useState<WeatherSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let requestIsCurrent = true;
    async function load() {
      try {
        const response = await fetch(`/api/weather?location=${encodeURIComponent(location)}`, { cache: "no-store", signal: controller.signal });
        const result = await response.json();
        if (!requestIsCurrent || controller.signal.aborted) return;
        if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Weather request failed.");
        setSnapshot(result as WeatherSnapshot);
        setError("");
      } catch (requestError) {
        if (!requestIsCurrent || controller.signal.aborted) return;
        setError(requestError instanceof Error ? requestError.message : "Weather request failed.");
        setSnapshot(null);
      } finally {
        if (requestIsCurrent && !controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => {
      requestIsCurrent = false;
      controller.abort();
    };
  }, [location, refreshKey]);

  return (
    <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]" aria-labelledby={compact ? "weather-title-compact" : "weather-title"}>
      <div className="flex min-h-12 items-center gap-2 border-b border-white/[0.07] px-4">
        <h2 id={compact ? "weather-title-compact" : "weather-title"} className="text-[13px] font-semibold">Weather Intelligence</h2>
        <CloudRain size={15} className="ml-auto text-[#67a8eb]" />
        <button type="button" onClick={() => { setLoading(true); setRefreshKey((key) => key + 1); }} disabled={loading} aria-label="Refresh weather" className="rounded p-1 text-[#93a1b7] hover:bg-white/5 disabled:opacity-50"><RefreshCw size={13} className={loading ? "animate-spin" : ""} /></button>
      </div>
      <div className="p-4">
        <label className="mb-3 block text-[10px] text-[#91a0b6]" htmlFor={compact ? "weather-location-compact" : "weather-location"}>Location</label>
        <select id={compact ? "weather-location-compact" : "weather-location"} value={location} onChange={(event) => { setLoading(true); setLocation(event.target.value as WeatherLocationId); }} className="mb-4 w-full rounded border border-white/10 bg-[#101b2c] px-2 py-2 text-[11px] text-[#e8edf7] focus:outline-none focus:ring-2 focus:ring-sky-400">
          {locationOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
        </select>

        {loading && <p className="py-5 text-center text-[11px] text-[#91a0b6]" role="status">Loading weather observations…</p>}
        {!loading && error && <p className="rounded border border-red-400/20 bg-red-400/5 p-3 text-[11px] text-red-200" role="alert">{error}</p>}
        {!loading && !error && !snapshot && <p className="py-5 text-center text-[11px] text-[#91a0b6]">No weather information is available.</p>}

        {!loading && snapshot && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div><div className="text-[25px] font-semibold">{snapshot.current.temperatureC === null ? "—" : `${snapshot.current.temperatureC}°C`}</div><div className="mt-1 text-[10px] text-[#91a0b6]">{snapshot.location.name}</div></div>
              <div className="flex flex-col items-end gap-2"><DataSourceBadge source={snapshot.source} /><span className={`rounded px-2 py-1 text-[9px] font-semibold ${riskTone[snapshot.risk.level]}`}>{snapshot.risk.level} ADVISORY</span></div>
            </div>
            <p className="mt-3 text-[11px] text-[#b8c3d6]">{snapshot.current.conditions}</p>
            <div className={`mt-4 grid ${compact ? "grid-cols-2" : "grid-cols-4"} gap-2`}>
              {[
                ["Precipitation", snapshot.current.precipitationMm === null ? "—" : `${snapshot.current.precipitationMm} mm/h`],
                ["Wind", snapshot.current.windSpeedKmh === null ? "—" : `${snapshot.current.windSpeedKmh} km/h`],
                ["Humidity", snapshot.current.humidityPercent === null ? "—" : `${snapshot.current.humidityPercent}%`],
                ["Weather code", snapshot.current.weatherCode === null ? "—" : String(snapshot.current.weatherCode)],
              ].map(([label, value]) => <div key={label} className="rounded border border-white/[0.05] bg-white/[0.02] p-2"><div className="text-[9px] text-[#718099]">{label}</div><div className="mt-1 text-[11px] font-medium">{value}</div></div>)}
            </div>
            {snapshot.notice && <p className="mt-3 rounded border border-orange-400/15 bg-orange-400/[0.04] p-2 text-[10px] leading-4 text-orange-200" role="status">{snapshot.notice}</p>}
            <p className="mt-3 text-[10px] leading-4 text-[#8998af]">{snapshot.risk.explanation}</p>
            {!compact && snapshot.forecast.length > 0 && <div className="mt-4 border-t border-white/[0.06] pt-3"><h3 className="mb-2 text-[10px] font-semibold">Next forecast intervals</h3><div className="grid grid-cols-3 gap-2">{snapshot.forecast.slice(0, 3).map((item) => <div key={item.time} className="rounded bg-white/[0.02] p-2 text-[9px] text-[#9ba9bd]"><div>{item.time.replace("T", " ")}</div><div className="mt-1">{item.precipitationMm} mm · {item.windSpeedKmh} km/h</div></div>)}</div></div>}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[9px] text-[#718099]">
              <span>Source: Open-Meteo · observed weather, not disaster confirmation</span>
              <span>{snapshot.observedAt ? `Observed ${snapshot.observedAt.replace("T", " ")}` : "Observation unavailable"} · refreshed {new Date(snapshot.refreshedAt).toLocaleTimeString()}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
