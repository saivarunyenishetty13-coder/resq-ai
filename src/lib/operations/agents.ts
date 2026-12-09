import { randomUUID } from "node:crypto";
import { demoIncidents, demoRequests, demoResources, demoVehicles } from "../demo-data.ts";
import { availableQuantity } from "./inventory.ts";
import { planRoutes } from "./route-planner.ts";
import type {
  AgentExecution,
  CoordinationSnapshot,
  EmergencyRequest,
  FleetVehicle,
  Incident,
  WeatherSnapshot,
} from "./types.ts";

interface AgentAssessment {
  summary: string;
  decision: string;
  reasoningSummary: string;
  output: Record<string, unknown>;
}

interface AgentResult<T> {
  value: T | null;
  execution: AgentExecution;
}

interface ResourceLineAssessment {
  resourceId: string;
  name: string;
  selectionReason: string;
  required: number;
  available: number;
  shortage: number;
}

interface ResourceAssessment {
  lines: ResourceLineAssessment[];
  shortages: number;
}

interface FleetCandidate {
  vehicle: FleetVehicle;
  availableCapacityKg: number;
}

interface FleetAssessment {
  candidates: FleetCandidate[];
  selected: FleetCandidate | null;
}

interface RouteAssessment {
  candidates: ReturnType<typeof planRoutes>;
  selected: ReturnType<typeof planRoutes>[number] | null;
}

interface DeliveryAssessment {
  status: "PROPOSED" | "BLOCKED";
  reason: string;
  selectedVehicle: FleetCandidate | null;
  selectedRoute: ReturnType<typeof planRoutes>[number] | null;
}

export interface CoordinationPlan {
  status: "REQUIRES_HUMAN_APPROVAL" | "BLOCKED";
  requestId: string;
  incident: Incident;
  vehicleId: string | null;
  route: ReturnType<typeof planRoutes>[number] | null;
  alternativeRoutes: ReturnType<typeof planRoutes>;
  weatherAssessment: {
    source: WeatherSnapshot["source"] | "UNAVAILABLE";
    riskLevel: WeatherSnapshot["risk"]["level"];
    explanation: string;
  };
  resourceAssessment: ResourceLineAssessment[];
  decision: string;
  reasoningSummary: string;
  warnings: string[];
  unresolvedRisks: string[];
  dispatchAllowed: false;
}

export interface CoordinationResult {
  taskId: string;
  request: EmergencyRequest;
  executions: AgentExecution[];
  plan: CoordinationPlan;
  source: "SIMULATED";
  persistence: "NOT_PERSISTED";
}

async function runAgent<T>(
  stage: AgentExecution["stage"],
  agentId: string,
  agentName: string,
  taskId: string,
  inputSummary: string,
  execute: () => T | Promise<T>,
  assess: (value: T) => AgentAssessment,
): Promise<AgentResult<T>> {
  const startedAt = new Date().toISOString();
  const executionId = randomUUID();
  try {
    const value = await execute();
    const assessment = assess(value);
    return {
      value,
      execution: {
        agentId,
        agentName,
        stage,
        executionId,
        taskId,
        inputSummary,
        decision: assessment.decision,
        reasoningSummary: assessment.reasoningSummary,
        output: assessment.output,
        outputSummary: assessment.summary,
        status: "SUCCEEDED",
        startedAt,
        completedAt: new Date().toISOString(),
      },
    };
  } catch {
    return {
      value: null,
      execution: {
        agentId,
        agentName,
        stage,
        executionId,
        taskId,
        inputSummary,
        decision: "No recommendation produced.",
        reasoningSummary: "The deterministic operation did not produce a usable result.",
        output: null,
        outputSummary: "No result produced.",
        status: "FAILED",
        startedAt,
        completedAt: new Date().toISOString(),
        error: "The agent could not complete its task.",
      },
    };
  }
}

