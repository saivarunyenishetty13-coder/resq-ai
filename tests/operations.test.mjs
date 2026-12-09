import test from "node:test";
import assert from "node:assert/strict";
import { calculateMetrics, demoResources } from "../src/lib/demo-data.ts";
import { availableQuantity, reserveResources } from "../src/lib/operations/inventory.ts";
import { assignVehicle, canApproveOrder, transitionOrder } from "../src/lib/operations/orders.ts";
import { planRoutes } from "../src/lib/operations/route-planner.ts";
import { executeCoordination } from "../src/lib/operations/agents.ts";
import { applyDemoWorkflowAction, createDemoWorkflowState } from "../src/lib/operations/demo-workflow.ts";
import { getWeatherSnapshot, scoreWeatherRisk } from "../src/lib/operations/weather.ts";
import { ApiInputError, parseCoordinationRequest, parseRouteRequest, readJsonBody } from "../src/lib/operations/api-input.ts";

function coordinationSnapshot(state, orderId = "ORD-142") {
  return {
    orderStatus: state.orders.find((order) => order.id === orderId).status,
    resources: state.resources.map(({ id, totalQuantity, reservedQuantity }) => ({ id, totalQuantity, reservedQuantity })),
    vehicles: state.vehicles.map(({ id, status, currentLoadKg, assignedOrderId, locationNode }) => ({
      id,
      status,
      currentLoadKg,
      assignedOrderId,
      locationNode,
    })),
  };
}

test("available inventory is total minus reserved and rejects invalid quantities", () => {
  const resource = { totalQuantity: 100, reservedQuantity: 25 };
  assert.equal(availableQuantity(resource), 75);
  assert.throws(() => availableQuantity({ totalQuantity: 10, reservedQuantity: 11 }), /between zero and total/);
  assert.throws(() => availableQuantity({ totalQuantity: -1, reservedQuantity: 0 }), /non-negative/);
});

test("reservations are validated atomically and reject duplicate or over-allocation", () => {
  const inventory = [{ ...demoResources[0], totalQuantity: 100, reservedQuantity: 80 }];
  const reservation = reserveResources(inventory, [{ resourceId: "water", quantity: 20 }], [], "res-1");
  assert.equal(reservation[0].reservedQuantity, 100);
  assert.equal(inventory[0].reservedQuantity, 80);
  assert.throws(() => reserveResources(inventory, [{ resourceId: "water", quantity: 21 }], [], "res-2"), /Insufficient/);
  assert.throws(() => reserveResources(inventory, [{ resourceId: "water", quantity: 1 }], ["res-1"], "res-1"), /already exists/);
  assert.throws(() => reserveResources(inventory, [{ resourceId: "water", quantity: -1 }], [], "res-3"), /positive whole numbers/);
  assert.throws(() => reserveResources(inventory, [
    { resourceId: "water", quantity: Number.MAX_SAFE_INTEGER },
    { resourceId: "water", quantity: 1 },
  ], [], "res-4"), /too large/);
});

test("API parsers accept only known routes, orders, closures, and fields", () => {
  assert.deepEqual(parseRouteRequest({ origin: "malkajgiri", destination: "secunderabad", closures: ["malkajgiri-secunderabad"] }), {
    origin: "malkajgiri",
    destination: "secunderabad",
    closures: ["malkajgiri-secunderabad"],
  });
  assert.deepEqual(parseCoordinationRequest({ requestId: "ORD-142" }), {
    requestId: "ORD-142",
    closures: ["malkajgiri-secunderabad"],
  });
  const scenario = coordinationSnapshot(createDemoWorkflowState());
  assert.deepEqual(parseCoordinationRequest({ requestId: "ORD-142", scenario }).scenario, scenario);
  assert.throws(() => parseRouteRequest([]), ApiInputError);
  assert.throws(() => parseRouteRequest({ origin: "unknown", destination: "secunderabad" }), /known route node/);
  assert.throws(() => parseRouteRequest({ origin: "malkajgiri", destination: "secunderabad", closures: ["not-a-road"] }), /known road IDs/);
  assert.throws(() => parseRouteRequest({ origin: "malkajgiri", destination: "secunderabad", extra: true }), /unsupported fields/);
  assert.throws(() => parseCoordinationRequest({ requestId: "ORD-999" }), /known demo order/);
  assert.throws(() => parseCoordinationRequest({ requestId: "ORD-142", closures: ["malkajgiri-secunderabad", "malkajgiri-secunderabad"] }), /unique/);
  assert.throws(() => parseCoordinationRequest({
    requestId: "ORD-142",
    scenario: { ...scenario, resources: scenario.resources.slice(1) },
  }), /every known resource/);
  assert.throws(() => parseCoordinationRequest({
    requestId: "ORD-142",
    scenario: {
      ...scenario,
      resources: scenario.resources.map((resource, index) => index === 0
        ? { ...resource, totalQuantity: Number.MAX_SAFE_INTEGER }
        : resource),
    },
  }), /invalid resource quantities/);
  assert.throws(() => parseCoordinationRequest({
    requestId: "ORD-142",
    scenario: {
      ...scenario,
      vehicles: scenario.vehicles.map((vehicle) => vehicle.id === "VH-021"
        ? { ...vehicle, status: "IN_TRANSIT", assignedOrderId: null }
        : vehicle),
    },
  }), /invalid vehicle details|status conflicts/);
});

