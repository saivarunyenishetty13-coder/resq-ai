import { demoRequests, demoResources, demoVehicles } from "../demo-data.ts";
import { demoRoads } from "./route-planner.ts";
import type { CoordinationSnapshot, FleetVehicle, OrderStatus } from "./types.ts";

const MAX_JSON_BODY_BYTES = 8 * 1024;
const routeNodes = new Set(demoRoads.flatMap((road) => [road.from, road.to]));
const roadIds = new Set(demoRoads.map((road) => road.id));
const orderIds = new Set(demoRequests.map((request) => request.id));
const orderStatuses = new Set<OrderStatus>([
  "DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED", "RESERVED",
  "DISPATCHED", "IN_TRANSIT", "DELIVERED", "CANCELLED",
]);
const vehicleStatuses = new Set<FleetVehicle["status"]>([
  "AVAILABLE", "ASSIGNED", "IN_TRANSIT", "MAINTENANCE", "UNAVAILABLE",
]);

export class ApiInputError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ApiInputError";
    this.status = status;
  }
}

export interface RouteRequestInput {
  origin: string;
  destination: string;
  closures: string[];
}

export interface CoordinationRequestInput {
  requestId: string;
  closures: string[];
  scenario?: CoordinationSnapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function rejectUnknownKeys(value: Record<string, unknown>, allowed: string[]): void {
  if (Object.keys(value).some((key) => !allowed.includes(key))) {
    throw new ApiInputError("Request contains unsupported fields.");
  }
}

function parseClosures(value: unknown, defaultValue: string[]): string[] {
  if (value === undefined) return defaultValue;
  if (!Array.isArray(value) || value.length > 10 || value.some((id) => typeof id !== "string")) {
    throw new ApiInputError("Road closures must be a list of at most 10 known road IDs.");
  }
  const closures = value as string[];
  if (new Set(closures).size !== closures.length || closures.some((id) => !roadIds.has(id))) {
    throw new ApiInputError("Road closures must contain unique, known road IDs.");
  }
  return closures;
}

function parseScenarioSnapshot(value: unknown): CoordinationSnapshot {
  if (!isRecord(value)) throw new ApiInputError("Scenario snapshot must be an object.");
  rejectUnknownKeys(value, ["orderStatus", "resources", "vehicles"]);

  if (typeof value.orderStatus !== "string" || !orderStatuses.has(value.orderStatus as OrderStatus)) {
    throw new ApiInputError("Scenario snapshot contains an unsupported order status.");
  }
  if (!Array.isArray(value.resources) || value.resources.length !== demoResources.length) {
    throw new ApiInputError("Scenario snapshot must include every known resource.");
  }
  if (!Array.isArray(value.vehicles) || value.vehicles.length !== demoVehicles.length) {
    throw new ApiInputError("Scenario snapshot must include every known vehicle.");
  }

  const resources = value.resources.map((item: unknown) => {
    if (!isRecord(item)) throw new ApiInputError("Scenario resource entry is invalid.");
    rejectUnknownKeys(item, ["id", "totalQuantity", "reservedQuantity"]);
    const seed = demoResources.find((resource) => resource.id === item.id);
    if (
      !seed ||
      typeof item.totalQuantity !== "number" ||
      !Number.isSafeInteger(item.totalQuantity) ||
      item.totalQuantity < 0 ||
      item.totalQuantity > seed.totalQuantity ||
      typeof item.reservedQuantity !== "number" ||
      !Number.isSafeInteger(item.reservedQuantity) ||
      item.reservedQuantity < 0 ||
      item.reservedQuantity > item.totalQuantity
    ) {
      throw new ApiInputError("Scenario snapshot contains invalid resource quantities.");
    }
    return {
      id: seed.id,
      totalQuantity: item.totalQuantity,
      reservedQuantity: item.reservedQuantity,
    };
  });
  if (new Set(resources.map((resource) => resource.id)).size !== demoResources.length) {
    throw new ApiInputError("Scenario snapshot contains duplicate resources.");
  }

  const vehicles = value.vehicles.map((item: unknown) => {
    if (!isRecord(item)) throw new ApiInputError("Scenario vehicle entry is invalid.");
    rejectUnknownKeys(item, ["id", "status", "currentLoadKg", "assignedOrderId", "locationNode"]);
    const seed = demoVehicles.find((vehicle) => vehicle.id === item.id);
    if (
      !seed ||
      typeof item.status !== "string" ||
      !vehicleStatuses.has(item.status as FleetVehicle["status"]) ||
      typeof item.currentLoadKg !== "number" ||
      !Number.isSafeInteger(item.currentLoadKg) ||
      item.currentLoadKg < 0 ||
      item.currentLoadKg > seed.capacityKg ||
      (item.assignedOrderId !== null && (typeof item.assignedOrderId !== "string" || !orderIds.has(item.assignedOrderId))) ||
      typeof item.locationNode !== "string" ||
      !routeNodes.has(item.locationNode)
    ) {
      throw new ApiInputError("Scenario snapshot contains invalid vehicle details.");
    }
    const status = item.status as FleetVehicle["status"];
    const assignedOrderId = item.assignedOrderId as string | null;
    if (
      (status === "AVAILABLE" && (assignedOrderId !== null || item.currentLoadKg !== 0)) ||
      ((status === "ASSIGNED" || status === "IN_TRANSIT") && assignedOrderId === null) ||
      ((status === "MAINTENANCE" || status === "UNAVAILABLE") && assignedOrderId !== null)
    ) {
      throw new ApiInputError("Scenario vehicle status conflicts with its assignment.");
    }
    return {
      id: seed.id,
      status,
      currentLoadKg: item.currentLoadKg,
      assignedOrderId,
      locationNode: item.locationNode,
    };
  });
  if (new Set(vehicles.map((vehicle) => vehicle.id)).size !== demoVehicles.length) {
    throw new ApiInputError("Scenario snapshot contains duplicate vehicles.");
  }

  return {
    orderStatus: value.orderStatus as OrderStatus,
    resources,
    vehicles,
  };
}

export function parseRouteRequest(value: unknown): RouteRequestInput {
  if (!isRecord(value)) throw new ApiInputError("A route request object is required.");
  rejectUnknownKeys(value, ["origin", "destination", "closures"]);
  if (
    typeof value.origin !== "string" ||
    typeof value.destination !== "string" ||
    !routeNodes.has(value.origin) ||
    !routeNodes.has(value.destination)
  ) {
    throw new ApiInputError("Origin and destination must be known route node IDs.");
  }
  return {
    origin: value.origin,
    destination: value.destination,
    closures: parseClosures(value.closures, []),
  };
}

export function parseCoordinationRequest(value: unknown): CoordinationRequestInput {
  if (!isRecord(value)) throw new ApiInputError("A coordination request object is required.");
  rejectUnknownKeys(value, ["requestId", "closures", "scenario"]);
  if (typeof value.requestId !== "string" || !orderIds.has(value.requestId)) {
    throw new ApiInputError("A known demo order requestId is required.");
  }
  return {
    requestId: value.requestId,
    closures: parseClosures(value.closures, ["malkajgiri-secunderabad"]),
    ...(value.scenario === undefined ? {} : { scenario: parseScenarioSnapshot(value.scenario) }),
  };
}

export async function readJsonBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new ApiInputError("Content-Type must be application/json.", 415);
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) throw new ApiInputError("Invalid Content-Length header.");
    if (Number(contentLength) > MAX_JSON_BODY_BYTES) {
      throw new ApiInputError("Request body exceeds the allowed size.", 413);
    }
  }

  if (!request.body) throw new ApiInputError("Request body must contain valid JSON.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        await reader.cancel();
        throw new ApiInputError("Request body exceeds the allowed size.", 413);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof ApiInputError) throw error;
    throw new ApiInputError("Request body could not be read.");
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw new ApiInputError("Request body must contain valid JSON.");
  }
}
