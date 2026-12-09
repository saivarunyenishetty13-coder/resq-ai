import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import AgentConsole from "@/components/AgentConsole";
import DataSourceBadge from "@/components/DataSourceBadge";
import DemoOperations from "@/components/DemoOperations";
import RoutePlanner from "@/components/RoutePlanner";
import WeatherPanel from "@/components/WeatherPanel";
import { demoIncidents } from "@/lib/demo-data";

const titles: Record<string, string> = {
  incidents: "Incident Management",
  weather: "Weather Intelligence",
  resources: "Resource & Inventory",
  fleet: "Fleet Monitoring",
  routes: "Route Planning",
  orders: "Relief Orders",
  deliveries: "Delivery Tracking",
  agents: "Agent Coordination",
  alerts: "Alerts",
  reports: "Audit History",
  settings: "Settings & Data Sources",
};

export function generateStaticParams() {
  return Object.keys(titles).map((section) => ({ section }));
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const title = titles[section];
  if (!title) notFound();

  return (
    <AppShell>
      <div className="p-7 max-sm:p-4">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><div className="mb-1 text-[11px] uppercase tracking-[0.18em] text-[#718099]">Demo mode · fictional operational dataset</div><h1 className="text-[22px] font-semibold">{title}</h1></div>
          <DataSourceBadge source="SIMULATED" />
        </div>
        {section === "agents" && <AgentConsole />}
        {section === "routes" && <RoutePlanner />}
        {section === "weather" && <WeatherPanel />}
        {section === "incidents" && <IncidentTable />}
        {(section === "resources" || section === "fleet" || section === "orders" || section === "deliveries" || section === "alerts") && <DemoOperations section={section} />}
        {section === "reports" && <AuditView />}
        {section === "settings" && <SettingsView />}
      </div>
    </AppShell>
  );
}

function Panel({ title, children, source }: { title: string; children: React.ReactNode; source?: "SIMULATED" }) {
  return <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]"><div className="flex min-h-12 items-center gap-2 border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">{title}</h2>{source && <DataSourceBadge source={source} />}</div>{children}</section>;
}

function IncidentTable() {
  return <Panel title="Incidents" source="SIMULATED"><div className="overflow-x-auto"><table className="w-full text-left text-[11px]"><thead className="text-[9px] uppercase text-[#718099]"><tr><th className="px-4 py-3">Incident</th><th>Category</th><th>Severity</th><th>Population</th><th>Zones</th><th>Status</th></tr></thead><tbody>{demoIncidents.map((incident) => <tr key={incident.id} className="border-t border-white/[0.05]"><td className="px-4 py-4"><b>{incident.name}</b><div className="mt-1 text-[9px] text-[#718099]">{incident.id}</div></td><td>{incident.category}</td><td>{incident.severity}</td><td>{incident.populationAffected.toLocaleString()}</td><td>{incident.affectedZones.join(", ")}</td><td>{incident.status}</td></tr>)}</tbody></table></div></Panel>;
}

function AuditView() {
  return <Panel title="Audit events"><div className="p-5"><p className="text-[11px] text-[#aebbd0]">There are no persistent audit events because this deployment has no database or authenticated operational API.</p><p className="mt-2 text-[10px] leading-4 text-[#91a0b6]">Agent execution results are generated on request and displayed only in the current page session; they are not stored as audit records.</p></div></Panel>;
}

function SettingsView() {
  const integrations = [
    ["Open-Meteo weather", "Requested on demand; live result or explicit fallback", "No API key required"],
    ["Road routing", "Illustrative local graph; no live road routing", "SIMULATED"],
    ["Persistent database", "Not configured", "Disabled"],
    ["Authentication / role checks", "Not configured", "Dispatch disabled"],
    ["External AI", "Not used; deterministic agent services", "No AI credentials"],
  ];
  return <div className="space-y-4"><Panel title="Integration health"><div className="divide-y divide-white/[0.05]">{integrations.map(([name, status, note]) => <div key={name} className="flex flex-wrap items-center justify-between gap-2 p-4 text-[11px]"><div><div className="font-medium">{name}</div><div className="mt-1 text-[10px] text-[#8d9bb1]">{status}</div></div><span className="text-[9px] text-[#718099]">{note}</span></div>)}</div></Panel><Panel title="Operational limitation"><p className="p-4 text-[11px] leading-5 text-[#aebbd0]">This public deployment is a non-persistent demonstration. Do not enter real personal, medical, location, or emergency-response information. Order approval, inventory mutation, vehicle assignment, dispatch, and audit persistence remain unavailable until a database and secure authentication are configured.</p></Panel><Link href="/api/health" className="inline-block text-[11px] text-sky-300">View service health response →</Link></div>;
}