test("JSON request reader validates content type, syntax, and streamed size", async () => {
  const jsonRequest = (body, headers = {}) => new Request("https://resq.test/api/routes", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
  assert.deepEqual(await readJsonBody(jsonRequest('{"ok":true}')), { ok: true });
  await assert.rejects(readJsonBody(new Request("https://resq.test/api/routes", { method: "POST", body: "{}" })), /Content-Type/);
  await assert.rejects(readJsonBody(jsonRequest("{")), /valid JSON/);
  await assert.rejects(readJsonBody(jsonRequest("{}", { "content-length": "9000" })), (error) => error instanceof ApiInputError && error.status === 413);
  const oversized = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(" ".repeat(8193)));
      controller.close();
    },
  });
  const streamedRequest = new Request("https://resq.test/api/routes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: oversized,
    duplex: "half",
  });
  await assert.rejects(readJsonBody(streamedRequest), (error) => error instanceof ApiInputError && error.status === 413);
});

test("demo workflow simulates review, stock reservation, fleet assignment, and delivery in memory", () => {
  const initial = createDemoWorkflowState();
  const approved = applyDemoWorkflowAction(initial, "ORD-142", "APPROVE", "2026-12-09T10:00:00.000Z");
  assert.equal(initial.orders.find((order) => order.id === "ORD-142")?.status, "PENDING_APPROVAL");
  assert.equal(approved.orders.find((order) => order.id === "ORD-142")?.status, "APPROVED");
  assert.equal(approved.events[0].actor, "DEMO_REVIEWER");
  assert.equal(approved.events[0].source, "SIMULATED");

  const reserved = applyDemoWorkflowAction(approved, "ORD-142", "RESERVE", "2026-12-09T10:01:00.000Z");
  assert.equal(reserved.orders.find((order) => order.id === "ORD-142")?.status, "RESERVED");
  assert.equal(reserved.resources.find((resource) => resource.id === "water")?.reservedQuantity, 2400);
  const assigned = applyDemoWorkflowAction(reserved, "ORD-142", "ASSIGN_VEHICLE", "2026-12-09T10:02:00.000Z");
  assert.equal(assigned.vehicles.find((vehicle) => vehicle.id === "VH-021")?.assignedOrderId, "ORD-142");
  assert.equal(assigned.deliveryVehicleIds["ORD-142"], "VH-021");
  const departed = applyDemoWorkflowAction(assigned, "ORD-142", "SIMULATE_DEPARTURE", "2026-12-09T10:03:00.000Z");
  assert.equal(departed.orders.find((order) => order.id === "ORD-142")?.status, "IN_TRANSIT");
  assert.equal(departed.deliveryProgress["ORD-142"], 0);
  const transitMetrics = calculateMetrics({ requests: departed.orders, vehicles: departed.vehicles, resources: departed.resources });
  assert.equal(transitMetrics.pendingApprovals, 0);
  assert.equal(transitMetrics.inTransitVehicles, 2);
  assert.equal(transitMetrics.availableVehicles, 1);

  let delivered = departed;
  for (let step = 1; step <= 4; step++) {
    delivered = applyDemoWorkflowAction(delivered, "ORD-142", "ADVANCE_DELIVERY", `2026-12-09T10:0${step + 3}:00.000Z`);
    assert.equal(delivered.deliveryProgress["ORD-142"], step * 25);
  }
  assert.equal(delivered.orders.find((order) => order.id === "ORD-142")?.status, "DELIVERED");
  assert.equal(delivered.resources.find((resource) => resource.id === "water")?.totalQuantity, 10440);
  assert.equal(delivered.resources.find((resource) => resource.id === "water")?.reservedQuantity, 0);
  assert.equal(delivered.vehicles.find((vehicle) => vehicle.id === "VH-021")?.status, "AVAILABLE");
  assert.equal(delivered.deliveryVehicleIds["ORD-142"], "VH-021");
  assert.equal(delivered.events.length, 8);
  const deliveredMetrics = calculateMetrics({ requests: delivered.orders, vehicles: delivered.vehicles, resources: delivered.resources });
  assert.equal(deliveredMetrics.openRequests, 2);
  assert.equal(deliveredMetrics.availableVehicles, 2);
  assert.equal(deliveredMetrics.resources.find((resource) => resource.id === "water")?.availableQuantity, 10440);
  assert.throws(() => applyDemoWorkflowAction(delivered, "ORD-142", "ADVANCE_DELIVERY"), /already complete/);
});

