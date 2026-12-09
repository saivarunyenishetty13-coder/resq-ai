"use client";

import { useState } from "react";
import { AlertTriangle, Route as RouteIcon } from "lucide-react";
import DataSourceBadge from "@/components/DataSourceBadge";
import type { PlannedRoute } from "@/lib/operations/route-planner";

const nodes = [
  ["begumpet", "Begumpet"],
  ["malkajgiri", "Malkajgiri"],
  ["secunderabad", "Secunderabad"],
  ["charminar", "Charminar"],
  ["gachibowli", "Gachibowli"],
  ["uppal", "Uppal"],
] as const;

export default function RoutePlanner() {
  const [origin, setOrigin] = useState("malkajgiri");
  const [destination, setDestination] = useState("secunderabad");
  const [closureEnabled, setClosureEnabled] = useState(true);
  const [routes, setRoutes] = useState<PlannedRoute[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasCalculated, setHasCalculated] = useState(false);
  const closures = closureEnabled ? ["malkajgiri-secunderabad"] : [];

  async function calculate(event?: React.FormEvent) {
    event?.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin, destination, closures }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Route calculation failed.");
      setRoutes(result.routes as PlannedRoute[]);
      setHasCalculated(true);
    } catch (requestError) {
      setRoutes([]);
      setHasCalculated(true);
      setError(requestError instanceof Error ? requestError.message : "Route calculation failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-[1.4fr_.8fr] gap-4 max-lg:grid-cols-1">
      <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
        <div className="flex h-12 items-center gap-2 border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Graph-based route candidates</h2><DataSourceBadge source="SIMULATED" /></div>
        <div className="space-y-3 p-4">
          <form onSubmit={calculate} className="grid gap-3 sm:grid-cols-2">
            <label className="text-[10px] text-[#91a0b6]">Origin
              <select value={origin} onChange={(event) => setOrigin(event.target.value)} className="mt-1 block w-full rounded border border-white/10 bg-[#101b2c] px-2 py-2 text-[11px] text-[#e8edf7]">
                {nodes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label className="text-[10px] text-[#91a0b6]">Destination
              <select value={destination} onChange={(event) => setDestination(event.target.value)} className="mt-1 block w-full rounded border border-white/10 bg-[#101b2c] px-2 py-2 text-[11px] text-[#e8edf7]">
                {nodes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-[10px] text-[#d0d8e6] sm:col-span-2">
              <input type="checkbox" checked={closureEnabled} onChange={(event) => setClosureEnabled(event.target.checked)} />
              Simulate closure of the Malkajgiri–Secunderabad road
            </label>
            <button disabled={loading} className="rounded-md bg-[#24436b] px-3 py-2 text-[11px] font-semibold text-sky-100 disabled:opacity-50 sm:col-span-2">{loading ? "Calculating…" : "Calculate routes"}</button>
          </form>
          {error && <p role="alert" className="text-[11px] text-red-300">{error}</p>}
          {!loading && !error && routes.length === 0 && <p className="py-3 text-[11px] text-[#91a0b6]" role="status">{hasCalculated ? "No route found for these constraints." : "Choose the route options and calculate candidate routes."}</p>}
          {routes.map((route, index) => <article key={route.edges.join("|")} aria-live={index === 0 ? "polite" : undefined} className={`rounded-md border p-3 ${index === 0 ? "border-emerald-400/20 bg-emerald-400/[0.04]" : "border-white/[0.06] bg-white/[0.02]"}`}>
            <div className="flex items-center gap-2"><RouteIcon size={14} className="text-sky-300" /><h3 className="text-[11px] font-semibold">{index === 0 ? "Fastest candidate" : `Alternative ${index}`}</h3>{index === 0 && <span className="text-[9px] text-emerald-300">Recommended by travel time</span>}</div>
            <div className="mt-2 flex gap-4 text-[11px]"><span>{route.distanceKm} km</span><span>{route.minutes} min (estimate)</span></div>
            <div className="mt-1 text-[9px] text-[#8d9bb1]">{route.nodes.map((node) => nodes.find(([id]) => id === node)?.[1] ?? node).join(" → ")}</div>
            <p className="mt-2 text-[9px] leading-4 text-[#91a0b6]">{route.explanation}</p>
          </article>)}
          <p className="flex gap-2 rounded border border-amber-400/15 bg-amber-400/[0.04] p-2 text-[9px] leading-4 text-amber-100"><AlertTriangle size={13} className="mt-0.5 shrink-0" />Illustrative graph only. Road closure is simulated; no live road feed or safety verification is used.</p>
        </div>
      </section>
      <section className="rounded-lg border border-white/[0.07] bg-[#0d1626] p-4">
        <h2 className="mb-3 text-[13px] font-semibold">Road graph</h2>
        <div className="relative min-h-[330px] overflow-hidden rounded-md border border-white/[0.05] bg-[#0a1321] p-4">
          <div className="absolute left-[12%] top-[25%] rounded bg-[#17243a] px-2 py-1 text-[9px]">Begumpet</div>
          <div className="absolute left-[38%] top-[13%] rounded bg-[#17243a] px-2 py-1 text-[9px]">Malkajgiri</div>
          <div className="absolute left-[62%] top-[32%] rounded bg-[#17243a] px-2 py-1 text-[9px]">Secunderabad</div>
          <div className="absolute left-[59%] top-[72%] rounded bg-[#17243a] px-2 py-1 text-[9px]">Charminar</div>
          <div className="absolute left-[10%] top-[74%] rounded bg-[#17243a] px-2 py-1 text-[9px]">Gachibowli</div>
          <div className="absolute left-[30%] top-[50%] rounded bg-[#17243a] px-2 py-1 text-[9px]">Uppal</div>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 330" aria-hidden="true">
            <path d="M75 100 L250 135 M75 100 L160 48 M160 48 L250 135 M250 135 L255 240 M75 100 L255 240 M255 240 L65 250 M75 100 L65 250 M160 48 L120 170 M120 170 L255 240" fill="none" stroke="#304159" strokeWidth="2" />
            {closureEnabled && <path d="M160 48 L250 135" fill="none" stroke="#ef4444" strokeWidth="4" strokeDasharray="5 5" />}
          </svg>
          {closureEnabled && <span className="absolute bottom-3 left-3 rounded bg-red-400/10 px-2 py-1 text-[9px] text-red-200">Red dashed link: simulated closure</span>}
        </div>
      </section>
    </div>
  );
}
