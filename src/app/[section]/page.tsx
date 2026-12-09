import AppShell from "@/components/AppShell";
import { incidents, inventory, vehicles } from "@/lib/demo-data";
import { CheckCircle2, CloudRain, MapPin, Package, Route, Truck, Workflow } from "lucide-react";

const titles: Record<string, string> = {
 incidents: "Incident Management",
 weather: "Weather Intelligence",
 resources: "Resource & Inventory",
 fleet: "Fleet Monitoring",
 routes: "Interactive Route Planning",
 orders: "Relief Order Management",
 deliveries: "Delivery Tracking",
 agents: "AI Agent Activity",
 alerts: "Alerts & Notifications",
 reports: "Reports & Audit History",
 settings: "Settings & Data Sources",
};

export function generateStaticParams() {
  return Object.keys(titles).map(section => ({ section }));
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const title = titles[section] || "Operations";
  return (
    <AppShell>
      <div className="p-7">
        <div className="mb-6 flex items-end justify-between">
          <div><div className="mb-1 text-[11px] uppercase tracking-[0.18em] text-[#718099]">RESQ Operations</div><h1 className="text-[22px] font-semibold">{title}</h1></div>
          <button className="rounded-md bg-[#e84b4b] px-3 py-2 text-[12px] font-semibold">+ New Action</button>
        </div>

        {section === "agents" && <AgentView />}
        {section === "routes" && <RouteView />}
        {section === "resources" && <InventoryView />}
        {section === "fleet" && <FleetView />}
        {section === "incidents" && <IncidentView />}
        {section === "weather" && <WeatherView />}
        {["orders","deliveries","alerts","reports","settings"].includes(section) && <GenericView section={section} />}
      </div>
    </AppShell>
  );
}

function Panel({ title, children, action }: { title: string; children: React.ReactNode; action?: string }) {
  return <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]"><div className="flex h-12 items-center border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">{title}</h2>{action && <button className="ml-auto text-[11px] text-[#78aef5]">{action}</button>}</div>{children}</section>;
}

function AgentView() {
  const agents = [
    ["Weather Intelligence","Monitoring rainfall and flood risk","Critical risk detected","High",CloudRain],
    ["Resource Intelligence","Checking inventory thresholds","Medicines shortage: 130 units","Critical",Package],
    ["Fleet Monitoring","Validating vehicle availability","8 vehicles available","Healthy",Truck],
    ["Route Optimizer","Calculating safe candidate routes","NH-44 closure avoided","Active",Route],
    ["Delivery & Order","Tracking relief dispatch workflow","VH-014 in transit","Active",MapPin],
    ["Central Coordinator","Consolidating agent recommendations","Plan awaiting approval","Review",Workflow],
  ] as const;
  return <div className="grid grid-cols-3 gap-4">{agents.map(([name,task,result,status,Icon]) => <Panel key={name} title={name}><div className="p-4"><div className="mb-4 flex items-start gap-3"><div className="grid h-9 w-9 place-items-center rounded-md bg-[#17243a] text-[#78aef5]"><Icon size={17}/></div><div className="flex-1"><div className="text-[10px] text-[#718099]">CURRENT TASK</div><div className="mt-1 text-[12px]">{task}</div></div></div><div className="rounded-md border border-white/[0.05] bg-white/[0.02] p-3"><div className="text-[9px] text-[#718099]">STRUCTURED RESULT</div><div className="mt-1 text-[11px]">{result}</div></div><div className="mt-3 flex justify-between text-[9px] text-[#718099]"><span>Data: {status === "Critical" ? "Live + simulated" : "Simulated"}</span><span className="text-[#62d39b]">Completed</span></div></div></Panel>)}</div>;
}