test("demo workflow blocks invalid transitions, shortages, and insufficient vehicle capacity", () => {
  const initial = createDemoWorkflowState();
  const rejected = applyDemoWorkflowAction(initial, "ORD-142", "REJECT");
  assert.throws(() => applyDemoWorkflowAction(rejected, "ORD-142", "RESERVE"), /Invalid order transition/);
  assert.throws(() => applyDemoWorkflowAction(initial, "ORD-142", "ASSIGN_VEHICLE"), /only be assigned/);
  assert.throws(() => applyDemoWorkflowAction(initial, "ORD-142", "SIMULATE_DEPARTURE"), /Assign an available demo vehicle/);

  const approved = applyDemoWorkflowAction(initial, "ORD-142", "APPROVE");
  const noStock = {
    ...approved,
    resources: approved.resources.map((resource) => resource.id === "water"
      ? { ...resource, totalQuantity: resource.reservedQuantity }
      : resource),
  };
  assert.throws(() => applyDemoWorkflowAction(noStock, "ORD-142", "RESERVE"), /Insufficient available stock/);
  assert.equal(noStock.orders.find((order) => order.id === "ORD-142")?.status, "APPROVED");

  const reserved = applyDemoWorkflowAction(approved, "ORD-142", "RESERVE");
  assert.throws(() => applyDemoWorkflowAction(reserved, "ORD-142", "SIMULATE_DEPARTURE"), /Assign an available demo vehicle/);
  const noCapacity = {
    ...reserved,
    vehicles: reserved.vehicles.map((vehicle) => vehicle.status === "AVAILABLE"
      ? { ...vehicle, capacityKg: 100, currentLoadKg: 0 }
      : vehicle),
  };
  assert.throws(() => applyDemoWorkflowAction(noCapacity, "ORD-142", "ASSIGN_VEHICLE"), /No available demo vehicle/);
});

test("demo workflow does not allocate an assigned vehicle to a second order", () => {
  let state = createDemoWorkflowState();
  state = applyDemoWorkflowAction(state, "ORD-142", "APPROVE");
  state = applyDemoWorkflowAction(state, "ORD-142", "RESERVE");
  state = applyDemoWorkflowAction(state, "ORD-142", "ASSIGN_VEHICLE");

  assert.equal(state.vehicles.find((vehicle) => vehicle.id === "VH-021")?.assignedOrderId, "ORD-142");
  assert.throws(() => applyDemoWorkflowAction(state, "ORD-140", "ASSIGN_VEHICLE"), /No available demo vehicle/);
  assert.equal(state.vehicles.find((vehicle) => vehicle.id === "VH-021")?.assignedOrderId, "ORD-142");
});

