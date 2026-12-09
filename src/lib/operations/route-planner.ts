export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  minutes: number;
}

export interface PlannedRoute {
  nodes: string[];
  edges: string[];
  distanceKm: number;
  minutes: number;
  source: "SIMULATED";
  explanation: string;
}

export const demoRoads: RoadEdge[] = [
  { id: "begumpet-secunderabad", from: "begumpet", to: "secunderabad", distanceKm: 11.2, minutes: 24 },
  { id: "begumpet-malkajgiri", from: "begumpet", to: "malkajgiri", distanceKm: 14.3, minutes: 34 },
  { id: "malkajgiri-secunderabad", from: "malkajgiri", to: "secunderabad", distanceKm: 5.2, minutes: 14 },
  { id: "secunderabad-charminar", from: "secunderabad", to: "charminar", distanceKm: 11.8, minutes: 30 },
  { id: "begumpet-charminar", from: "begumpet", to: "charminar", distanceKm: 10.1, minutes: 24 },
  { id: "charminar-gachibowli", from: "charminar", to: "gachibowli", distanceKm: 25, minutes: 48 },
  { id: "begumpet-gachibowli", from: "begumpet", to: "gachibowli", distanceKm: 18.4, minutes: 35 },
  { id: "secunderabad-gachibowli", from: "secunderabad", to: "gachibowli", distanceKm: 30.1, minutes: 60 },
  { id: "malkajgiri-uppal", from: "malkajgiri", to: "uppal", distanceKm: 9.3, minutes: 22 },
  { id: "uppal-charminar", from: "uppal", to: "charminar", distanceKm: 17.2, minutes: 38 },
];

function shortestPath(
  roads: RoadEdge[],
  origin: string,
  destination: string,
  blocked: Set<string>,
): PlannedRoute | null {
  const nodes = new Set(roads.flatMap((road) => [road.from, road.to]));
  if (!nodes.has(origin) || !nodes.has(destination)) throw new Error("Unknown route origin or destination.");
  if (origin === destination) return { nodes: [origin], edges: [], distanceKm: 0, minutes: 0, source: "SIMULATED", explanation: "Origin and destination are the same node." };

  const minutes = new Map<string, number>([[origin, 0]]);
  const previous = new Map<string, { node: string; edge: RoadEdge }>();
  const unvisited = new Set(nodes);

  while (unvisited.size > 0) {
    let current: string | undefined;
    for (const node of unvisited) {
      if (current === undefined || (minutes.get(node) ?? Infinity) < (minutes.get(current) ?? Infinity)) current = node;
    }
    if (!current || !Number.isFinite(minutes.get(current))) break;
    if (current === destination) break;
    unvisited.delete(current);

    for (const road of roads) {
      if (blocked.has(road.id)) continue;
      const next = road.from === current ? road.to : road.to === current ? road.from : null;
      if (!next || !unvisited.has(next)) continue;
      const candidate = (minutes.get(current) ?? Infinity) + road.minutes;
      if (candidate < (minutes.get(next) ?? Infinity)) {
        minutes.set(next, candidate);
        previous.set(next, { node: current, edge: road });
      }
    }
  }

  if (!Number.isFinite(minutes.get(destination))) return null;
  const pathNodes = [destination];
  const pathEdges: RoadEdge[] = [];
  let node = destination;
  while (node !== origin) {
    const step = previous.get(node);
    if (!step) return null;
    pathEdges.unshift(step.edge);
    node = step.node;
    pathNodes.unshift(node);
  }
  return {
    nodes: pathNodes,
    edges: pathEdges.map((edge) => edge.id),
    distanceKm: Number(pathEdges.reduce((sum, edge) => sum + edge.distanceKm, 0).toFixed(1)),
    minutes: pathEdges.reduce((sum, edge) => sum + edge.minutes, 0),
    source: "SIMULATED",
    explanation: "Fastest route by travel-time weight in the illustrative road graph; not a safety guarantee.",
  };
}

export function planRoutes(
  origin: string,
  destination: string,
  closures: string[] = [],
  roads = demoRoads,
): PlannedRoute[] {
  if (!Array.isArray(closures) || closures.some((id) => typeof id !== "string")) {
    throw new Error("Road closures must be a list of road IDs.");
  }
  const knownIds = new Set(roads.map((road) => road.id));
  const unknownClosure = closures.find((id) => !knownIds.has(id));
  if (unknownClosure) throw new Error(`Unknown road closure: ${unknownClosure}.`);

  const closed = new Set(closures);
  const primary = shortestPath(roads, origin, destination, closed);
  if (!primary) return [];
  const candidates = [primary];
  for (const edgeId of primary.edges) {
    const alternative = shortestPath(roads, origin, destination, new Set([...closed, edgeId]));
    if (alternative && !candidates.some((route) => route.edges.join("|") === alternative.edges.join("|"))) {
      candidates.push(alternative);
    }
  }
  return candidates.sort((a, b) => a.minutes - b.minutes).slice(0, 3);
}