function RouteView() {
  return <div className="grid grid-cols-[1.6fr_.65fr] gap-4"><Panel title="Candidate Routes" action="Recalculate"><div className="relative h-[520px] overflow-hidden bg-[#0a1321]">
    <svg viewBox="0 0 800 520" className="absolute inset-0 h-full w-full" fill="none"><path d="M-20 420 C120 350 180 430 290 330 S470 260 610 300 S730 250 830 180" stroke="#26394f" strokeWidth="16"/><path d="M100 -20 C150 100 120 180 260 250 S390 380 430 540" stroke="#26394f" strokeWidth="14"/><path d="M610 -20 C550 100 650 170 590 280 S570 390 650 540" stroke="#26394f" strokeWidth="14"/><path d="M80 420 C220 340 350 350 500 260 S650 220 820 130" stroke="#62d39b" strokeWidth="5"/><path d="M80 420 C180 300 250 270 390 250 S500 180 650 150" stroke="#3b82f6" strokeWidth="4" strokeDasharray="8 8"/><circle cx="80" cy="420" r="12" fill="#397cc2"/><circle cx="650" cy="150" r="14" fill="#ef4444"/></svg>
    <div className="absolute bottom-4 left-4 rounded-md bg-[#080e18]/90 p-3 text-[10px] text-[#98a7be]"><b className="text-white">Road Closure</b><div>NH-44 · illustrative</div></div>
  </div></Panel><div className="space-y-4"><Panel title="Recommended Route"><div className="p-4"><div className="text-[24px] font-semibold">18.6 km</div><div className="mt-1 text-[11px] text-[#718099]">Est. travel 42 min</div><div className="mt-4 space-y-2 text-[10px]"><div className="flex justify-between"><span>Avoids 2 flooded roads</span><CheckCircle2 size={13} className="text-[#62d39b]"/></div><div className="flex justify-between"><span>Warehouse to Charminar</span><span>Confirmed</span></div></div><button className="mt-5 w-full rounded-md border border-[#60a5fa]/30 bg-[#60a5fa]/10 py-2 text-[11px] text-[#78aef5]">Select Route</button></div></Panel><Panel title="Alternatives"><div className="divide-y divide-white/[0.05]">{[["21.2 km","48 min"],["24.7 km","55 min"]].map((r,i)=><div key={i} className="flex justify-between p-3 text-[11px]"><span>{r[0]}</span><span className="text-[#718099]">{r[1]}</span></div>)}</div></Panel></div></div>;
}

function InventoryView() {
  return <div className="grid grid-cols-[1.4fr_.7fr] gap-4"><Panel title="Inventory Items" action="Add Stock"><table className="w-full text-left text-[11px]"><thead className="text-[9px] uppercase text-[#718099]"><tr><th className="px-4 py-3">Item</th><th>Available</th><th>Reserved</th><th>Threshold</th><th>Status</th></tr></thead><tbody>{inventory.map(i=><tr key={i.name} className="border-t border-white/[0.05]"><td className="px-4 py-4 font-medium">{i.name}</td><td>{i.qty.toLocaleString()} {i.unit}</td><td>{i.reserved.toLocaleString()}</td><td>{i.threshold.toLocaleString()}</td><td><span className={i.tone==="critical"?"text-[#ff7777]":i.tone==="warning"?"text-[#ffc766]":"text-[#62d39b]"}>{i.tone==="critical"?"Shortage":i.tone==="warning"?"Low":"Healthy"}</span></td></tr>)}</tbody></table></Panel><div className="space-y-4"><Panel title="Stock Movements"><div className="p-4 space-y-3 text-[10px]">{["+2,400 water delivered","−480 medicine allocated","+900 blankets received"].map((v,i)=><div key={v} className="flex gap-2"><span className={i===1?"text-[#ffc766]":"text-[#62d39b]"}>{i===1?"−":"+ "}</span><span>{v.replace(/^[+−]\\s*/, "")}</span></div>)}</div></Panel></div></div>;
}

function FleetView() {
  return <Panel title="Vehicle Fleet" action="Add Vehicle"><table className="w-full text-left text-[11px]"><thead className="text-[9px] uppercase text-[#718099]"><tr><th className="px-4 py-3">Vehicle</th><th>Type</th><th>Status</th><th>Capacity</th><th>Location</th><th>Progress</th></tr></thead><tbody>{vehicles.map(v=><tr key={v.id} className="border-t border-white/[0.05]"><td className="px-4 py-4 font-medium">{v.id}</td><td>{v.type}</td><td><span className={v.status==="Available"?"text-[#62d39b]":"text-[#78aef5]"}>{v.status}</span></td><td>{v.capacity}</td><td>{v.location}</td><td><div className="h-1.5 w-28 rounded-full bg-[#1a2638]"><div className="h-full rounded-full bg-[#60a5fa]" style={{width:`${v.progress}%`}}/></div></td></tr>)}</tbody></table></Panel>;
}

