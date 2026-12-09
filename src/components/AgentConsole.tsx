"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Play, Workflow } from "lucide-react";
import DataSourceBadge from "@/components/DataSourceBadge";
import { useDemoOperations } from "@/components/DemoOperationsProvider";
import { demoRequests } from "@/lib/demo-data";
import type { AgentExecution, CoordinationSnapshot } from "@/lib/operations/types";
import type { CoordinationResult } from "@/lib/operations/agents";

function stageLabel(stage: AgentExecution["stage"]): string {
  if (stage === "INTAKE") return "Incident intake";
  if (stage === "SYNTHESIS") return "Plan synthesis";
  return "Assessment";
}

function ScenarioProgress({ run }: { run: CoordinationResult }) {
  const { state } = useDemoOperations();
  const order = state.orders.find((item) => item.id === run.request.id);
  if (!order) return null;

  const reviewed = ["APPROVED", "RESERVED", "DISPATCHED", "IN_TRANSIT", "DELIVERED"].includes(order.status);
  const rejected = order.status === "REJECTED";
  const dispatched = ["IN_TRANSIT", "DELIVERED"].includes(order.status);
  const delivered = order.status === "DELIVERED";
  const planBlocked = run.plan.status === "BLOCKED";
  const actionHref = dispatched ? "/deliveries" : "/orders";
  const actionLabel = dispatched ? "Open simulated delivery" : "Open simulated order review";
  const steps = [
    ["1 · Incident received", "Received from the fictional Hyderabad flood scenario."],
    ["2 · Central intake", run.executions.find((item) => item.stage === "INTAKE")?.decision ?? "Waiting for coordination."],
    ["3 · Weather assessment", run.executions.find((item) => item.agentId === "weather-intelligence")?.decision ?? "Waiting for weather analysis."],
    ["4 · Supply assessment", run.executions.find((item) => item.agentId === "resource-intelligence")?.decision ?? "Waiting for inventory analysis."],
    ["5 · Fleet assessment", run.executions.find((item) => item.agentId === "fleet-monitoring")?.decision ?? "Waiting for fleet analysis."],
    ["6 · Route and hazard assessment", run.executions.find((item) => item.agentId === "route-optimisation")?.decision ?? "Waiting for route analysis."],
    ["7 · Coordinated relief plan", planBlocked ? "Blocked; prerequisites or checks need resolution." : "Plan prepared; requires simulated human approval."],
    ["8 · Human review simulation", rejected ? "Rejected in this browser session." : reviewed ? "Approved in this browser session." : planBlocked ? "Unavailable because the plan is blocked." : "Awaiting a simulated reviewer."],
    ["9 · Dispatch and delivery simulation", dispatched ? "Simulated delivery lifecycle started." : rejected || planBlocked ? "Not allowed for this scenario state." : "Waiting for approval, stock reservation, and vehicle assignment."],
    ["10 · Final outcome", delivered ? "Delivered in the session simulator; stock and fleet reconciled." : "Not complete; progress is not GPS tracking."],
  ];

  return (
    <section className="rounded-lg border border-white/[0.07] bg-[#0d1626] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[13px] font-semibold">Hyderabad emergency scenario</h2>
        <DataSourceBadge source="SIMULATED" />
        <span className="ml-auto text-[10px] text-[#91a0b6]">{run.plan.incident.id} · {order.id} · {order.status.replaceAll("_", " ")}</span>
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {steps.map(([title, detail]) => <li key={title} className="rounded border border-white/[0.05] bg-white/[0.02] p-3">
          <h3 className="text-[10px] font-semibold text-[#dce5f2]">{title}</h3>
          <p className="mt-1 text-[10px] leading-4 text-[#91a0b6]">{detail}</p>
        </li>)}
      </ol>
      {!rejected && !planBlocked && <Link href={actionHref} className="mt-4 inline-flex rounded border border-sky-400/20 bg-sky-400/[0.06] px-3 py-2 text-[10px] font-medium text-sky-200 hover:bg-sky-400/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">{actionLabel}</Link>}
      <p className="mt-3 text-[9px] leading-4 text-[#718099]">Approval, dispatch, delivery progress, and final outcome are session-only simulations. No real identity check, operational dispatch, GPS, or durable audit is involved.</p>
    </section>
  );
}