test("order lifecycle requires authorised approval before reservation and dispatch", () => {
  assert.equal(canApproveOrder("REVIEWER"), true);
  assert.equal(canApproveOrder("VIEWER"), false);
  assert.throws(() => transitionOrder("PENDING_APPROVAL", "APPROVED", "VIEWER"), /not authorised/);
  assert.throws(() => transitionOrder("APPROVED", "DISPATCHED", "ADMINISTRATOR"), /requires an approved order with reserved resources/);
  assert.equal(transitionOrder("PENDING_APPROVAL", "APPROVED", "ADMINISTRATOR"), "APPROVED");
  assert.equal(transitionOrder("RESERVED", "DISPATCHED", "ADMINISTRATOR"), "DISPATCHED");
  assert.throws(() => transitionOrder("REJECTED", "APPROVED", "ADMINISTRATOR"), /Invalid order transition/);
  assert.throws(() => transitionOrder("APPROVED", "RESERVED", "VIEWER"), /not authorised/);
  assert.throws(() => transitionOrder("IN_TRANSIT", "DELIVERED", "OPERATIONS_MANAGER"), /completion requires/);
  assert.equal(transitionOrder("IN_TRANSIT", "DELIVERED", "OPERATIONS_MANAGER", { deliveryEventRecorded: true }), "DELIVERED");
  assert.throws(() => transitionOrder("IN_TRANSIT", "CANCELLED", "OPERATIONS_MANAGER", { justification: "unsafe" }), /administrator and a recorded justification/);
  assert.equal(transitionOrder("IN_TRANSIT", "CANCELLED", "ADMINISTRATOR", { justification: "Route blocked" }), "CANCELLED");
});

test("vehicle assignment checks status, conflicting assignments, and capacity", () => {
  const available = { capacityKg: 2000, currentLoadKg: 100, status: "AVAILABLE", assignedOrderId: null };
  assert.equal(assignVehicle("RESERVED", 1500, available, "order-1"), undefined);
  assert.throws(() => assignVehicle("PENDING_APPROVAL", 100, available, "order-1"), /reserved, approved/);
  assert.throws(() => assignVehicle("RESERVED", 2000, available, "order-1"), /capacity/);
  assert.throws(() => assignVehicle("RESERVED", 200, { ...available, status: "IN_TRANSIT" }, "order-1"), /not available/);
  assert.throws(() => assignVehicle("RESERVED", 200, { ...available, assignedOrderId: "order-2" }, "order-1"), /already assigned/);
});

test("route planner excludes blocked roads and returns alternatives from its graph", () => {
  const open = planRoutes("malkajgiri", "secunderabad");
  const blocked = planRoutes("malkajgiri", "secunderabad", ["malkajgiri-secunderabad"]);
  assert.ok(open.length > 0);
  assert.ok(blocked.length > 0);
  assert.ok(blocked.every((route) => !route.edges.includes("malkajgiri-secunderabad")));
  assert.ok(blocked[0].minutes >= open[0].minutes);
  assert.equal(blocked[0].source, "SIMULATED");
  assert.throws(() => planRoutes("unknown", "secunderabad"), /Unknown route/);
  assert.throws(() => planRoutes("malkajgiri", "secunderabad", ["not-a-road"]), /Unknown road closure/);
});

test("dashboard metrics consistently derive from shared records", () => {
  const metrics = calculateMetrics();
  assert.equal(metrics.activeIncidents, 3);
  assert.equal(metrics.affectedPopulation, 18400);
  assert.equal(metrics.openRequests, 3);
  assert.equal(metrics.pendingApprovals, 1);
  assert.equal(metrics.availableVehicles, 2);
  assert.equal(metrics.totalVehicles, 4);
  assert.equal(metrics.resources[0].availableQuantity, metrics.resources[0].totalQuantity - metrics.resources[0].reservedQuantity);
  assert.equal(metrics.resources.find((resource) => resource.id === "food").reservedQuantity, 1200);
  assert.equal(metrics.resources.find((resource) => resource.id === "first-aid").deliveredQuantity, 80);
});

test("weather risk is threshold-derived and missing observations stay unknown", () => {
  assert.equal(scoreWeatherRisk(0, 0).level, "LOW");
  assert.equal(scoreWeatherRisk(6, 0).level, "MODERATE");
  assert.equal(scoreWeatherRisk(0, 61).level, "HIGH");
  assert.equal(scoreWeatherRisk(null, null).level, "UNKNOWN");
});

