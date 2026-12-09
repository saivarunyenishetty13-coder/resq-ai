import type { ResourceItem } from "./types.ts";

export interface ReservationRequirement {
  resourceId: string;
  quantity: number;
}

export function availableQuantity(resource: Pick<ResourceItem, "totalQuantity" | "reservedQuantity">): number {
  if (!Number.isSafeInteger(resource.totalQuantity) || resource.totalQuantity < 0) {
    throw new Error("Total quantity must be a non-negative whole number.");
  }
  if (!Number.isSafeInteger(resource.reservedQuantity) || resource.reservedQuantity < 0 || resource.reservedQuantity > resource.totalQuantity) {
    throw new Error("Reserved quantity must be between zero and total quantity.");
  }
  return resource.totalQuantity - resource.reservedQuantity;
}

export function reserveResources(
  resources: ResourceItem[],
  requirements: ReservationRequirement[],
  existingReservationIds: string[],
  reservationId: string,
): ResourceItem[] {
  if (!reservationId.trim()) throw new Error("A reservation ID is required.");
  if (existingReservationIds.includes(reservationId)) throw new Error("This reservation already exists.");
  if (requirements.length === 0) throw new Error("At least one resource is required.");

  const requested = new Map<string, number>();
  for (const requirement of requirements) {
    if (!Number.isSafeInteger(requirement.quantity) || requirement.quantity <= 0) {
      throw new Error("Reservation quantities must be positive whole numbers.");
    }
    const total = (requested.get(requirement.resourceId) ?? 0) + requirement.quantity;
    if (!Number.isSafeInteger(total)) throw new Error("Combined reservation quantity is too large.");
    requested.set(requirement.resourceId, total);
  }

  for (const [resourceId, quantity] of requested) {
    const resource = resources.find((item) => item.id === resourceId);
    if (!resource) throw new Error(`Unknown resource: ${resourceId}.`);
    if (availableQuantity(resource) < quantity) throw new Error(`Insufficient available stock for ${resource.name}.`);
  }

  return resources.map((resource) => ({
    ...resource,
    reservedQuantity: resource.reservedQuantity + (requested.get(resource.id) ?? 0),
  }));
}