function ExecutionCard({ execution }: { execution: AgentExecution }) {
  return (
    <article className="rounded border border-white/[0.05] bg-white/[0.02] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Workflow size={12} className="text-sky-300" />
        <h3 className="text-[11px] font-semibold">{execution.agentName}</h3>
        <span className="text-[9px] text-[#91a0b6]">{stageLabel(execution.stage)}</span>
        <span className={execution.status === "SUCCEEDED" ? "text-[9px] text-emerald-300" : "text-[9px] text-red-300"}>{execution.status}</span>
      </div>
      <p className="mt-2 text-[10px] text-[#aebbd0]"><strong>Input:</strong> {execution.inputSummary}</p>
      <p className="mt-1 text-[10px] text-[#dce5f2]"><strong>Decision:</strong> {execution.decision}</p>
      <p className="mt-1 text-[10px] leading-4 text-[#91a0b6]"><strong>Reasoning summary:</strong> {execution.reasoningSummary}</p>
      <p className="mt-1 text-[10px] text-[#91a0b6]"><strong>Output:</strong> {execution.outputSummary}</p>
      <details className="mt-2">
        <summary className="cursor-pointer text-[10px] text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">View structured output</summary>
        <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded bg-black/20 p-2 text-[9px] leading-4 text-[#b7c2d4]">{JSON.stringify(execution.output, null, 2)}</pre>
      </details>
      {execution.error && <p role="alert" className="mt-2 text-[10px] text-red-300">{execution.error}</p>}
      <p className="mt-2 text-[9px] text-[#718099]">Started {new Date(execution.startedAt).toLocaleTimeString()} · Finished {new Date(execution.completedAt).toLocaleTimeString()} · Execution {execution.executionId.slice(0, 8)}</p>
    </article>
  );
}

export default function AgentConsole() {
  const [requestId, setRequestId] = useState(demoRequests[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const controllerRef = useRef<AbortController | null>(null);
  const { coordinationRuns, recordCoordination, state } = useDemoOperations();

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function coordinate() {
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError("");
    try {
      const selectedOrder = state.orders.find((order) => order.id === requestId);
      if (!selectedOrder) throw new Error("The selected demo order is unavailable in this session.");
      const scenario: CoordinationSnapshot = {
        orderStatus: selectedOrder.status,
        resources: state.resources.map(({ id, totalQuantity, reservedQuantity }) => ({
          id,
          totalQuantity,
          reservedQuantity,
        })),
        vehicles: state.vehicles.map(({ id, status, currentLoadKg, assignedOrderId, locationNode }) => ({
          id,
          status,
          currentLoadKg,
          assignedOrderId,
          locationNode,
        })),
      };
      const response = await fetch("/api/agents/coordinate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, scenario }),
        signal: controller.signal,
      });
      const result = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Coordination failed.");
      recordCoordination(result as CoordinationResult);
    } catch (runError) {
      if (controller.signal.aborted) return;
      setError(runError instanceof Error ? runError.message : "Coordination failed.");
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        controllerRef.current = null;
      }
    }
  }

  const latest = coordinationRuns[0];
  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-white/[0.07] bg-[#0d1626] p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[220px] flex-1 text-[10px] text-[#91a0b6]" htmlFor="coordination-order">Fictional seed order
            <select id="coordination-order" value={requestId} onChange={(event) => setRequestId(event.target.value)} className="mt-1 block w-full rounded border border-white/10 bg-[#101b2c] px-2 py-2 text-[11px] text-[#e8edf7]">
              {demoRequests.map((request) => {
                const currentOrder = state.orders.find((order) => order.id === request.id);
                return <option key={request.id} value={request.id}>{request.id} · {request.title} · {(currentOrder?.status ?? request.status).replaceAll("_", " ")}</option>;
              })}
            </select>
          </label>
          <button type="button" onClick={() => void coordinate()} disabled={loading} className="inline-flex items-center gap-2 rounded-md bg-[#24436b] px-3 py-2 text-[11px] font-semibold text-sky-100 disabled:opacity-50"><Play size={13} />{loading ? "Agents running…" : "Run coordination"}</button>
          <DataSourceBadge source="SIMULATED" />
        </div>
        <p className="mt-3 text-[10px] leading-4 text-[#91a0b6]">Six deterministic software agents run as seven execution stages: Central Coordination receives the incident, five specialist assessments follow, then Central Coordination synthesizes the plan. Outputs are session-only; no agent call mutates operational records.</p>
        {error && <p role="alert" className="mt-3 text-[11px] text-red-300">{error}</p>}
      </section>

      {latest && <>
        <ScenarioProgress run={latest} />
        <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
          <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-[13px] font-semibold">Proposed plan for {latest.request.id}</h2>
            <span className={`rounded px-2 py-1 text-[9px] ${latest.plan.status === "BLOCKED" ? "bg-red-400/10 text-red-200" : "bg-amber-400/10 text-amber-200"}`}>{latest.plan.status.replaceAll("_", " ")}</span>
            <span className="ml-auto text-[9px] text-[#718099]">Task {latest.taskId.slice(0, 8)}</span>
          </div>
          <div className="space-y-3 p-4">
            <div>
              <p className="text-[11px] font-medium text-[#dce5f2]">{latest.plan.decision}</p>
              <p className="mt-1 text-[10px] leading-4 text-[#91a0b6]">{latest.plan.reasoningSummary}</p>
            </div>
            <p className="rounded border border-red-400/15 bg-red-400/[0.04] p-2 text-[10px] text-red-100">SIMULATED review plan only. The API has no dispatch operation; authentication, persistence, real approval, and route safety verification are not configured.</p>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded border border-white/[0.05] p-3">
                <h3 className="text-[10px] font-semibold">Supply allocation</h3>
                <ul className="mt-2 space-y-1">
                  {latest.plan.resourceAssessment.map((line) => <li key={line.resourceId} className="border-t border-white/[0.05] py-2 first:border-0">
                    <div className="flex justify-between gap-2 text-[9px] text-[#aebbd0]">
                      <span>{line.name}: {line.available.toLocaleString()} available / {line.required.toLocaleString()} required</span>
                      <span className={line.shortage ? "text-red-300" : "text-emerald-300"}>{line.shortage ? `Short ${line.shortage}` : "Sufficient"}</span>
                    </div>
                    <p className="mt-1 text-[9px] leading-4 text-[#718099]">{line.selectionReason}</p>
                  </li>)}
                </ul>
              </div>
              <div className="rounded border border-white/[0.05] p-3">
                <h3 className="text-[10px] font-semibold">Weather provenance and risk</h3>
                <p className="mt-2 text-[9px] text-[#aebbd0]">{latest.plan.weatherAssessment.source} · {latest.plan.weatherAssessment.riskLevel}</p>
                <p className="mt-1 text-[9px] leading-4 text-[#91a0b6]">{latest.plan.weatherAssessment.explanation}</p>
              </div>
            </div>

            <div className="rounded border border-white/[0.05] p-3">
              <h3 className="text-[10px] font-semibold">Vehicle and route recommendation</h3>
              <p className="mt-2 text-[9px] text-[#aebbd0]">{latest.plan.vehicleId ? `Candidate vehicle ${latest.plan.vehicleId}` : "No suitable vehicle"}{latest.plan.route ? ` · ${latest.plan.route.distanceKm} km · ${latest.plan.route.minutes} min estimated` : ""}</p>
              {latest.plan.route && <p className="mt-1 text-[9px] leading-4 text-[#91a0b6]">{latest.plan.route.explanation}</p>}
              {latest.plan.alternativeRoutes.map((route, index) => <p key={route.edges.join("|")} className="mt-1 text-[9px] text-[#91a0b6]">Alternative {index + 1}: {route.distanceKm} km · {route.minutes} min estimate</p>)}
            </div>

            {latest.plan.warnings.map((warning) => <p key={warning} className="text-[10px] text-amber-200">{warning}</p>)}
            <p className="text-[9px] leading-4 text-[#718099]">Unresolved risks: {latest.plan.unresolvedRisks.join(" ")}</p>
            <div className="space-y-2" aria-label="Agent execution sequence">
              {latest.executions.map((execution) => <ExecutionCard key={execution.executionId} execution={execution} />)}
            </div>
          </div>
        </section>
      </>}
      {!latest && <p className="rounded-lg border border-dashed border-white/10 p-8 text-center text-[11px] text-[#91a0b6]">No agent execution has occurred in this browser session yet.</p>}
      {coordinationRuns.length > 1 && <div className="space-y-2">{coordinationRuns.slice(1).map((run) => <div key={run.taskId} className="rounded border border-white/[0.06] bg-[#0d1626] px-3 py-2 text-[10px] text-[#aebbd0]">Task {run.taskId.slice(0, 8)} · {run.request.id} · {run.plan.status}</div>)}</div>}
    </div>
  );
}
