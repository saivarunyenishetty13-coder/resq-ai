"use client";

import Link from "next/link";
import AppShell from "@/components/AppShell";
import DataSourceBadge from "@/components/DataSourceBadge";
import { useDemoOperations } from "@/components/DemoOperationsProvider";
import OperationalMap from "@/components/OperationalMap";
import WeatherPanel from "@/components/WeatherPanel";
import { demoIncidents } from "@/lib/demo-data";
import { Activity, ArrowUpRight, Package } from "lucide-react";

export default function DashboardPage() {
  const { metrics, state } = useDemoOperations();
  const criticalIncidents = demoIncidents.filter((incident) => incident.status !== "CLOSED" && incident.severity === "CRITICAL").length;
  const zones = new Set(demoIncidents.filter((incident) => incident.status !== "CLOSED").flatMap((incident) => incident.affectedZones)).size;
  const cards = [
    { label: "Active Incidents", value: String(metrics.activeIncidents), detail: `${criticalIncidents} Critical`, tone: "red" },
    { label: "Affected Population", value: metrics.affectedPopulation.toLocaleString(), detail: `${zones} affected zones`, tone: "blue" },
    { label: "Open Requests", value: String(metrics.openRequests), detail: `${metrics.pendingApprovals} pending approval`, tone: "amber" },
    { label: "Vehicles Available", value: String(metrics.availableVehicles), detail: `of ${metrics.totalVehicles} total`, tone: "green" },
  ];

  return (
    <AppShell>
      <div className="p-7 max-sm:p-4">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><div className="mb-1 text-[11px] uppercase tracking-[0.18em] text-[#718099]">Fictional Hyderabad flood scenario</div><h1 className="text-[22px] font-semibold">Emergency Command Dashboard</h1></div>
          <DataSourceBadge source="SIMULATED" />
        </div>

        <div className="grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {cards.map((metric) => (
            <div key={metric.label} className="rounded-lg border border-white/[0.07] bg-[#0d1626] p-4">
              <div className="flex items-center justify-between text-[11px] text-[#8694aa]">{metric.label}<ArrowUpRight size={13} className="text-[#526176]" /></div>
              <div className="mt-3 flex flex-wrap items-end gap-3"><span className="text-[25px] font-semibold leading-none">{metric.value}</span><span className={`mb-0.5 text-[11px] ${metric.tone === "red" ? "text-[#ff7070]" : metric.tone === "green" ? "text-[#62d39b]" : metric.tone === "amber" ? "text-[#ffc45e]" : "text-[#78aef5]"}`}>{metric.detail}</span></div>
              <div className="mt-3"><DataSourceBadge source="SIMULATED" /></div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-[1.55fr_.75fr] gap-4 max-lg:grid-cols-1">
          <OperationalMap />
          <WeatherPanel compact />
        </div>

        <div className="mt-4 grid grid-cols-[1.55fr_.75fr] gap-4 max-lg:grid-cols-1">
          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex min-h-12 items-center gap-2 border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Incidents</h2><DataSourceBadge source="SIMULATED" /><Link href="/incidents" className="ml-auto text-[11px] text-[#78aef5]">View incidents</Link></div>
            <div className="overflow-x-auto"><table className="w-full text-left"><thead className="text-[9px] uppercase tracking-wider text-[#718099]"><tr><th className="px-4 py-3">Incident</th><th>Severity</th><th>Status</th><th>Population</th></tr></thead><tbody>{demoIncidents.map((incident) => <tr key={incident.id} className="border-t border-white/[0.05] text-[11px]"><td className="px-4 py-3"><div className="font-medium">{incident.name}</div><div className="mt-1 text-[9px] text-[#718099]">{incident.id} · {incident.category}</div></td><td><span className={`rounded px-2 py-1 ${incident.severity === "CRITICAL" ? "bg-[#ef4444]/10 text-[#ff7777]" : incident.severity === "HIGH" ? "bg-[#f59e0b]/10 text-[#ffc766]" : "bg-[#60a5fa]/10 text-[#78aef5]"}`}>{incident.severity}</span></td><td className="text-[#b7c2d4]">{incident.status}</td><td>{incident.populationAffected.toLocaleString()}</td></tr>)}</tbody></table></div>
          </section>
          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex min-h-12 items-center gap-2 border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Inventory Availability</h2><DataSourceBadge source="SIMULATED" /><Package size={15} className="ml-auto text-[#718099]" /></div>
            <div className="p-3">{metrics.resources.map((resource) => <div key={resource.id} className="mb-3 last:mb-0"><div className="mb-1.5 flex justify-between gap-2 text-[10px]"><span className="text-[#b7c2d4]">{resource.name}</span><span className={resource.lowStock ? "text-[#ffc766]" : "text-[#62d39b]"}>{resource.availableQuantity.toLocaleString()} {resource.unit} available</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#1a2638]"><div className={`h-full rounded-full ${resource.lowStock ? "bg-[#f59e0b]" : "bg-[#48b684]"}`} style={{ width: `${Math.min(100, resource.totalQuantity ? resource.availableQuantity / resource.totalQuantity * 100 : 0)}%` }} /></div><div className="mt-1 text-[9px] text-[#718099]">{resource.reservedQuantity.toLocaleString()} reserved · {resource.totalQuantity.toLocaleString()} total · threshold {resource.minimumStock.toLocaleString()}</div></div>)}</div>
          </section>
        </div>

        <div className="mt-4 grid grid-cols-[1.55fr_.75fr] gap-4 max-lg:grid-cols-1">
          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex min-h-12 items-center gap-2 border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Fleet Status</h2><DataSourceBadge source="SIMULATED" /><Link href="/fleet" className="ml-auto text-[11px] text-[#78aef5]">View fleet</Link></div>
            <div className="grid grid-cols-4 divide-x divide-white/[0.05] max-sm:grid-cols-2">{state.vehicles.map((vehicle) => <div key={vehicle.id} className="p-3"><div className="flex items-center justify-between"><span className="text-[11px] font-medium">{vehicle.id}</span><span className={`h-1.5 w-1.5 rounded-full ${vehicle.status === "AVAILABLE" ? "bg-[#62d39b]" : "bg-[#60a5fa]"}`} /></div><div className="mt-2 text-[9px] text-[#718099]">{vehicle.type} · {vehicle.capacityKg.toLocaleString()} kg</div><div className="mt-2 text-[10px] text-[#b7c2d4]">{vehicle.status.replaceAll("_", " ")}</div></div>)}</div>
            <div className="border-t border-white/[0.05] px-3 py-2 text-[9px] text-[#718099]">{metrics.availableVehicles} available · {metrics.assignedVehicles} assigned · {metrics.inTransitVehicles} in transit · {metrics.totalVehicles} total</div>
          </section>
          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex min-h-12 items-center gap-2 border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Agent Activity</h2><Activity size={15} className="ml-auto text-[#718099]" /></div>
            <div className="p-4"><p className="text-[11px] text-[#9ba9bd]">No agent has run in this browser session yet. Agent results are not prefilled.</p><Link href="/agents" className="mt-3 inline-block text-[11px] text-[#78aef5]">Open agent coordination →</Link></div>
          </section>
        </div>
        <p className="mt-4 text-[9px] text-[#718099]">Dashboard values are calculated from fictional in-code seed records. They are not database-backed and are not operational emergency information.</p>
      </div>
    </AppShell>
  );
}
