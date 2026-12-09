"use client";

import * as L from "leaflet";
import { useEffect, useRef } from "react";
import { demoVehicles } from "@/lib/demo-data";

interface LeafletCanvasProps {
  onTileLoad: () => void;
  onTileError: () => void;
}

const places: Record<string, L.LatLngTuple> = {
  begumpet: [17.444, 78.466],
  malkajgiri: [17.447, 78.536],
  secunderabad: [17.4399, 78.4983],
  charminar: [17.3616, 78.4747],
  gachibowli: [17.4401, 78.3489],
  uppal: [17.401, 78.56],
};

const incidents = [
  { name: "Secunderabad Flash Flood", center: [17.4399, 78.4983] as L.LatLngTuple, color: "#ef4444" },
  { name: "Old City Heavy Rainfall", center: [17.3616, 78.4747] as L.LatLngTuple, color: "#f59e0b" },
  { name: "Gachibowli Supply Disruption", center: [17.4401, 78.3489] as L.LatLngTuple, color: "#60a5fa" },
];

const facilities: Array<{ name: string; point: L.LatLngTuple }> = [
  { name: "Begumpet Relief Hub", point: places.begumpet },
  { name: "Malkajgiri Depot", point: places.malkajgiri },
  { name: "Charminar Distribution Centre", point: places.charminar },
];

export default function LeafletCanvas({ onTileLoad, onTileError }: LeafletCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, { scrollWheelZoom: false }).setView([17.405, 78.47], 11);
    const tiles = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxZoom: 19,
    });
    const handleTileLoad = () => onTileLoad();
    const handleTileError = () => onTileError();

    tiles.on("tileload", handleTileLoad);
    tiles.on("tileerror", handleTileError);
    tiles.addTo(map);

    for (const incident of incidents) {
      L.circleMarker(incident.center, {
        color: incident.color,
        fillColor: incident.color,
        fillOpacity: 0.7,
        radius: 8,
      }).bindPopup(`${incident.name} · SIMULATED location`).addTo(map);
    }

    for (const facility of facilities) {
      L.circleMarker(facility.point, {
        color: "#60a5fa",
        fillColor: "#60a5fa",
        fillOpacity: 0.9,
        radius: 5,
      }).bindPopup(`${facility.name} · SIMULATED location`).addTo(map);
    }

    for (const vehicle of demoVehicles) {
      const point = places[vehicle.locationNode];
      if (point) {
        L.circleMarker(point, {
          color: "#34d399",
          fillColor: "#34d399",
          fillOpacity: 0.85,
          radius: 4,
        }).bindPopup(`${vehicle.id} · ${vehicle.status.replaceAll("_", " ")} · SIMULATED location`).addTo(map);
      }
    }

    L.polyline([places.malkajgiri, places.secunderabad], {
      color: "#ef4444",
      dashArray: "6 8",
      weight: 4,
    }).bindPopup("Illustrative road closure · SIMULATED").addTo(map);

    return () => {
      tiles.off("tileload", handleTileLoad);
      tiles.off("tileerror", handleTileError);
      map.off();
      map.remove();
    };
  }, [onTileLoad, onTileError]);

  return <div ref={containerRef} className="h-[330px] w-full bg-[#0b1422]" role="application" aria-label="Interactive Hyderabad map with simulated incident and vehicle markers" />;
}