function IncidentView() {
  return <Panel title="Active Incidents" action="Create Incident"><table className="w-full text-left text-[11px]"><thead className="text-[9px] uppercase text-[#718099]"><tr><th className="px-4 py-3">Incident</th><th>Category</th><th>Severity</th><th>Population</th><th>Status</th></tr></thead><tbody>{incidents.map(i=><tr key={i.id} className="border-t border-white/[0.05]"><td className="px-4 py-4"><b>{i.name}</b><div className="mt-1 text-[9px] text-[#718099]">{i.id}</div></td><td>{i.category}</td><td className={i.severity==="Critical"?"text-[#ff7777]":i.severity==="High"?"text-[#ffc766]":"text-[#78aef5]"}>{i.severity}</td><td>{i.population}</td><td>{i.status}</td></tr>)}</tbody></table></Panel>;
}

function WeatherView() {
  return <div className="grid grid-cols-3 gap-4"><Panel title="Current Conditions"><div className="p-5"><CloudRain size={36} className="mb-4 text-[#67a8eb]"/><div className="text-[36px] font-semibold">26°C</div><div className="mt-1 text-[11px] text-[#718099]">Heavy rain · Hyderabad</div></div></Panel><Panel title="Forecast"><div className="p-5 space-y-3 text-[11px]">{["Now 48 mm rain","Next 6h 72 mm rain","Next 24h Moderate risk"].map(x=><div key={x} className="flex justify-between border-b border-white/[0.05] pb-2"><span>{x}</span><span className="text-[#718099]">Simulated</span></div>)}</div></Panel><Panel title="Weather Alert"><div className="p-5"><div className="rounded-md border border-[#ef4444]/20 bg-[#ef4444]/[0.06] p-4"><div className="text-[12px] font-semibold text-[#ff7777]">High Flood Risk</div><p className="mt-2 text-[10px] leading-5 text-[#bd9b9b]">Low-lying delivery zones may become inaccessible.</p></div></div></Panel></div>;
}

function GenericView({ section }: { section: string }) {
  const config: Record<string,[string,string]> = {
    orders:["Relief Orders","Approve or reject proposed dispatch plans"],
    deliveries:["Delivery Progress","Track active and completed relief deliveries"],
    alerts:["Operational Alerts","Review weather, route and inventory notifications"],
    reports:["Audit & Reports","Inspect operational decisions and activity records"],
    settings:["System Settings","Configure demo sources and platform preferences"],
  };
  const [,subtitle]=config[section];
  const rows = section==="orders" ? [["ORD-142","Secunderabad flood","Under review"],["ORD-141","Old City storm","Reserved"],["ORD-139","Gachibowli","Delivered"]] : section==="deliveries" ? [["VH-014","ORD-142","In transit","68%"],["VH-008","ORD-141","Delayed","34%"],["VH-021","ORD-139","Delivered","100%"]] : [["Simulated data source","All modules","Active"],["Audit logging","Server-side","Enabled"],["Human approval","Dispatch actions","Required"]];
  return <div className="space-y-4"><Panel title={subtitle}><div className="divide-y divide-white/[0.05]">{rows.map((r,i)=><div key={i} className="flex items-center px-4 py-4 text-[11px]">{r.map((v,j)=><span key={j} className={j===0?"w-1/4 font-medium":j===r.length-1?"ml-auto text-[#62d39b]":"w-1/3 text-[#9aa7ba]"}>{v}</span>)}</div>)}</div></Panel>{section==="settings" && <Panel title="Data Source Status"><div className="grid grid-cols-3 gap-3 p-4">{["Weather: Open-Meteo fallback","Map: OSM / Leaflet","AI: Deterministic fallback"].map(v=><div key={v} className="rounded-md border border-white/[0.05] p-3 text-[10px]">{v}</div>)}</div></Panel>}</div>;
}
