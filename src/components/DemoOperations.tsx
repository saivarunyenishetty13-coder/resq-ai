"use client";

import { useState } from "react";
import Link from "next/link";
import DataSourceBadge from "@/components/DataSourceBadge";
import { useDemoOperations } from "@/components/DemoOperationsProvider";
import { availableVehicleCapacity } from "@/lib/operations/demo-workflow";
import type { DemoWorkflowAction } from "@/lib/operations/demo-workflow";
import type { EmergencyRequest } from "@/lib/operations/types";

type WorkflowSection = "resources" | "fleet" | "orders" | "deliveries" | "alerts";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]"><div className="flex min-h-12 items-center gap-2 border-b border-white/[0.07] px-4"><h2 className="text-[13px] font-semibold">{title}</h2><DataSourceBadge source="SIMULATED" /></div>{children}</section>;
}

function DemoOnlyNotice() {
  return <div className="rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-4 text-[11px] leading-5 text-amber-100">
    <strong>Simulation controls only.</strong> Changes stay in this browser session and reset on refresh. Approval uses an assumed demo reviewer; there is no identity check, database write, dispatch API call, real vehicle movement, or GPS tracking.
  </div>;
}

function WorkflowControls({ order }: { order: EmergencyRequest }) {
  const { state, runAction, coordinationRuns } = useDemoOperations();
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);
  const assignedVehicle = state.vehicles.find((vehicle) => vehicle.assignedOrderId === order.id);
  const coordination = coordinationRuns.find((run) => run.request.id === order.id);
  let actions: Array<{ action: DemoWorkflowAction; label: string }> = [];
  if (order.status === "PENDING_APPROVAL") {
    if (!coordination) {
      return <Link href="/agents" className="text-[10px] text-sky-300 underline underline-offset-2">Run agent coordination before review</Link>;
    }
    if (coordination.plan.status === "BLOCKED") {
      return <span className="text-[10px] text-amber-200">Plan blocked; simulated approval is unavailable.</span>;
    }
    actions = [
      { action: "APPROVE", label: "Simulate approval" },
      { action: "REJECT", label: "Simulate rejection" },
    ];
  } else if (order.status === "APPROVED") {
    actions = [{ action: "RESERVE", label: "Reserve demo stock" }];
  } else if (order.status === "RESERVED") {
    actions = assignedVehicle?.status === "ASSIGNED"
      ? [{ action: "SIMULATE_DEPARTURE", label: "Simulate dispatch" }]
      : [{ action: "ASSIGN_VEHICLE", label: "Assign demo vehicle" }];
  } else if (order.status === "IN_TRANSIT") {
    actions = [{ action: "ADVANCE_DELIVERY", label: "Advance simulated delivery +25%" }];
  }

  if (!actions.length) return <span className="text-[10px] text-[#718099]">No demo action available</span>;

  return <div className="flex flex-wrap gap-2">
    {actions.map(({ action, label }) => <button
      key={action}
      type="button"
      onClick={() => {
        const error = runAction(order.id, action);
        setFeedback(error
          ? { message: error, error: true }
          : { message: `${label} completed · SIMULATED only`, error: false });
      }}
      className="rounded border border-sky-400/20 bg-sky-400/[0.06] px-2.5 py-1.5 text-[10px] font-medium text-sky-200 hover:bg-sky-400/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
    >{label}</button>)}
    {feedback && <span role={feedback.error ? "alert" : "status"} className={`w-full text-[10px] ${feedback.error ? "text-red-300" : "text-[#91a0b6]"}`}>{feedback.message}</span>}
  </div>;
}

function ResourcesView() {
  const { state, metrics } = useDemoOperations();
  return <Panel title="Inventory · fictional stock ledger">
    <div className="overflow-x-auto"><table className="w-full text-left text-[11px]"><thead className="text-[9px] uppercase text-[#718099]"><tr><th className="px-4 py-3">Resource</th><th>On hand</th><th>Reserved</th><th>Available</th><th>Delivered in demo</th><th>Minimum</th><th>Location</th><th>Status</th></tr></thead><tbody>
      {metrics.resources.map((resource) => <tr key={resource.id} className="border-t border-white/[0.05]"><td className="px-4 py-4 font-medium">{resource.name}</td><td>{resource.totalQuantity.toLocaleString()} {resource.unit}</td><td>{resource.reservedQuantity.toLocaleString()} {resource.unit}</td><td>{resource.availableQuantity.toLocaleString()} {resource.unit}</td><td>{resource.deliveredQuantity.toLocaleString()} {resource.unit}</td><td>{resource.minimumStock.toLocaleString()}</td><td>{resource.location}</td><td className={resource.lowStock ? "text-amber-300" : "text-emerald-300"}>{resource.lowStock ? "Below threshold" : "At/above threshold"}</td></tr>)}
    </tbody></table></div>
    <p className="border-t border-white/[0.05] p-3 text-[10px] leading-4 text-[#8d9bb1]">Available = on hand − reserved. Simulated reservations reduce available stock; simulated delivery reduces on-hand and reserved stock. Values are in-memory demo state, not a warehouse ledger.</p>
    {state.events.length > 0 && <p className="border-t border-white/[0.05] p-3 text-[10px] text-amber-200">This session contains {state.events.length} simulated workflow event(s); this is not a durable audit record.</p>}
  </Panel>;
}

