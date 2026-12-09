"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle, BarChart3, Bell, Boxes, CloudRain,
  LayoutDashboard, MapPin, Navigation, PackageCheck, Settings,
  Truck, Workflow,
} from "lucide-react";

const nav = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Incidents", href: "/incidents", icon: AlertTriangle },
  { label: "Weather", href: "/weather", icon: CloudRain },
  { label: "Resources", href: "/resources", icon: Boxes },
  { label: "Fleet", href: "/fleet", icon: Truck },
  { label: "Route Planning", href: "/routes", icon: Navigation },
  { label: "Relief Orders", href: "/orders", icon: PackageCheck },
  { label: "Deliveries", href: "/deliveries", icon: MapPin },
  { label: "AI Agents", href: "/agents", icon: Workflow },
  { label: "Alerts", href: "/alerts", icon: Bell, count: 5 },
  { label: "Reports", href: "/reports", icon: BarChart3 },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-[#080e1a] text-[#edf2fb]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-[#e8edf7] focus:px-4 focus:py-2 focus:text-[#080e1a]">Skip to main content</a>
      <aside className="fixed inset-y-0 left-0 z-30 w-[238px] border-r border-white/[0.07] bg-[#0a111f] px-3 py-5 max-lg:static max-lg:z-auto max-lg:h-auto max-lg:w-full max-lg:border-b max-lg:border-r-0 max-lg:py-3">
        <Link href="/" className="mb-7 flex items-center gap-3 px-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#f04444] font-bold shadow-[0_6px_18px_rgba(240,68,68,.25)]">R</div>
          <div>
            <div className="text-[17px] font-bold tracking-wide">RESQ <span className="text-[#ff6565]">AI</span></div>
            <div className="mt-0.5 text-[9px] uppercase tracking-[0.22em] text-[#7f8da5]">Operations Center</div>
          </div>
        </Link>
        <nav className="space-y-1 max-lg:flex max-lg:overflow-x-auto max-lg:space-y-0" aria-label="Primary navigation">
          {nav.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex h-10 shrink-0 items-center gap-3 rounded-md px-3 text-[13px] transition ${active ? "bg-[#17243a] text-white" : "text-[#97a4bb] hover:bg-white/[0.04] hover:text-white"}`}>
                <Icon size={17} strokeWidth={1.8} className={active ? "text-[#60a5fa]" : ""} />
                <span className="flex-1">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <Link href="/settings" className="absolute bottom-20 left-3 right-3 flex h-10 items-center gap-3 rounded-md px-3 text-[13px] text-[#97a4bb] hover:bg-white/[0.04] max-lg:static max-lg:mt-2"><Settings size={17} />Settings</Link>
        <div className="absolute bottom-5 left-3 right-3 border-t border-white/[0.07] pt-4 max-lg:hidden">
          <div className="text-xs font-semibold">Demo workspace</div>
          <div className="text-[10px] text-[#718099]">No real account · session-only simulation</div>
        </div>
      </aside>
      <div className="ml-[238px] max-lg:ml-0">
        <header className="sticky top-0 z-20 flex h-[66px] items-center border-b border-white/[0.07] bg-[#0a111f]/95 px-7 backdrop-blur max-sm:px-4">
          <div className="flex items-center gap-2 text-[12px] text-[#718099]"><span>Operations</span><span>/</span><span className="font-medium text-[#b9c4d6]">{pathname === "/" ? "Command Dashboard" : pathname.slice(1).replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</span></div>
          <div className="ml-auto flex items-center gap-3">
            <div aria-label="Demo mode: simulated data and actions only; real dispatch disabled" className="flex items-center gap-2 rounded-md border border-[#f59e0b]/20 bg-[#f59e0b]/[0.06] px-3 py-1.5 text-[10px] font-semibold text-[#ffc766]"><span className="h-1.5 w-1.5 rounded-full bg-[#f59e0b]" /><span className="hidden sm:inline">DEMO MODE · SIMULATED · DISPATCH OFF</span><span className="sm:hidden">DEMO · OFF</span></div>
            <Link aria-label="View alerts" href="/alerts" className="grid h-9 w-9 place-items-center rounded-md border border-white/[0.07] bg-white/[0.02]"><Bell size={16} /></Link>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
