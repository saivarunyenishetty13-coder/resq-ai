"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Workflow } from "lucide-react";
import DataSourceBadge from "@/components/DataSourceBadge";
import { demoRequests } from "@/lib/demo-data";
import type { CoordinationResult } from "@/lib/operations/agents";

export default function AgentConsole() {
  const [requestId, setRequestId] = useState(demoRequests[0].id);
  const [runs, setRuns] = useState<CoordinationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function coordinate() {
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/agents/coordinate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId }),
        signal: controller.signal,
      });
      const result = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Coordination failed.");
      setRuns((previous) => [result as CoordinationResult, ...previous]);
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

  const latest = runs[0];
  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-white/[0.07] bg-[#0d1626] p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[220px] flex-1 text-[10px] text-[#91a0b6]" htmlFor="coordination-order">Fictional seed order
            <select id="coordination-order" value={requestId} onChange={(event) => setRequestId(event.target.value)} className="mt-1 block w-full rounded border border-white/10 bg-[#101b2c] px-2 py-2 text-[11px] text-[#e8edf7]">
              {demoRequests.map((request) => <option key={request.id} value={request.id}>{request.id} · {request.title} · {request.status.replaceAll("_", " ")}</option>)}
            </select>
          </label>
          <button type="button" onClick={() => void coordinate()} disabled={loading} className="inline-flex items-center gap-2 rounded-md bg-[#24436b] px-3 py-2 text-[11px] font-semibold text-sky-100 disabled:opacity-50"><Play size={13} />{loading ? "Agents running…" : "Run coordination"}</button>
          <DataSourceBadge source="SIMULATED" />
        </div>
        <p className="mt-3 text-[10px] leading-4 text-[#91a0b6]">Executes deterministic agents against the original fictional seed snapshot. This is separate from the browser-session workflow simulation below; no order, inventory, vehicle, or delivery records are changed or persisted by the agent API.</p>
        {error && <p role="alert" className="mt-3 text-[11px] text-red-300">{error}</p>}
      </section>

      {latest && (
        <section className="rounded-lg border border-white/[0.07] bg-[#0d1626]">
          <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-4 py-3"><h2 className="text-[13px] font-semibold">Plan for {latest.request.id}</h2><span className={`rounded px-2 py-1 text-[9px] ${latest.plan.status === "BLOCKED" ? "bg-red-400/10 text-red-200" : "bg-amber-400/10 text-amber-200"}`}>{latest.plan.status.replaceAll("_", " ")}</span><span className="ml-auto text-[9px] text-[#718099]">Task {latest.taskId.slice(0, 8)}</span></div>
          <div className="p-4">
            <p className="text-[11px] text-[#c5cfdf]">{latest.plan.vehicleId ? `Candidate vehicle ${latest.plan.vehicleId}` : "No vehicle selected"}{latest.plan.route ? ` · ${latest.plan.route.distanceKm} km · ${latest.plan.route.minutes} min estimated` : ""}</p>
            <p className="mt-2 rounded border border-red-400/15 bg-red-400/[0.04] p-2 text-[10px] text-red-100">SIMULATED review plan only. The API has no dispatch operation; authentication, persistence, and real approval are not configured.</p>
            {latest.plan.warnings.map((warning) => <p key={warning} className="mt-2 text-[10px] text-amber-200">{warning}</p>)}
            <div className="mt-4 space-y-2">
              {latest.executions.map((execution) => <article key={execution.executionId} className="grid gap-2 rounded border border-white/[0.05] bg-white/[0.02] p-3 sm:grid-cols-[1fr_auto]">
                <div><div className="flex items-center gap-2"><Workflow size={12} className="text-sky-300" /><h3 className="text-[11px] font-semibold">{execution.agentName}</h3><span className={execution.status === "SUCCEEDED" ? "text-[9px] text-emerald-300" : "text-[9px] text-red-300"}>{execution.status}</span></div><p className="mt-1 text-[10px] text-[#aebbd0]">{execution.inputSummary}</p><p className="mt-1 text-[10px] text-[#91a0b6]">{execution.outputSummary}</p>{execution.error && <p className="mt-1 text-[10px] text-red-300">{execution.error}</p>}</div>
                <div className="text-[9px] text-[#718099]">Started {new Date(execution.startedAt).toLocaleTimeString()}<br />Finished {new Date(execution.completedAt).toLocaleTimeString()}<br />ID {execution.executionId.slice(0, 8)}</div>
              </article>)}
            </div>
          </div>
        </section>
      )}
      {!latest && <p className="rounded-lg border border-dashed border-white/10 p-8 text-center text-[11px] text-[#91a0b6]">No agent execution has occurred in this page session yet.</p>}
      {runs.length > 1 && <div className="space-y-2">{runs.slice(1).map((run) => <div key={run.taskId} className="rounded border border-white/[0.06] bg-[#0d1626] px-3 py-2 text-[10px] text-[#aebbd0]">Task {run.taskId.slice(0, 8)} · {run.request.id} · {run.plan.status}</div>)}</div>}
    </div>
  );
}