function FleetView() {
  const { state, metrics } = useDemoOperations();
  return <div className="space-y-4">
    <Panel title="Fleet snapshot">
      <div className="grid grid-cols-2 gap-3 border-b border-white/[0.05] p-4 sm:grid-cols-5">
        {[["Total", metrics.totalVehicles], ["Available", metrics.availableVehicles], ["Assigned", metrics.assignedVehicles], ["In transit", metrics.inTransitVehicles], ["Maintenance", state.vehicles.filter((vehicle) => vehicle.status === "MAINTENANCE").length]].map(([label, count]) => <div key={label} className="rounded bg-white/[0.025] p-3"><div className="text-[9px] text-[#718099]">{label}</div><div className="mt-1 text-[18px] font-semibold">{count}</div></div>)}
      </div>
      <div className="overflow-x-auto"><table className="w-full text-left text-[11px]"><thead className="text-[9px] uppercase text-[#718099]"><tr><th className="px-4 py-3">Vehicle</th><th>Type</th><th>Status</th><th>Capacity / load / available</th><th>Last demo location</th><th>Assigned order</th><th>Position source</th></tr></thead><tbody>
        {state.vehicles.map((vehicle) => <tr key={vehicle.id} className="border-t border-white/[0.05]"><td className="px-4 py-4 font-medium">{vehicle.id}</td><td>{vehicle.type}</td><td>{vehicle.status.replaceAll("_", " ")}</td><td>{vehicle.capacityKg.toLocaleString()} / {vehicle.currentLoadKg.toLocaleString()} / {availableVehicleCapacity(vehicle).toLocaleString()} kg</td><td>{vehicle.locationLabel}</td><td>{vehicle.assignedOrderId ?? "—"}</td><td><DataSourceBadge source="SIMULATED" /><div className="mt-1 text-[9px] text-[#718099]">GPS not connected · {vehicle.locationUpdatedAt}</div></td></tr>)}
      </tbody></table></div>
      <p className="border-t border-white/[0.05] p-3 text-[10px] leading-4 text-[#8d9bb1]">All positions are fictional seed or simulated workflow locations. No GPS device, live tracking feed, or real fleet assignment is connected.</p>
    </Panel>
  </div>;
}

function OrdersView() {
  const { state, metrics } = useDemoOperations();
  return <div className="space-y-4">
    <DemoOnlyNotice />
    <Panel title="Order lifecycle · simulated actions only">
      <div className="grid grid-cols-2 gap-3 border-b border-white/[0.05] p-4 sm:grid-cols-4">
        {[["Open", metrics.openRequests], ["Pending approval", metrics.pendingApprovals], ["In transit", state.orders.filter((order) => order.status === "IN_TRANSIT").length], ["Delivered", state.orders.filter((order) => order.status === "DELIVERED").length]].map(([label, count]) => <div key={label} className="rounded bg-white/[0.025] p-3"><div className="text-[9px] text-[#718099]">{label}</div><div className="mt-1 text-[18px] font-semibold">{count}</div></div>)}
      </div>
      <div className="overflow-x-auto"><table className="w-full text-left text-[11px]"><thead className="text-[9px] uppercase text-[#718099]"><tr><th className="px-4 py-3">Order</th><th>Incident</th><th>Priority</th><th>Load</th><th>Status</th><th>Requirements</th><th>Demo actions</th></tr></thead><tbody>
        {state.orders.map((order) => <tr key={order.id} className="border-t border-white/[0.05] align-top"><td className="px-4 py-4 font-medium">{order.id}<div className="mt-1 text-[9px] text-[#718099]">{order.title}</div></td><td>{order.incidentId}</td><td>{order.priority}</td><td>{order.estimatedLoadKg.toLocaleString()} kg</td><td><span>{order.status.replaceAll("_", " ")}</span><div className="mt-1"><DataSourceBadge source="SIMULATED" /></div></td><td>{order.requirements.map((requirement) => `${state.resources.find((item) => item.id === requirement.resourceId)?.name ?? requirement.resourceId}: ${requirement.quantity}`).join("; ")}</td><td className="min-w-[220px] py-3 pr-3"><WorkflowControls order={order} /></td></tr>)}
      </tbody></table></div>
      <div className="border-t border-white/[0.05] p-3 text-[10px] leading-4 text-[#8d9bb1]">Approval decisions are fictional demonstrations with an assumed reviewer—not authenticated approvals. All actions run locally in this browser and never call a dispatch or mutation API.</div>
    </Panel>
    <Panel title="Session activity · not an audit log">
      {state.events.length === 0 ? <p className="p-4 text-[11px] text-[#91a0b6]">No simulated workflow events yet.</p> : <ol className="divide-y divide-white/[0.05]">{[...state.events].reverse().map((event) => <li key={event.id} className="flex flex-wrap items-start justify-between gap-2 p-3 text-[10px]"><span>{event.orderId} · {event.summary}</span><span className="shrink-0 text-[#718099]">SIMULATED · {new Date(event.occurredAt).toLocaleTimeString()}</span></li>)}</ol>}
    </Panel>
  </div>;
}