test("weather service labels successful and failed upstream responses honestly", async () => {
  const livePayload = {
    current: { time: "2026-12-09T12:00", temperature_2m: 28, relative_humidity_2m: 61, precipitation: 0.4, weather_code: 2, wind_speed_10m: 12 },
    hourly: { time: ["2026-12-09T12:00", "2026-12-09T13:00"], precipitation: [0.4, 1], wind_speed_10m: [12, 14] },
  };
  const live = await getWeatherSnapshot("hyderabad", async () => new Response(JSON.stringify(livePayload), { status: 200 }));
  assert.equal(live.source, "LIVE");
  assert.equal(live.current.temperatureC, 28);
  assert.equal(live.forecast.length, 2);
  const fallback = await getWeatherSnapshot("hyderabad", async () => new Response("unavailable", { status: 503 }));
  assert.equal(fallback.source, "FALLBACK");
  assert.equal(fallback.current.temperatureC, null);
  assert.equal(fallback.risk.level, "UNKNOWN");
});

test("weather request cancellation is forwarded to the upstream request", async () => {
  const controller = new AbortController();
  controller.abort();
  let upstreamSignal;
  const result = await getWeatherSnapshot("hyderabad", async (_input, init) => {
    upstreamSignal = init?.signal;
    throw new DOMException("Request aborted", "AbortError");
  }, controller.signal);
  assert.equal(upstreamSignal?.aborted, true);
  assert.equal(result.source, "FALLBACK");
  assert.equal(result.current.temperatureC, null);
});

test("coordination runs incident intake, five specialists, and central synthesis without dispatch", async () => {
  const weather = {
    location: { id: "hyderabad", name: "Hyderabad", latitude: 17.385, longitude: 78.4867 },
    source: "FALLBACK",
    observedAt: null,
    refreshedAt: new Date().toISOString(),
    available: false,
    current: { temperatureC: null, precipitationMm: null, windSpeedKmh: null, humidityPercent: null, weatherCode: null, conditions: "Unavailable" },
    forecast: [],
    risk: { level: "UNKNOWN", explanation: "Not available" },
  };
  const result = await executeCoordination("ORD-142", async () => weather);
  assert.equal(result.executions.length, 7);
  assert.ok(result.executions.every((execution) => execution.status === "SUCCEEDED"));
  assert.ok(result.executions.every((execution) =>
    execution.executionId &&
    execution.decision &&
    execution.reasoningSummary &&
    execution.startedAt &&
    execution.completedAt &&
    execution.output !== null,
  ));
  assert.equal(result.plan.dispatchAllowed, false);
  assert.equal(result.plan.status, "REQUIRES_HUMAN_APPROVAL");
  assert.equal(result.persistence, "NOT_PERSISTED");
  assert.deepEqual(result.executions.map((execution) => execution.agentId), [
    "central-coordination",
    "weather-intelligence",
    "resource-intelligence",
    "fleet-monitoring",
    "route-optimisation",
    "delivery-order-management",
    "central-coordination",
  ]);
  assert.equal(result.executions[0].stage, "INTAKE");
  assert.equal(result.executions[6].stage, "SYNTHESIS");
  assert.equal(result.plan.incident.id, "INC-0042");
  assert.equal(result.plan.resourceAssessment.find((line) => line.resourceId === "water")?.shortage, 0);
  assert.equal(result.plan.vehicleId, "VH-021");
  assert.ok(result.plan.alternativeRoutes.length > 0);
  assert.ok(result.plan.unresolvedRisks.some((risk) => risk.includes("no route is safety-verified")));
  assert.equal(result.plan.decision, "Present the coordinated proposal for simulated human approval.");
  assert.ok(result.plan.warnings.some((warning) => warning.includes("Live weather unavailable")));
  assert.ok(result.plan.route.edges.includes("malkajgiri-secunderabad") === false);
});

