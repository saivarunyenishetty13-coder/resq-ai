import type { EmergencyRequest, FleetVehicle, Incident, OrderStatus, OperationalMetrics, ResourceItem } from "./operations/types.ts";

const resourceCatalog: ResourceItem[] = [
  { id: "water", name: "Drinking Water", category: "Water", totalQuantity: 12840, reservedQuantity: 0, deliveredQuantity: 0, unit: "litres", location: "Begumpet Relief Hub", minimumStock: 5000, source: "SIMULATED", updatedAt: "Demo seed data" },
  { id: "food", name: "Food Packets", category: "Food", totalQuantity: 7200, reservedQuantity: 0, deliveredQuantity: 0, unit: "packets", location: "Malkajgiri Depot", minimumStock: 3000, source: "SIMULATED", updatedAt: "Demo seed data" },
  { id: "first-aid", name: "First-aid Kits", category: "Medical", totalQuantity: 840, reservedQuantity: 0, deliveredQuantity: 0, unit: "kits", location: "Begumpet Relief Hub", minimumStock: 300, source: "SIMULATED", updatedAt: "Demo seed data" },
  { id: "medicine", name: "Essential Medicines", category: "Medical", totalQuantity: 620, reservedQuantity: 0, deliveredQuantity: 0, unit: "units", location: "Secunderabad Clinic", minimumStock: 750, source: "SIMULATED", updatedAt: "Demo seed data" },
  { id: "blankets", name: "Blankets", category: "Shelter", totalQuantity: 3100, reservedQuantity: 0, deliveredQuantity: 0, unit: "units", location: "Malkajgiri Depot", minimumStock: 1200, source: "SIMULATED", updatedAt: "Demo seed data" },
];

export const demoIncidents: Incident[] = [
  { id: "INC-0042", name: "Secunderabad Flash Flood", category: "Flood", severity: "CRITICAL", populationAffected: 8420, status: "ACTIVE", affectedZones: ["Tarnaka", "Malkajgiri", "Secunderabad", "Alwal"], source: "SIMULATED" },
  { id: "INC-0041", name: "Old City Heavy Rainfall", category: "Severe storm", severity: "HIGH", populationAffected: 6180, status: "MONITORING", affectedZones: ["Charminar", "Falaknuma", "Chandrayangutta"], source: "SIMULATED" },
  { id: "INC-0039", name: "Gachibowli Supply Disruption", category: "Infrastructure", severity: "MEDIUM", populationAffected: 3800, status: "ACTIVE", affectedZones: ["Gachibowli", "Kondapur"], source: "SIMULATED" },
];

export const demoRequests: EmergencyRequest[] = [
  {
    id: "ORD-142",
    incidentId: "INC-0042",
    title: "Secunderabad flood relief",
    priority: "CRITICAL",
    status: "PENDING_APPROVAL",
    populationAffected: 3200,
    estimatedLoadKg: 4100,
    destinationNode: "secunderabad",
    requirements: [
      { resourceId: "water", quantity: 2400 },
      { resourceId: "food", quantity: 1200 },
      { resourceId: "medicine", quantity: 100 },
    ],
    source: "SIMULATED",
  },
  {
    id: "ORD-140",
    incidentId: "INC-0041",
    title: "Old City meal distribution",
    priority: "HIGH",
    status: "RESERVED",
    populationAffected: 700,
    estimatedLoadKg: 1600,
    destinationNode: "charminar",
    requirements: [{ resourceId: "food", quantity: 500 }, { resourceId: "blankets", quantity: 120 }],
    source: "SIMULATED",
  },
  {
    id: "ORD-141",
    incidentId: "INC-0041",
    title: "Old City shelter supplies",
    priority: "HIGH",
    status: "IN_TRANSIT",
    populationAffected: 1800,
    estimatedLoadKg: 900,
    destinationNode: "charminar",
    requirements: [{ resourceId: "blankets", quantity: 300 }, { resourceId: "food", quantity: 700 }],
    source: "SIMULATED",
  },
  {
    id: "ORD-139",
    incidentId: "INC-0039",
    title: "Gachibowli medical supplies",
    priority: "MEDIUM",
    status: "DELIVERED",
    populationAffected: 900,
    estimatedLoadKg: 600,
    destinationNode: "gachibowli",
    requirements: [{ resourceId: "first-aid", quantity: 80 }],
    source: "SIMULATED",
  },
];