function DeliveriesView() {
  const { state } = useDemoOperations();
  const deliveries = state.orders.filter((order) => ["DISPATCHED", "IN_TRANSIT", "DELIVERED"].includes(order.status));
  return <div className="space-y-4">
    <DemoOnlyNotice />
    <Panel title="Delivery tracking · no live GPS">
      {deliveries.length === 0 ? <p className="p-6 text-[11px] text-[#91a0b6]">No simulated deliveries are in progress.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-[11px]"><thead className="text-[9px] uppercase text-[#718099]"><tr><th className="px-4 py-3">Order</th><th>Vehicle</th><th>State</th><th>Progress</th><th>Position</th><th>Demo action</th></tr></thead><tbody>
        {deliveries.map((order) => {
          const vehicleId = state.deliveryVehicleIds[order.id] ?? state.vehicles.find((item) => item.assignedOrderId === order.id)?.id;
          const vehicle = state.vehicles.find((item) => item.id === vehicleId);
          const progress = state.deliveryProgress[order.id];
          const progressLabel = progress !== undefined
            ? `${progress}% · SIMULATED`
            : order.status === "DELIVERED" ? "100% · SIMULATED seed status" : "Not recorded · no GPS/event feed";
          return <tr key={order.id} className="border-t border-white/[0.05] align-top"><td className="px-4 py-4">{order.id}<div className="mt-1 text-[9px] text-[#718099]">{order.title}</div></td><td>{vehicleId ?? "Not recorded"}</td><td>{order.status.replaceAll("_", " ")}</td><td><span>{progressLabel}</span>{progress !== undefined && <div className="mt-2 h-1.5 w-28 overflow-hidden rounded bg-[#1a2638]"><div className="h-full bg-sky-400" style={{ width: `${progress}%` }} /></div>}</td><td><DataSourceBadge source="SIMULATED" /><div className="mt-1 text-[9px] text-[#718099]">GPS not connected{vehicle ? ` · ${vehicle.locationLabel}` : ""}</div></td><td className="min-w-[210px] py-3 pr-3">{order.status === "IN_TRANSIT" && (progress ?? 0) < 100 ? <WorkflowControls order={order} /> : <span className="text-[10px] text-[#718099]">No demo action available</span>}</td></tr>;
        })}
      </tbody></table></div>}
      <p className="border-t border-white/[0.05] p-3 text-[10px] leading-4 text-[#8d9bb1]">Progress changes only when a user advances the simulated workflow. Seed delivery status is fictional; no ETA, GPS position, or real-time movement is inferred.</p>
    </Panel>
  </div>;
}

function AlertsView() {
  const { metrics } = useDemoOperations();
  const lowStock = metrics.resources.filter((resource) => resource.lowStock);
  return <Panel title="Derived inventory alerts">
    {lowStock.length
      ? <ul className="divide-y divide-white/[0.05]">{lowStock.map((resource) => <li key={resource.id} className="flex flex-wrap justify-between gap-2 p-4 text-[11px]"><span>{resource.name} is below its configured minimum threshold.</span><span className="text-amber-300">{resource.availableQuantity.toLocaleString()} available · minimum {resource.minimumStock.toLocaleString()}</span></li>)}</ul>
      : <p className="p-5 text-[11px] text-[#91a0b6]">No active low-stock alerts.</p>}
    <p className="border-t border-white/[0.05] p-3 text-[10px] text-[#8d9bb1]">Alerts are calculated from fictional in-memory inventory. They are not live hazard or emergency alerts.</p>
  </Panel>;
}

export default function DemoOperations({ section }: { section: WorkflowSection }) {
  if (section === "resources") return <ResourcesView />;
  if (section === "fleet") return <FleetView />;
  if (section === "orders") return <OrdersView />;
  if (section === "deliveries") return <DeliveriesView />;
  return <AlertsView />;
}