test("coordination blocks invalid orders and does not expose failed-agent internals", async () => {
  const weather = await getWeatherSnapshot("hyderabad", async () => new Response("unavailable", { status: 503 }));
  const result = await executeCoordination("ORD-140", async () => weather);
  assert.equal(result.executions.length, 7);
  assert.equal(result.executions.find((execution) => execution.agentId === "delivery-order-management")?.status, "SUCCEEDED");
  assert.match(result.executions.find((execution) => execution.agentId === "delivery-order-management")?.decision, /Do not present/);
  assert.equal(result.plan.status, "BLOCKED");
  assert.equal(result.plan.dispatchAllowed, false);

  const failedWeather = await executeCoordination("ORD-142", async () => {
    throw new Error("weather feed failed");
  });
  const failedWeatherExecution = failedWeather.executions.find((execution) => execution.agentId === "weather-intelligence");
  assert.equal(failedWeatherExecution?.status, "FAILED");
  assert.equal(failedWeather.plan.status, "BLOCKED");
  assert.ok(failedWeatherExecution?.error);
  assert.ok(!JSON.stringify(failedWeather).includes("weather feed failed"));
  assert.equal(failedWeather.plan.dispatchAllowed, false);
});

test("coordination consumes session inventory, fleet, and order state before proposing", async () => {
  const weather = await getWeatherSnapshot("hyderabad", async () => new Response("unavailable", { status: 503 }));
  const initial = createDemoWorkflowState();
  const shortStock = {
    ...initial,
    resources: initial.resources.map((resource) => resource.id === "water"
      ? { ...resource, totalQuantity: 100, reservedQuantity: 0 }
      : resource),
  };
  const shortagePlan = await executeCoordination(
    "ORD-142",
    async () => weather,
    ["malkajgiri-secunderabad"],
    coordinationSnapshot(shortStock),
  );
  assert.equal(shortagePlan.plan.status, "BLOCKED");
  assert.equal(shortagePlan.plan.resourceAssessment.find((line) => line.resourceId === "water")?.shortage, 2300);
  assert.equal(shortagePlan.plan.dispatchAllowed, false);

  const rejected = {
    ...initial,
    orders: initial.orders.map((order) => order.id === "ORD-142" ? { ...order, status: "REJECTED" } : order),
  };
  const rejectedPlan = await executeCoordination(
    "ORD-142",
    async () => weather,
    ["malkajgiri-secunderabad"],
    coordinationSnapshot(rejected),
  );
  assert.equal(rejectedPlan.request.status, "REJECTED");
  assert.equal(rejectedPlan.plan.status, "BLOCKED");
  assert.match(rejectedPlan.plan.reasoningSummary, /Order is REJECTED/);
});

test("coordinated proposal remains approval-gated throughout the simulated delivery lifecycle", async () => {
  const weather = await getWeatherSnapshot("hyderabad", async () => new Response("unavailable", { status: 503 }));
  let state = createDemoWorkflowState();
  const proposal = await executeCoordination(
    "ORD-142",
    async () => weather,
    ["malkajgiri-secunderabad"],
    coordinationSnapshot(state),
  );
  assert.equal(proposal.plan.status, "REQUIRES_HUMAN_APPROVAL");
  assert.equal(proposal.plan.dispatchAllowed, false);

  state = applyDemoWorkflowAction(state, "ORD-142", "APPROVE");
  state = applyDemoWorkflowAction(state, "ORD-142", "RESERVE");
  state = applyDemoWorkflowAction(state, "ORD-142", "ASSIGN_VEHICLE");
  state = applyDemoWorkflowAction(state, "ORD-142", "SIMULATE_DEPARTURE");
  const inTransitPlan = await executeCoordination(
    "ORD-142",
    async () => weather,
    ["malkajgiri-secunderabad"],
    coordinationSnapshot(state),
  );
  assert.equal(inTransitPlan.plan.status, "BLOCKED");
  assert.equal(inTransitPlan.plan.dispatchAllowed, false);

  for (let step = 0; step < 4; step++) {
    state = applyDemoWorkflowAction(state, "ORD-142", "ADVANCE_DELIVERY");
  }
  assert.equal(state.orders.find((order) => order.id === "ORD-142")?.status, "DELIVERED");
  assert.equal(state.vehicles.find((vehicle) => vehicle.id === "VH-021")?.status, "AVAILABLE");
  assert.equal(state.resources.find((resource) => resource.id === "water")?.reservedQuantity, 0);
});
