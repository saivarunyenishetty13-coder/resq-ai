export type DataSource = "LIVE" | "DATABASE" | "SIMULATED" | "FALLBACK";

export type AgentStatus = "SUCCEEDED" | "FAILED";

export interface AgentExecution {
  agentId: string;
  agentName: string;
  stage: "INTAKE" | "ANALYSIS" | "SYNTHESIS";
  executionId: string;
  taskId: string;
  inputSummary: string;
  decision: string;
  reasoningSummary: string;
  output: Record<string, unknown> | null;
  outputSummary: string;
  status: AgentStatus;
  startedAt: string;
  completedAt: string;
  error?: string;
}

export type OrderStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "RESERVED"
  | "DISPATCHED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED";

export type UserRole = "ADMINISTRATOR" | "OPERATIONS_MANAGER" | "REVIEWER" | "VIEWER";

export interface WeatherSnapshot {
  location: { id: string; name: string; latitude: number; longitude: number };
  source: "LIVE" | "FALLBACK";
  observedAt: string | null;
  refreshedAt: string;
  available: boolean;
  current: {
    temperatureC: number | null;
    precipitationMm: number | null;
    windSpeedKmh: number | null;
    humidityPercent: number | null;
    weatherCode: number | null;
    conditions: string;
  };
  forecast: Array<{ time: string; precipitationMm: number; windSpeedKmh: number }>;
  risk: { level: "LOW" | "MODERATE" | "HIGH" | "UNKNOWN"; explanation: string };
  notice?: string;
}

export interface ResourceItem {
  id: string;
  name: string;
  category: string;
  totalQuantity: number;
  reservedQuantity: number;
  deliveredQuantity: number;
  unit: string;
  location: string;
  minimumStock: number;
  source: DataSource;
  updatedAt: string;
}

export interface EmergencyRequest {
  id: string;
  incidentId: string;
  title: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM";
  status: OrderStatus;
  populationAffected: number;
  estimatedLoadKg: number;
  destinationNode: string;
  requirements: Array<{ resourceId: string; quantity: number }>;
  source: DataSource;
}

export interface FleetVehicle {
  id: string;
  type: string;
  capacityKg: number;
  currentLoadKg: number;
  status: "AVAILABLE" | "ASSIGNED" | "IN_TRANSIT" | "MAINTENANCE" | "UNAVAILABLE";
  locationNode: string;
  locationLabel: string;
  assignedOrderId: string | null;
  locationUpdatedAt: string;
  source: DataSource;
}

export interface CoordinationSnapshot {
  orderStatus: OrderStatus;
  resources: Array<{
    id: string;
    totalQuantity: number;
    reservedQuantity: number;
  }>;
  vehicles: Array<{
    id: string;
    status: FleetVehicle["status"];
    currentLoadKg: number;
    assignedOrderId: string | null;
    locationNode: string;
  }>;
}

export interface Incident {
  id: string;
  name: string;
  category: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  populationAffected: number;
  status: "ACTIVE" | "MONITORING" | "CLOSED";
  affectedZones: string[];
  source: DataSource;
}

export interface OperationalMetrics {
  activeIncidents: number;
  affectedPopulation: number;
  openRequests: number;
  pendingApprovals: number;
  totalVehicles: number;
  availableVehicles: number;
  assignedVehicles: number;
  inTransitVehicles: number;
  resources: Array<ResourceItem & { availableQuantity: number; lowStock: boolean }>;
  source: "SIMULATED";
}