function getRequest(requestId: string): EmergencyRequest {
  const request = demoRequests.find((item) => item.id === requestId);
  if (!request) throw new Error("The requested demo order was not found.");
  return request;
}

function getIncident(request: EmergencyRequest): Incident {
  const incident = demoIncidents.find((item) => item.id === request.incidentId);
  if (!incident) throw new Error("The demo order has no matching incident.");
  return incident;
}

export async function executeCoordination(
  requestId: string,
  weatherProvider: (location: string) => Promise<WeatherSnapshot>,
  closures: string[] = ["malkajgiri-secunderabad"],
  scenarioSnapshot?: CoordinationSnapshot,
): Promise<CoordinationResult> {
  const seedRequest = getRequest(requestId);
  const request = { ...seedRequest, status: scenarioSnapshot?.orderStatus ?? seedRequest.status };
  const incident = getIncident(request);
  const taskId = randomUUID();
  const executions: AgentExecution[] = [];
  const scenarioResources = scenarioSnapshot
    ? scenarioSnapshot.resources.map((item) => {
        const seed = demoResources.find((resource) => resource.id === item.id);
        if (!seed) throw new Error("The scenario snapshot contains an unknown resource.");
        return { ...seed, totalQuantity: item.totalQuantity, reservedQuantity: item.reservedQuantity };
      })
    : demoResources;
  const scenarioVehicles = scenarioSnapshot
    ? scenarioSnapshot.vehicles.map((item) => {
        const seed = demoVehicles.find((vehicle) => vehicle.id === item.id);
        if (!seed) throw new Error("The scenario snapshot contains an unknown vehicle.");
        return {
          ...seed,
          status: item.status,
          currentLoadKg: item.currentLoadKg,
          assignedOrderId: item.assignedOrderId,
          locationNode: item.locationNode,
          locationLabel: `${item.locationNode} · SIMULATED session snapshot`,
        };
      })
    : demoVehicles;

  const intake = await runAgent(
    "INTAKE",
    "central-coordination",
    "Central Coordination Agent",
    taskId,
    `Receive incident ${incident.id} and relief order ${request.id}.`,
    () => ({ incident, request }),
    ({ incident: receivedIncident, request: receivedRequest }) => ({
      summary: `${receivedIncident.severity} ${receivedIncident.category} incident accepted for assessment.`,
      decision: "Incident accepted; collect weather, supply, fleet, and route assessments before review.",
      reasoningSummary: `${receivedIncident.name} affects ${receivedIncident.populationAffected.toLocaleString()} people in the fictional scenario. Order ${receivedRequest.id} requests ${receivedRequest.estimatedLoadKg} kg for ${receivedRequest.destinationNode}.`,
      output: {
        incidentId: receivedIncident.id,
        incidentName: receivedIncident.name,
        severity: receivedIncident.severity,
        populationAffected: receivedIncident.populationAffected,
        affectedZones: receivedIncident.affectedZones,
        requestId: receivedRequest.id,
        orderStatus: receivedRequest.status,
        destinationNode: receivedRequest.destinationNode,
        estimatedLoadKg: receivedRequest.estimatedLoadKg,
      },
    }),
  );
  executions.push(intake.execution);

  const weather = await runAgent(
    "ANALYSIS",
    "weather-intelligence",
    "Weather Intelligence Agent",
    taskId,
    `Fetch structured current conditions and forecast for Hyderabad; incident ${incident.id}.`,
    () => weatherProvider("hyderabad"),
    (result) => ({
      summary: `${result.source} weather; advisory risk ${result.risk.level}; ${result.forecast.length} forecast intervals.`,
      decision: result.risk.level === "UNKNOWN"
        ? "Weather risk is unknown; require human review."
        : `Weather advisory risk is ${result.risk.level}.`,
      reasoningSummary: result.risk.explanation,
      output: {
        source: result.source,
        location: result.location,
        observedAt: result.observedAt,
        refreshedAt: result.refreshedAt,
        current: result.current,
        risk: result.risk,
        forecast: result.forecast,
      },
    }),
  );
  executions.push(weather.execution);

  const resources = await runAgent(
    "ANALYSIS",
    "resource-intelligence",
    "Resource Intelligence Agent",
    taskId,
    `Compare ${request.requirements.length} requested supply lines with available fictional inventory.`,
    (): ResourceAssessment => {
      const lines = request.requirements.map((requirement) => {
        const item = scenarioResources.find((resource) => resource.id === requirement.resourceId);
        if (!item) throw new Error("A requested demo resource is missing.");
        const available = availableQuantity(item);
        return {
          resourceId: item.id,
          name: item.name,
          selectionReason: `Requested by order ${request.id} for this incident; compare the required quantity with available demo stock.`,
          required: requirement.quantity,
          available,
          shortage: Math.max(0, requirement.quantity - available),
        };
      });
      return { lines, shortages: lines.filter((item) => item.shortage > 0).length };
    },
    (result) => ({
      summary: `${result.shortages} shortages across ${result.lines.length} requested supply lines.`,
      decision: result.shortages === 0 ? "All requested supplies are available in the demo stock snapshot." : "Shortages detected; the relief proposal must be blocked.",
      reasoningSummary: result.lines.map((line) => `${line.name}: ${line.selectionReason} ${line.available} available, ${line.required} required.`).join(" "),
      output: { lines: result.lines, shortages: result.shortages },
    }),
  );
  executions.push(resources.execution);

  const fleet = await runAgent(
    "ANALYSIS",
    "fleet-monitoring",
    "Fleet Monitoring Agent",
    taskId,
    `Find an available, unassigned demo vehicle able to carry ${request.estimatedLoadKg} kg.`,
    (): FleetAssessment => {
      const candidates = scenarioVehicles
        .filter((vehicle) => vehicle.status === "AVAILABLE" && vehicle.assignedOrderId === null)
        .map((vehicle) => ({ vehicle, availableCapacityKg: vehicle.capacityKg - vehicle.currentLoadKg }))
        .filter((candidate) => candidate.availableCapacityKg >= request.estimatedLoadKg)
        .sort((left, right) => left.availableCapacityKg - right.availableCapacityKg);
      return { candidates, selected: candidates[0] ?? null };
    },
    (result) => ({
      summary: result.selected
        ? `${result.candidates.length} vehicles qualify; selected ${result.selected.vehicle.id}.`
        : "No available vehicle meets the required load capacity.",
      decision: result.selected
        ? `Select ${result.selected.vehicle.id} as the smallest-capacity eligible vehicle.`
        : "No vehicle can safely satisfy the stated capacity constraint.",
      reasoningSummary: result.selected
        ? `${result.selected.availableCapacityKg} kg is available on ${result.selected.vehicle.id}; choosing the least-capacity eligible option preserves larger vehicles for heavier loads. Location is fictional, not GPS.`
        : `No unassigned available vehicle has ${request.estimatedLoadKg} kg capacity in the seed fleet.`,
      output: {
        candidates: result.candidates.map(({ vehicle, availableCapacityKg }) => ({
          vehicleId: vehicle.id,
          type: vehicle.type,
          capacityKg: vehicle.capacityKg,
          currentLoadKg: vehicle.currentLoadKg,
          availableCapacityKg,
          locationNode: vehicle.locationNode,
        })),
        selectedVehicleId: result.selected?.vehicle.id ?? null,
      },
    }),
  );
  executions.push(fleet.execution);

  const route = await runAgent(
    "ANALYSIS",
    "route-optimisation",
    "Route Optimisation Agent",
    taskId,
    `Calculate candidate paths to ${request.destinationNode}; exclude ${closures.length} simulated road closure(s).`,
    (): RouteAssessment => {
      const vehicle = fleet.value?.selected?.vehicle;
      const candidates = vehicle ? planRoutes(vehicle.locationNode, request.destinationNode, closures) : [];
      return { candidates, selected: candidates[0] ?? null };
    },
    (result) => ({
      summary: result.selected
        ? `${result.candidates.length} candidates; selected ${result.selected.minutes}-minute estimated route.`
        : "No candidate route can be calculated from an eligible vehicle.",
      decision: result.selected
        ? "Select the fastest candidate in the illustrative graph after excluding the represented closures."
        : "No route recommendation is available.",
      reasoningSummary: result.selected
        ? `The selected route takes ${result.selected.minutes} estimated minutes across ${result.selected.distanceKm} km. Weather risk ${weather.value?.risk.level ?? "UNKNOWN"} is advisory only and does not change graph weights. Closures and road safety are not verified live.`
        : "Route calculation needs an eligible fleet vehicle; no road-safety conclusion can be made.",
      output: {
        selected: result.selected,
        alternatives: result.candidates.slice(1),
        simulatedClosures: closures,
        weatherRisk: weather.value?.risk.level ?? "UNKNOWN",
        safetyVerified: false,
      },
    }),
  );
  executions.push(route.execution);

  const delivery = await runAgent(
    "ANALYSIS",
    "delivery-order-management",
    "Delivery and Order Management Agent",
    taskId,
    `Validate order ${request.id}, supply availability, vehicle fit, route, and approval prerequisites.`,
    (): DeliveryAssessment => {
      const selectedVehicle = fleet.value?.selected ?? null;
      const selectedRoute = route.value?.selected ?? null;
      const reason = request.status !== "PENDING_APPROVAL"
        ? `Order is ${request.status}; only pending orders can be proposed.`
        : !resources.value || resources.value.shortages > 0
          ? "Requested supplies are insufficient."
          : !selectedVehicle
            ? "No suitable available vehicle was found."
            : !selectedRoute
              ? "No route candidate was found."
              : "";
      return {
        status: reason ? "BLOCKED" as const : "PROPOSED" as const,
        reason,
        selectedVehicle,
        selectedRoute,
      };
    },
    (result) => ({
      summary: result.status === "PROPOSED"
        ? `Review-only proposal prepared for ${request.id}.`
        : `Proposal blocked: ${result.reason}`,
      decision: result.status === "PROPOSED"
        ? "Present the proposed allocation for simulated human review; do not dispatch."
        : "Do not present this as an approvable plan.",
      reasoningSummary: result.status === "PROPOSED"
        ? "Supply, vehicle capacity, and route prerequisites passed. A human review step is still required before any simulated lifecycle action."
        : result.reason,
      output: {
        status: result.status,
        requestId: request.id,
        resourceLines: resources.value?.lines ?? [],
        vehicleId: result.selectedVehicle?.vehicle.id ?? null,
        route: result.selectedRoute,
        requiresHumanApproval: result.status === "PROPOSED",
        dispatchAllowed: false,
      },
    }),
  );
  executions.push(delivery.execution);

  const warnings = [
    ...(weather.execution.status === "FAILED" ? ["Weather Intelligence Agent failed; conditions are unavailable."] : []),
    ...(weather.value?.source === "FALLBACK" ? ["Live weather unavailable; weather-dependent route impacts were not evaluated."] : []),
    ...(weather.value && weather.value.risk.level !== "LOW" ? [`Weather advisory risk is ${weather.value.risk.level}; manual review is required.`] : []),
    ...(resources.value?.lines.filter((item) => item.shortage > 0).map((item) => `Shortage: ${item.name} requires ${item.shortage} additional units.`) ?? []),
    ...(!fleet.value?.selected ? ["No eligible vehicle is available in the demo fleet."] : []),
    ...(!route.value?.selected ? ["No route candidate is available."] : []),
    ...(closures.length ? [`${closures.length} road closure(s) are simulated graph inputs, not verified live closures.`] : []),
    "Road hazards are not supplied by a live feed; the selected route is not verified safe.",
  ];
  const unresolvedRisks = [
    ...(weather.value?.source !== "LIVE" ? ["Current live weather is unavailable or unverified."] : []),
    ...(weather.value && weather.value.risk.level !== "LOW" ? [`Weather advisory risk remains ${weather.value.risk.level}.`] : []),
    "Road closure and hazard inputs are simulated; no route is safety-verified.",
  ];

  const central = await runAgent(
    "SYNTHESIS",
    "central-coordination",
    "Central Coordination Agent",
    taskId,
    `Synthesize ${executions.length} preceding intake and specialist assessments for ${request.id}.`,
    () => {
      const precedingAgentsSucceeded = executions.every((execution) => execution.status === "SUCCEEDED");
      const proposalReady = precedingAgentsSucceeded && delivery.value?.status === "PROPOSED";
      const plan: CoordinationPlan = {
        status: proposalReady ? "REQUIRES_HUMAN_APPROVAL" : "BLOCKED",
        requestId: request.id,
        incident,
        vehicleId: fleet.value?.selected?.vehicle.id ?? null,
        route: route.value?.selected ?? null,
        alternativeRoutes: route.value?.candidates.slice(1) ?? [],
        weatherAssessment: {
          source: weather.value?.source ?? "UNAVAILABLE",
          riskLevel: weather.value?.risk.level ?? "UNKNOWN",
          explanation: weather.value?.risk.explanation ?? "Weather assessment did not produce a result.",
        },
        resourceAssessment: resources.value?.lines ?? [],
        decision: proposalReady
          ? "Present the coordinated proposal for simulated human approval."
          : "Block the proposal until failed prerequisites or agent errors are resolved.",
        reasoningSummary: proposalReady
          ? `All requested supplies are available; ${fleet.value?.selected?.vehicle.id} meets the ${request.estimatedLoadKg} kg load; a graph route exists. Weather and road safety remain advisory/unverified.`
          : delivery.value?.reason || "One or more specialist assessments failed.",
        warnings,
        unresolvedRisks,
        dispatchAllowed: false,
      };
      return plan;
    },
    (plan) => ({
      summary: plan.status === "BLOCKED"
        ? "Plan blocked after combining incident, weather, resource, fleet, route, and delivery outputs."
        : "Plan consolidated and awaiting simulated human approval; dispatch remains disabled.",
      decision: plan.decision,
      reasoningSummary: plan.reasoningSummary,
      output: {
        incidentId: plan.incident.id,
        weatherAssessment: plan.weatherAssessment,
        resourceAssessment: plan.resourceAssessment,
        selectedVehicleId: plan.vehicleId,
        selectedRoute: plan.route,
        alternativeRoutes: plan.alternativeRoutes,
        unresolvedRisks: plan.unresolvedRisks,
        approvalRequired: plan.status === "REQUIRES_HUMAN_APPROVAL",
        dispatchAllowed: false,
      },
    }),
  );
  executions.push(central.execution);

  const plan = central.value ?? {
    status: "BLOCKED" as const,
    requestId: request.id,
    incident,
    vehicleId: null,
    route: null,
    alternativeRoutes: [],
    weatherAssessment: {
      source: "UNAVAILABLE" as const,
      riskLevel: "UNKNOWN" as const,
      explanation: "The weather assessment did not produce a result.",
    },
    resourceAssessment: [],
    decision: "No review recommendation was produced.",
    reasoningSummary: "Central coordination failed; no plan may proceed.",
    warnings: [...warnings, central.execution.error ?? "Central coordination failed."],
    unresolvedRisks,
    dispatchAllowed: false as const,
  };

  return {
    taskId,
    request,
    executions,
    plan,
    source: "SIMULATED",
    persistence: "NOT_PERSISTED",
  };
}
