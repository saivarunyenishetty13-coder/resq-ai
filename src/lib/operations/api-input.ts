import { demoRequests } from "../demo-data.ts";
import { demoRoads } from "./route-planner.ts";

const MAX_JSON_BODY_BYTES = 8 * 1024;
const routeNodes = new Set(demoRoads.flatMap((road) => [road.from, road.to]));
const roadIds = new Set(demoRoads.map((road) => road.id));
const orderIds = new Set(demoRequests.map((request) => request.id));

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
  rejectUnknownKeys(value, ["requestId", "closures"]);
  if (typeof value.requestId !== "string" || !orderIds.has(value.requestId)) {
    throw new ApiInputError("A known demo order requestId is required.");
  }
  return {
    requestId: value.requestId,
    closures: parseClosures(value.closures, ["malkajgiri-secunderabad"]),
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
