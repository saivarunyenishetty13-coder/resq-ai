"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import DataSourceBadge from "@/components/DataSourceBadge";

const LeafletCanvas = dynamic(() => import("./LeafletCanvas"), {
  ssr: false,
  loading: () => <div className="grid h-[330px] place-items-center bg-[#0b1422] text-[11px] text-[#91a0b6]" role="status">Loading interactive map…</div>,
});

export default function OperationalMap() {
  const [tileStatus, setTileStatus] = useState<"LOADING" | "LIVE" | "FALLBACK">("LOADING");
  const handleTileLoad = useCallback(() => setTileStatus((current) => current === "FALLBACK" ? current : "LIVE"), []);
  const handleTileError = useCallback(() => setTileStatus("FALLBACK"), []);

  return (
    <section className="overflow-hidden rounded-lg border border-white/[0.07] bg-[#0d1626]" aria-labelledby="map-title">
      <div className="flex min-h-12 flex-wrap items-center gap-2 border-b border-white/[0.07] px-4">
        <h2 id="map-title" className="text-[13px] font-semibold">Hyderabad Operations Map</h2>
        <span className="ml-auto text-[9px] text-[#718099]">Tiles</span>{tileStatus === "LOADING" ? <span role="status" className="text-[9px] text-[#91a0b6]">Loading</span> : <DataSourceBadge source={tileStatus} />}
        <span className="text-[9px] text-[#718099]">Markers</span><DataSourceBadge source="SIMULATED" />
      </div>
      <LeafletCanvas onTileLoad={handleTileLoad} onTileError={handleTileError} />
      <p className="border-t border-white/[0.05] px-3 py-2 text-[9px] text-[#8290a6]">OpenStreetMap © contributors. Tile status reflects tile load events; incident, facility, vehicle, and hazard overlays use illustrative coordinates and are simulated. Tiles may be unavailable or rate-limited.</p>
    </section>
  );
}
