import type { OrderStatus, UserRole } from "./types.ts";

const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  DRAFT: ["PENDING_APPROVAL", "CANCELLED"],
  PENDING_APPROVAL: ["APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["RESERVED", "CANCELLED"],
  REJECTED: [],
  RESERVED: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["IN_TRANSIT", "CANCELLED"],
  IN_TRANSIT: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

const approverRoles: UserRole[] = ["ADMINISTRATOR", "OPERATIONS_MANAGER", "REVIEWER"];
const operationalRoles: UserRole[] = ["ADMINISTRATOR", "OPERATIONS_MANAGER"];

export function canApproveOrder(role: UserRole): boolean {
  return approverRoles.includes(role);
}

export function transitionOrder(
  current: OrderStatus,
  next: OrderStatus,
  actorRole: UserRole,
  context: { justification?: string; deliveryEventRecorded?: boolean } = {},
): OrderStatus {
  if ((next === "APPROVED" || next === "REJECTED") && !canApproveOrder(actorRole)) {
    throw new Error("This user role is not authorised to review orders.");
  }
  if (next !== "APPROVED" && next !== "REJECTED" && !operationalRoles.includes(actorRole)) {
    throw new Error("This user role is not authorised to manage order operations.");
  }
  if (next === "DISPATCHED" && current !== "RESERVED") {
    throw new Error("Dispatch requires an approved order with reserved resources.");
  }
  if (next === "DELIVERED" && !context.deliveryEventRecorded) {
    throw new Error("Delivery completion requires a recorded completion event.");
  }
  if (next === "CANCELLED" && (current === "DISPATCHED" || current === "IN_TRANSIT")) {
    if (actorRole !== "ADMINISTRATOR" || !context.justification?.trim()) {
      throw new Error("Cancelling an active delivery requires an administrator and a recorded justification.");
    }
  }
  if (!transitions[current].includes(next)) {
    throw new Error(`Invalid order transition: ${current} to ${next}.`);
  }
  return next;
}

export function assignVehicle(
  orderStatus: OrderStatus,
  estimatedLoadKg: number,
  vehicle: { capacityKg: number; currentLoadKg: number; status: string; assignedOrderId: string | null },
  orderId: string,
): void {
  if (!Number.isFinite(estimatedLoadKg) || estimatedLoadKg <= 0) throw new Error("Order load must be positive.");
  if (!Number.isFinite(vehicle.capacityKg) || vehicle.capacityKg <= 0 || !Number.isFinite(vehicle.currentLoadKg) || vehicle.currentLoadKg < 0 || vehicle.currentLoadKg > vehicle.capacityKg) {
    throw new Error("Vehicle capacity or current load is invalid.");
  }
  if (orderStatus !== "RESERVED") throw new Error("A vehicle can only be assigned to a reserved, approved order.");
  if (vehicle.status !== "AVAILABLE") throw new Error("The selected vehicle is not available.");
  if (vehicle.assignedOrderId && vehicle.assignedOrderId !== orderId) throw new Error("The vehicle is already assigned to another order.");
  if (estimatedLoadKg > vehicle.capacityKg - vehicle.currentLoadKg) throw new Error("Order load exceeds the vehicle's available capacity.");
}
