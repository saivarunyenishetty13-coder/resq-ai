import { randomUUID } from "node:crypto";
import { demoRequests, demoResources, demoVehicles } from "../demo-data.ts";
import { availableQuantity } from "./inventory.ts";
import { planRoutes } from "./route-planner.ts";
import type { AgentExecution, EmergencyRequest, WeatherSnapshot } from "./types.ts";

export interface CoordinationResult {
  taskId: string;
  request: EmergencyRequest;
  executions: AgentExecution[];
  plan: {
    status: "REQUIRES_HUMAN_APPROVAL" | "BLOCKED";
    requestId: string;
    vehicleId: string | null;
    route: ReturnType<typeof planRoutes>[number] | null;
    warnings: string[];
    dispatchAllowed: false;
  };
  source: "SIMULATED";
  persistence: "NOT_PERSISTED";
}

interface AgentResult<T> {
  value: T | null;
  execution: AgentExecution;
}

async function runAgent<T>(
  agentId: string,
  agentName: string,
  taskId: string,
  inputSummary: string,
  execute: () => T | Promise<T>,
  summarize: (value: T) => string,
): Promise<AgentResult<T>> {
  const startedAt = new Date().toISOString();
  const executionId = randomUUID();
  try {
    const value = await execute();
    return {
      value,
      execution: {
        agentId,
        agentName,
        executionId,
        taskId,
        inputSummary,
        outputSummary: summarize(value),
        status: "SUCCEEDED",
        startedAt,
        completedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The agent failed to complete its task.";
    return {
      value: null,
      execution: {
        agentId,
        agentName,
        executionId,
        taskId,
        inputSummary,
        outputSummary: "No result produced.",
        status: "FAILED",
        startedAt,
        completedAt: new Date().toISOString(),
        error: message,
      },
    };
  }
}

function getRequest(requestId: string): EmergencyRequest {
  const request = demoRequests.find((item) => item.id === requestId);
  if (!request) throw new Error("The requested demo order was not found.");
  return request;
}

export async function executeCoordination(
  requestId: string,
  weatherProvider: (location: string) => Promise<WeatherSnapshot>,
  closures: string[] = ["malkajgiri-secunderabad"],
): Promise<CoordinationResult> {
  const request = getRequest(requestId);
  const taskId = randomUUID();
  const executions: AgentExecution[] = [];

  const weather = await runAgent(
    "weather-intelligence",
    "Weather Intelligence Agent",
    taskId,
    `Fetch current conditions for Hyderabad; request ${request.id}.`,
    () => weatherProvider("hyderabad"),
    (result) => `${result.source} weather; risk ${result.risk.level}; ${result.forecast.length} forecast intervals.`,
  );
  executions.push(weather.execution);

  const resources = await runAgent(
    "resource-intelligence",
    "Resource Intelligence Agent",
    taskId,
    `Check ${request.requirements.length} requested resource lines against available demo inventory.`,
    () => request.requirements.map((requirement) => {
      const item = demoResources.find((resource) => resource.id === requirement.resourceId);
      if (!item) throw new Error(`Unknown required resource: ${requirement.resourceId}.`);
      const available = availableQuantity(item);
      return { resourceId: item.id, name: item.name, required: requirement.quantity, available, shortage: Math.max(0, requirement.quantity - available) };
    }),
    (result) => `${result.filter((item) => item.shortage > 0).length} shortages across ${result.length} resource lines.`,
  );
  executions.push(resources.execution);

  const fleet = await runAgent(
    "fleet-monitoring",
    "Fleet Monitoring Agent",
    taskId,
    `Find an available vehicle with ${request.estimatedLoadKg} kg usable capacity.`,
    () => demoVehicles.filter((vehicle) =>
      vehicle.status === "AVAILABLE" &&
      vehicle.assignedOrderId === null &&
      vehicle.capacityKg - vehicle.currentLoadKg >= request.estimatedLoadKg,
    ).sort((a, b) => a.capacityKg - b.capacityKg),
    (result) => `${result.length} available vehicles meet the load requirement.`,
  );
  executions.push(fleet.execution);

  const route = await runAgent(
    "route-optimisation",
    "Route Optimisation Agent",
    taskId,
    `Calculate candidate routes to ${request.destinationNode}; ${closures.length} simulated road closure(s).`,
    () => {
      const vehicle = fleet.value?.[0];
      if (!vehicle) throw new Error("No suitable available vehicle was found.");
      return planRoutes(vehicle.locationNode, request.destinationNode, closures);
    },
    (result) => result.length ? `${result.length} graph-based candidate routes calculated; selected estimate ${result[0].minutes} minutes.` : "No route is available around the supplied closures.",
  );
  executions.push(route.execution);

  const shortageCount = resources.value?.filter((item) => item.shortage > 0).length ?? request.requirements.length;
  const delivery = await runAgent(
    "delivery-order-management",
    "Delivery and Order Management Agent",
    taskId,
    `Prepare but do not dispatch proposed order ${request.id}.`,
    () => {
      const vehicle = fleet.value?.[0];
      const selectedRoute = route.value?.[0];
      if (request.status !== "PENDING_APPROVAL") throw new Error(`Order ${request.id} is ${request.status}; only pending demo orders can be proposed.`);
      if (shortageCount > 0) throw new Error("Resource shortages must be resolved before a proposal can proceed.");
      if (!vehicle || !selectedRoute) throw new Error("A suitable vehicle and candidate route are required.");
      return { requestId: request.id, vehicleId: vehicle.id, route: selectedRoute, status: "PENDING_APPROVAL" as const };
    },
    (result) => `Proposal prepared for ${result.requestId}; approval required before any operational action.`,
  );
  executions.push(delivery.execution);

  const warnings = [
    ...(weather.execution.status === "FAILED" ? [`Weather Intelligence Agent failed: ${weather.execution.error ?? "no weather result was produced."}`] : []),
    ...(weather.value?.source === "FALLBACK" ? ["Live weather unavailable; route impact was not evaluated using current weather."] : []),
    ...(weather.value?.risk.level === "HIGH" ? ["Weather thresholds indicate elevated conditions; review manually."] : []),
    ...(resources.value?.filter((item) => item.shortage > 0).map((item) => `Shortage: ${item.name} requires ${item.shortage} additional units.`) ?? []),
    ...(closures.length ? [`${closures.length} road closure(s) are simulated graph inputs, not verified live closures.`] : []),
  ];
  const central = await runAgent(
    "central-coordination",
    "Central Coordination Agent",
    taskId,
    `Consolidate ${executions.length} specialised agent results for ${request.id}.`,
    () => {
      const allSubagentsSucceeded = executions.every((execution) => execution.status === "SUCCEEDED");
      const proposalReady = allSubagentsSucceeded && delivery.value !== null;
      return {
        status: proposalReady ? "REQUIRES_HUMAN_APPROVAL" as const : "BLOCKED" as const,
        vehicleId: delivery.value?.vehicleId ?? null,
        route: delivery.value?.route ?? null,
        warnings,
        dispatchAllowed: false as const,
      };
    },
    (result) => result.status === "BLOCKED"
      ? "Plan blocked; no dispatch or resource mutation was performed."
      : "Plan consolidated and awaiting human approval; no dispatch or resource mutation was performed.",
  );
  executions.push(central.execution);

  const finalPlan = central.value ?? {
    status: "BLOCKED" as const,
    vehicleId: null,
    route: null,
    warnings: [...warnings, central.execution.error ?? "Central coordination failed."],
    dispatchAllowed: false as const,
  };
  return {
    taskId,
    request,
    executions,
    plan: { ...finalPlan, requestId: request.id },
    source: "SIMULATED",
    persistence: "NOT_PERSISTED",
  };
}
