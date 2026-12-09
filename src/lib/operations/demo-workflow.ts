import { demoRequests, demoResources, demoVehicles } from "../demo-data.ts";
import { reserveResources } from "./inventory.ts";
import { assignVehicle, transitionOrder } from "./orders.ts";
import type { EmergencyRequest, FleetVehicle, OrderStatus, ResourceItem } from "./types.ts";

export type DemoWorkflowAction =
  | "APPROVE"
  | "REJECT"
  | "RESERVE"
  | "ASSIGN_VEHICLE"
  | "SIMULATE_DEPARTURE"
  | "ADVANCE_DELIVERY";

export interface DemoWorkflowEvent {
  id: string;
  orderId: string;
  action: DemoWorkflowAction;
  actor: "DEMO_REVIEWER" | "DEMO_OPERATOR";
  occurredAt: string;
  summary: string;
  source: "SIMULATED";
}

export interface DemoWorkflowState {
  orders: EmergencyRequest[];
  resources: ResourceItem[];
  vehicles: FleetVehicle[];
  deliveryProgress: Record<string, number>;
  deliveryVehicleIds: Record<string, string>;
  events: DemoWorkflowEvent[];
}

const resourceHoldingStatuses: OrderStatus[] = ["RESERVED", "DISPATCHED", "IN_TRANSIT"];
const destinationLabels: Record<string, string> = {
  begumpet: "Begumpet",
  malkajgiri: "Malkajgiri",
  secunderabad: "Secunderabad",
  charminar: "Charminar",
  gachibowli: "Gachibowli",
  uppal: "Uppal",
};

export function createDemoWorkflowState(): DemoWorkflowState {
  return {
    orders: demoRequests.map((order) => ({
      ...order,
      requirements: order.requirements.map((requirement) => ({ ...requirement })),
    })),
    resources: demoResources.map((resource) => ({ ...resource })),
    vehicles: demoVehicles.map((vehicle) => ({ ...vehicle })),
    deliveryProgress: {},
    deliveryVehicleIds: {},
    events: [],
  };
}

function getOrder(state: DemoWorkflowState, orderId: string): EmergencyRequest {
  const order = state.orders.find((item) => item.id === orderId);
  if (!order) throw new Error(`Unknown demo order: ${orderId}.`);
  return order;
}

function appendEvent(
  state: DemoWorkflowState,
  orderId: string,
  action: DemoWorkflowAction,
  actor: DemoWorkflowEvent["actor"],
  summary: string,
  occurredAt: string,
  changes: Partial<DemoWorkflowState>,
): DemoWorkflowState {
  const event: DemoWorkflowEvent = {
    id: `demo-event-${state.events.length + 1}`,
    orderId,
    action,
    actor,
    occurredAt,
    summary,
    source: "SIMULATED",
  };
  return { ...state, ...changes, events: [...state.events, event] };
}