const reservedStatuses: OrderStatus[] = ["RESERVED", "DISPATCHED", "IN_TRANSIT"];
export const demoResources = resourceCatalog.map((resource) => ({
  ...resource,
  reservedQuantity: demoRequests
    .filter((order) => reservedStatuses.includes(order.status))
    .flatMap((order) => order.requirements)
    .filter((requirement) => requirement.resourceId === resource.id)
    .reduce((sum, requirement) => sum + requirement.quantity, 0),
  deliveredQuantity: demoRequests
    .filter((order) => order.status === "DELIVERED")
    .flatMap((order) => order.requirements)
    .filter((requirement) => requirement.resourceId === resource.id)
    .reduce((sum, requirement) => sum + requirement.quantity, 0),
}));

export const demoVehicles: FleetVehicle[] = [
  { id: "VH-021", type: "Heavy Truck", capacityKg: 6000, currentLoadKg: 0, status: "AVAILABLE", locationNode: "malkajgiri", locationLabel: "Malkajgiri Depot", assignedOrderId: null, locationUpdatedAt: "Demo seed data", source: "SIMULATED" },
  { id: "VH-014", type: "Ambulance", capacityKg: 1200, currentLoadKg: 900, status: "IN_TRANSIT", locationNode: "secunderabad", locationLabel: "Near Secunderabad", assignedOrderId: "ORD-141", locationUpdatedAt: "Demo seed data", source: "SIMULATED" },
  { id: "VH-008", type: "Cargo Van", capacityKg: 1800, currentLoadKg: 1600, status: "ASSIGNED", locationNode: "charminar", locationLabel: "Charminar Hub", assignedOrderId: "ORD-140", locationUpdatedAt: "Demo seed data", source: "SIMULATED" },
  { id: "VH-027", type: "4x4 Utility", capacityKg: 900, currentLoadKg: 0, status: "AVAILABLE", locationNode: "begumpet", locationLabel: "Begumpet Base", assignedOrderId: null, locationUpdatedAt: "Demo seed data", source: "SIMULATED" },
];

const openStatuses: OrderStatus[] = ["DRAFT", "PENDING_APPROVAL", "APPROVED", "RESERVED", "DISPATCHED", "IN_TRANSIT"];

export function calculateMetrics(data: {
  incidents?: Incident[];
  requests?: EmergencyRequest[];
  vehicles?: FleetVehicle[];
  resources?: ResourceItem[];
} = {}): OperationalMetrics {
  const incidents = data.incidents ?? demoIncidents;
  const requests = data.requests ?? demoRequests;
  const vehicles = data.vehicles ?? demoVehicles;
  const resources = data.resources ?? demoResources;
  const activeIncidents = incidents.filter((incident) => incident.status !== "CLOSED");
  return {
    activeIncidents: activeIncidents.length,
    affectedPopulation: activeIncidents.reduce((sum, incident) => sum + incident.populationAffected, 0),
    openRequests: requests.filter((request) => openStatuses.includes(request.status)).length,
    pendingApprovals: requests.filter((request) => request.status === "PENDING_APPROVAL").length,
    totalVehicles: vehicles.length,
    availableVehicles: vehicles.filter((vehicle) => vehicle.status === "AVAILABLE").length,
    assignedVehicles: vehicles.filter((vehicle) => vehicle.status === "ASSIGNED").length,
    inTransitVehicles: vehicles.filter((vehicle) => vehicle.status === "IN_TRANSIT").length,
    resources: resources.map((resource) => {
      const availableQuantity = resource.totalQuantity - resource.reservedQuantity;
      return { ...resource, availableQuantity, lowStock: availableQuantity < resource.minimumStock };
    }),
    source: "SIMULATED",
  };
}
