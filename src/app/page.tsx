"use client";

import AppShell from "@/components/AppShell";
import { activities, incidents, inventory, metrics, vehicles } from "@/lib/demo-data";
import { Activity, AlertTriangle, ArrowUpRight, CloudRain, Package, RefreshCw, Truck } from "lucide-react";

export default function DashboardPage() {
  return (
    <AppShell>
      <div className="p-7">
        <div className="mb-6 flex items-end justify-between">
          <div><div className="mb-1 text-[11px] uppercase tracking-[0.18em] text-[#718099]">Live Operations Overview</div><h1 className="text-[22px] font-semibold">Emergency Command Dashboard</h1></div>
          <div className="flex items-center gap-2">
            <button className="rounded-md border border-white/[0.08] bg-[#111a2a] px-3 py-2 text-[12px] text-[#b8c3d6]">Hyderabad <span className="ml-2 text-[#718099]">⌄</span></button>
            <button className="rounded-md bg-[#e84b4b] px-3 py-2 text-[12px] font-semibold shadow-[0_8px_20px_rgba(232,75,75,.16)]">+ Create Incident</button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-lg border border-white/[0.07] bg-[#0d1626] p-4">
              <div className="flex items-center justify-between text-[11px] text-[#8694aa]">{m.label}<ArrowUpRight size={13} className="text-[#526176]" /></div>
              <div className="mt-3 flex items-end gap-3"><span className="text-[27px] font-semibold leading-none">{m.value}</span><span className={`mb-0.5 text-[11px] ${m.tone === "red" ? "text-[#ff7070]" : m.tone === "green" ? "text-[#62d39b]" : m.tone === "amber" ? "text-[#ffc45e]" : "text-[#78aef5]"}`}>{m.detail}</span></div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-[1.55fr_.75fr] gap-4">
          <section className="overflow-hidden rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex h-12 items-center border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Operational Map</h2><span className="ml-2 rounded bg-[#ef4444]/10 px-2 py-1 text-[9px] text-[#ff7777]">LIVE DEMO</span><button className="ml-auto text-[#718099]"><RefreshCw size={14} /></button></div>
            <div className="relative h-[330px] overflow-hidden bg-[#0b1422]">
              <svg className="absolute inset-0 h-full w-full opacity-70" viewBox="0 0 800 330" fill="none" aria-label="Illustrative Hyderabad incident map">
                <path d="M-20 255 C90 210 130 270 225 202 S410 170 520 210 S680 170 820 130" stroke="#26394f" strokeWidth="12" />
                <path d="M-20 255 C90 210 130 270 225 202 S410 170 520 210 S680 170 820 130" stroke="#1a2d42" strokeWidth="7" />
                <path d="M120 -20 C170 70 130 130 230 180 S390 260 430 360" stroke="#26394f" strokeWidth="9" />
                <path d="M560 -20 C500 75 600 130 540 220 S520 300 590 360" stroke="#26394f" strokeWidth="9" />
                <path d="M0 95 C150 80 250 120 360 70 S610 50 820 92" stroke="#1b2b3e" strokeWidth="4" />
                <path d="M0 185 C150 150 270 210 430 145 S620 110 820 180" stroke="#1b2b3e" strokeWidth="3" />
                <circle cx="390" cy="178" r="82" fill="#ef4444" fillOpacity=".08" stroke="#ef4444" strokeOpacity=".45" strokeDasharray="5 5" />
                <circle cx="390" cy="178" r="38" fill="#ef4444" fillOpacity=".12" />
              </svg>
              <div className="absolute left-[46%] top-[49%] grid h-9 w-9 place-items-center rounded-full border-2 border-[#ff7373] bg-[#ef4444] shadow-[0_0_0_7px_rgba(239,68,68,.12)]"><AlertTriangle size={16} /></div>
              <div className="absolute left-[26%] top-[28%] h-3 w-3 rounded-full border-2 border-[#74aef5] bg-[#397cc2]" />
              <div className="absolute left-[69%] top-[61%] h-3 w-3 rounded-full border-2 border-[#74aef5] bg-[#397cc2]" />
              <div className="absolute left-[58%] top-[24%] grid h-8 w-8 place-items-center rounded-md border border-[#6cc49a]/40 bg-[#12332a] text-[#72d1a3]"><Truck size={15} /></div>
              <div className="absolute bottom-3 left-3 rounded-md border border-white/[0.07] bg-[#080e18]/90 px-3 py-2 text-[10px] text-[#98a7be]">
                <div className="mb-1 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#ef4444]" /> Critical incident zone</div>
                <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#397cc2]" /> Relief facility</div>
              </div>
              <div className="absolute right-3 top-3 rounded-md border border-white/[0.07] bg-[#080e18]/90 p-1"><button className="block h-7 w-7 text-lg">+</button><button className="block h-7 w-7 text-lg">−</button></div>
            </div>
          </section>

          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex h-12 items-center border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Weather Intelligence</h2><CloudRain size={15} className="ml-auto text-[#67a8eb]" /></div>
            <div className="p-4">
              <div className="flex items-start justify-between"><div><div className="text-[29px] font-semibold">26°</div><div className="text-[11px] text-[#91a0b6]">Hyderabad, Telangana</div></div><div className="rounded-md bg-[#ef4444]/10 px-2 py-1 text-[10px] text-[#ff7777]">HIGH RISK</div></div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {[["Rainfall","48 mm/24h"],["Wind","32 km/h"],["Humidity","91%"],["Visibility","3.2 km"]].map(([k,v]) => <div key={k} className="rounded-md border border-white/[0.05] bg-white/[0.02] p-2"><div className="text-[9px] text-[#718099]">{k}</div><div className="mt-1 text-[12px] font-medium">{v}</div></div>)}
              </div>
              <div className="mt-4 rounded-md border border-[#f59e0b]/15 bg-[#f59e0b]/[0.05] p-3 text-[11px] leading-5 text-[#d6b975]"><strong className="block text-[#ffc766]">Agent Recommendation</strong>Reassess route safety and delay dispatches through low-lying zones.</div>
              <div className="mt-3 flex items-center justify-between text-[9px] text-[#718099]"><span>Open-Meteo / Simulated fallback</span><span>Updated 4m ago</span></div>
            </div>
          </section>
        </div>

        <div className="mt-4 grid grid-cols-[1.55fr_.75fr] gap-4">
          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex h-12 items-center border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Active Incidents</h2><button className="ml-auto text-[11px] text-[#78aef5]">View all</button></div>
            <table className="w-full text-left"><thead className="text-[9px] uppercase tracking-wider text-[#718099]"><tr><th className="px-4 py-3">Incident</th><th>Severity</th><th>Status</th><th>Affected</th></tr></thead><tbody>{incidents.map(i => <tr key={i.id} className="border-t border-white/[0.05] text-[11px]"><td className="px-4 py-3"><div className="font-medium">{i.name}</div><div className="mt-1 text-[9px] text-[#718099]">{i.id} · {i.category}</div></td><td><span className={`rounded px-2 py-1 ${i.severity === "Critical" ? "bg-[#ef4444]/10 text-[#ff7777]" : i.severity === "High" ? "bg-[#f59e0b]/10 text-[#ffc766]" : "bg-[#60a5fa]/10 text-[#78aef5]"}`}>{i.severity}</span></td><td className="text-[#b7c2d4]">{i.status}</td><td>{i.population}</td></tr>)}</tbody></table>
          </section>
          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex h-12 items-center border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Supply Status</h2><Package size={15} className="ml-auto text-[#718099]" /></div>
            <div className="p-3">{inventory.map(i => <div key={i.name} className="mb-3 last:mb-0"><div className="mb-1.5 flex justify-between text-[10px]"><span className="text-[#b7c2d4]">{i.name}</span><span className={i.tone === "critical" ? "text-[#ff7777]" : i.tone === "warning" ? "text-[#ffc766]" : "text-[#62d39b]"}>{i.qty.toLocaleString()}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-[#1a2638]"><div className={`h-full rounded-full ${i.tone === "critical" ? "bg-[#ef4444]" : i.tone === "warning" ? "bg-[#f59e0b]" : "bg-[#48b684]"}`} style={{width: `${Math.min(100, i.qty / (i.threshold * 2) * 100)}%`}} /></div></div>)}</div>
          </section>
        </div>

        <div className="mt-4 grid grid-cols-[1.55fr_.75fr] gap-4">
          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex h-12 items-center border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Fleet Status</h2><button className="ml-auto text-[11px] text-[#78aef5]">Manage fleet</button></div>
            <div className="grid grid-cols-4 divide-x divide-white/[0.05]">{vehicles.map(v => <div key={v.id} className="p-3"><div className="flex items-center justify-between"><span className="text-[11px] font-medium">{v.id}</span><span className={`h-1.5 w-1.5 rounded-full ${v.status === "Available" ? "bg-[#62d39b]" : "bg-[#60a5fa]"}`} /></div><div className="mt-2 text-[9px] text-[#718099]">{v.type}</div><div className="mt-2 text-[10px] text-[#b7c2d4]">{v.status}</div></div>)}</div>
          </section>
          <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
            <div className="flex h-12 items-center border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">Agent Activity</h2><Activity size={15} className="ml-auto text-[#718099]" /></div>
            <div className="p-3">{activities.slice(0,3).map(a => <div key={a.action} className="mb-3 flex gap-2 last:mb-0"><div className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${a.tone === "red" ? "bg-[#ef4444]" : a.tone === "amber" ? "bg-[#f59e0b]" : "bg-[#60a5fa]"}`} /><div className="min-w-0"><div className="text-[10px] font-medium">{a.action}</div><div className="mt-0.5 truncate text-[9px] text-[#718099]">{a.detail}</div></div><span className="ml-auto whitespace-nowrap text-[8px] text-[#718099]">{a.time}</span></div>)}</div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