export function applyDemoWorkflowAction(
  state: DemoWorkflowState,
  orderId: string,
  action: DemoWorkflowAction,
  occurredAt = new Date().toISOString(),
): DemoWorkflowState {
  const order = getOrder(state, orderId);
  const actor = action === "APPROVE" || action === "REJECT" ? "DEMO_REVIEWER" : "DEMO_OPERATOR";

  if (action === "APPROVE" || action === "REJECT") {
    const nextStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
    const status = transitionOrder(order.status, nextStatus, "REVIEWER");
    const summary = action === "APPROVE"
      ? "Fictional approval simulated; no user identity or authorization was checked."
      : "Fictional rejection simulated; no user identity or authorization was checked.";
    return appendEvent(state, orderId, action, actor, summary, occurredAt, {
      orders: state.orders.map((item) => item.id === orderId ? { ...item, status } : item),
    });
  }

  if (action === "RESERVE") {
    const status = transitionOrder(order.status, "RESERVED", "OPERATIONS_MANAGER");
    const existingReservationIds = state.orders
      .filter((item) => item.id !== orderId && resourceHoldingStatuses.includes(item.status))
      .map((item) => item.id);
    const resources = reserveResources(state.resources, order.requirements, existingReservationIds, orderId);
    return appendEvent(state, orderId, action, actor, "Fictional stock reserved in this browser session.", occurredAt, {
      orders: state.orders.map((item) => item.id === orderId ? { ...item, status } : item),
      resources,
    });
  }

  if (action === "ASSIGN_VEHICLE") {
    if (order.status !== "RESERVED") {
      throw new Error("A demo vehicle can only be assigned to an approved order with reserved stock.");
    }
    const vehicle = state.vehicles
      .filter((item) => item.status === "AVAILABLE" && item.assignedOrderId === null)
      .filter((item) => item.capacityKg - item.currentLoadKg >= order.estimatedLoadKg)
      .sort((left, right) => left.capacityKg - left.currentLoadKg - (right.capacityKg - right.currentLoadKg))[0];
    if (!vehicle) throw new Error("No available demo vehicle has sufficient remaining capacity.");
    assignVehicle(order.status, order.estimatedLoadKg, vehicle, orderId);
    const vehicles = state.vehicles.map((item) => item.id === vehicle.id
      ? { ...item, status: "ASSIGNED" as const, currentLoadKg: order.estimatedLoadKg, assignedOrderId: orderId }
      : item);
    return appendEvent(state, orderId, action, actor, `Demo vehicle ${vehicle.id} assigned; no real fleet record changed.`, occurredAt, {
      vehicles,
      deliveryVehicleIds: { ...state.deliveryVehicleIds, [orderId]: vehicle.id },
    });
  }

  if (action === "SIMULATE_DEPARTURE") {
    const vehicle = state.vehicles.find((item) => item.assignedOrderId === orderId && item.status === "ASSIGNED");
    if (!vehicle) throw new Error("Assign an available demo vehicle before simulating departure.");
    const dispatched = transitionOrder(order.status, "DISPATCHED", "OPERATIONS_MANAGER");
    const status = transitionOrder(dispatched, "IN_TRANSIT", "OPERATIONS_MANAGER");
    const vehicles = state.vehicles.map((item) => item.id === vehicle.id ? { ...item, status: "IN_TRANSIT" as const } : item);
    return appendEvent(state, orderId, action, actor, `Simulated departure for ${vehicle.id}; no dispatch request was sent and no vehicle moved.`, occurredAt, {
      orders: state.orders.map((item) => item.id === orderId ? { ...item, status } : item),
      vehicles,
      deliveryProgress: { ...state.deliveryProgress, [orderId]: 0 },
    });
  }

  const previousProgress = state.deliveryProgress[orderId] ?? 0;
  if (previousProgress >= 100) throw new Error("This simulated delivery is already complete.");
  if (order.status !== "IN_TRANSIT") {
    throw new Error("Only an in-transit demo order can advance simulated delivery progress.");
  }
  const progress = Math.min(previousProgress + 25, 100);
  const deliveryProgress = { ...state.deliveryProgress, [orderId]: progress };
  let changes: Partial<DemoWorkflowState> = { deliveryProgress };
  let summary = `Fictional delivery progress advanced to ${progress}%; this is not GPS tracking.`;

  if (progress === 100) {
    const status = transitionOrder(order.status, "DELIVERED", "OPERATIONS_MANAGER", { deliveryEventRecorded: true });
    const deliveredByResource = new Map<string, number>();
    for (const requirement of order.requirements) {
      deliveredByResource.set(requirement.resourceId, (deliveredByResource.get(requirement.resourceId) ?? 0) + requirement.quantity);
    }
    for (const resource of state.resources) {
      const quantity = deliveredByResource.get(resource.id) ?? 0;
      if (quantity > 0 && (resource.reservedQuantity < quantity || resource.totalQuantity < quantity)) {
        throw new Error(`Insufficient reserved stock to complete the simulated delivery of ${resource.name}.`);
      }
    }
    const resources = state.resources.map((resource) => {
      const quantity = deliveredByResource.get(resource.id) ?? 0;
      return quantity === 0 ? resource : {
        ...resource,
        totalQuantity: resource.totalQuantity - quantity,
        reservedQuantity: resource.reservedQuantity - quantity,
        deliveredQuantity: resource.deliveredQuantity + quantity,
        updatedAt: "Simulated delivery in this browser session",
      };
    });
    const vehicles = state.vehicles.map((vehicle) => vehicle.assignedOrderId === orderId
      ? {
          ...vehicle,
          status: "AVAILABLE" as const,
          currentLoadKg: 0,
          assignedOrderId: null,
          locationNode: order.destinationNode,
          locationLabel: `${destinationLabels[order.destinationNode] ?? order.destinationNode} · SIMULATED`,
          locationUpdatedAt: "Simulated delivery; no GPS",
        }
      : vehicle);
    changes = {
      ...changes,
      orders: state.orders.map((item) => item.id === orderId ? { ...item, status } : item),
      resources,
      vehicles,
    };
    summary = "Fictional delivery completed; demo stock and vehicle state updated in memory only.";
  }

  return appendEvent(state, orderId, action, actor, summary, occurredAt, changes);
}

export function availableVehicleCapacity(vehicle: FleetVehicle): number {
  return Math.max(0, vehicle.capacityKg - vehicle.currentLoadKg);
}
