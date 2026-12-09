"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle, BarChart3, Bell, Boxes, CloudRain,
  LayoutDashboard, MapPin, Navigation, PackageCheck, Settings,
  Truck, Users, Workflow,
} from "lucide-react";

const nav = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Incidents", href: "/incidents", icon: AlertTriangle, count: 3 },
  { label: "Weather", href: "/weather", icon: CloudRain },
  { label: "Resources", href: "/resources", icon: Boxes },
  { label: "Fleet", href: "/fleet", icon: Truck },
  { label: "Route Planning", href: "/routes", icon: Navigation },
  { label: "Relief Orders", href: "/orders", icon: PackageCheck, count: 12 },
  { label: "Deliveries", href: "/deliveries", icon: MapPin },
  { label: "AI Agents", href: "/agents", icon: Workflow },
  { label: "Alerts", href: "/alerts", icon: Bell, count: 5 },
  { label: "Reports", href: "/reports", icon: BarChart3 },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-[#080e1a] text-[#edf2fb]">
      <aside className="fixed inset-y-0 left-0 z-30 w-[238px] border-r border-white/[0.07] bg-[#0a111f] px-3 py-5">
        <Link href="/" className="mb-7 flex items-center gap-3 px-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#f04444] font-bold shadow-[0_6px_18px_rgba(240,68,68,.25)]">R</div>
          <div>
            <div className="text-[17px] font-bold tracking-wide">RESQ <span className="text-[#ff6565]">AI</span></div>
            <div className="mt-0.5 text-[9px] uppercase tracking-[0.22em] text-[#7f8da5]">Operations Center</div>
          </div>
        </Link>
        <nav className="space-y-1" aria-label="Primary navigation">
          {nav.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={`flex h-10 items-center gap-3 rounded-md px-3 text-[13px] transition ${active ? "bg-[#17243a] text-white" : "text-[#97a4bb] hover:bg-white/[0.04] hover:text-white"}`}>
                <Icon size={17} strokeWidth={1.8} className={active ? "text-[#60a5fa]" : ""} />
                <span className="flex-1">{item.label}</span>
                {item.count ? <span className={`grid h-5 min-w-5 place-items-center rounded px-1.5 text-[10px] ${item.label === "Incidents" ? "bg-[#ef4444]/15 text-[#ff7777]" : "bg-white/[0.07] text-[#aab5c8]"}`}>{item.count}</span> : null}
              </Link>
            );
          })}
        </nav>
        <Link href="/settings" className="absolute bottom-20 left-3 right-3 flex h-10 items-center gap-3 rounded-md px-3 text-[13px] text-[#97a4bb] hover:bg-white/[0.04]"><Settings size={17} />Settings</Link>
        <div className="absolute bottom-5 left-3 right-3 flex items-center gap-3 border-t border-white/[0.07] pt-4">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-[#26354e] text-xs font-bold">AM</div>
          <div className="min-w-0 flex-1"><div className="text-xs font-semibold">Arjun Mehta</div><div className="text-[10px] text-[#718099]">Emergency Admin</div></div>
          <Users size={15} className="text-[#718099]" />
        </div>
      </aside>
      <div className="ml-[238px]">
        <header className="sticky top-0 z-20 flex h-[66px] items-center border-b border-white/[0.07] bg-[#0a111f]/95 px-7 backdrop-blur">
          <div className="flex items-center gap-2 text-[12px] text-[#718099]"><span>Operations</span><span>/</span><span className="font-medium text-[#b9c4d6]">{pathname === "/" ? "Command Dashboard" : pathname.slice(1).replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</span></div>
          <div className="ml-auto flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-md border border-[#f59e0b]/20 bg-[#f59e0b]/[0.06] px-3 py-1.5 text-[11px] text-[#ffc766]"><span className="h-1.5 w-1.5 rounded-full bg-[#f59e0b]" />Demo Mode</div>
            <button aria-label="Notifications" className="relative grid h-9 w-9 place-items-center rounded-md border border-white/[0.07] bg-white/[0.02]"><Bell size={16} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#ef4444]" /></button>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
