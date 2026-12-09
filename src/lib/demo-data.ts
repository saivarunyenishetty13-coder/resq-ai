export const metrics = [
  { label: "Active Incidents", value: "3", detail: "1 Critical", tone: "red" },
  { label: "Affected Population", value: "18.4K", detail: "Across 6 zones", tone: "blue" },
  { label: "Open Requests", value: "12", detail: "4 urgent", tone: "amber" },
  { label: "Vehicles Available", value: "8", detail: "3 assigned", tone: "green" },
];

export const inventory = [
  { name: "Drinking Water", qty: 12840, unit: "litres", reserved: 4200, threshold: 5000, tone: "good" },
  { name: "Food Packets", qty: 7200, unit: "packets", reserved: 3100, threshold: 3000, tone: "good" },
  { name: "First-aid Kits", qty: 840, unit: "kits", reserved: 520, threshold: 800, tone: "warning" },
  { name: "Essential Medicines", qty: 620, unit: "units", reserved: 480, threshold: 750, tone: "critical" },
  { name: "Blankets", qty: 3100, unit: "units", reserved: 900, threshold: 1200, tone: "good" },
];

export const incidents = [
  { id: "INC-0042", name: "Secunderabad Flash Flood", category: "Flood", severity: "Critical", population: "8,420", status: "Active", zone: "4 zones" },
  { id: "INC-0041", name: "Old City Heavy Rainfall", category: "Severe storm", severity: "High", population: "6,180", status: "Monitoring", zone: "3 zones" },
  { id: "INC-0039", name: "Gachibowli Supply Disruption", category: "Infrastructure", severity: "Medium", population: "3,800", status: "Active", zone: "2 zones" },
];

export const vehicles = [
  { id: "VH-021", type: "Heavy Truck", status: "Available", capacity: "6,000 kg", location: "Malkajgiri Depot", progress: 0 },
  { id: "VH-014", type: "Ambulance", status: "In Transit", capacity: "1,200 kg", location: "Near Secunderabad", progress: 68 },
  { id: "VH-008", type: "Cargo Van", status: "Assigned", capacity: "1,800 kg", location: "Charminar Hub", progress: 34 },
  { id: "VH-027", type: "4x4 Utility", status: "Available", capacity: "900 kg", location: "Begumpet Base", progress: 0 },
];

export const activities = [
  { agent: "Route Optimizer", action: "Candidate route recalculated", detail: "Road closure avoided on NH-44", time: "2 min ago", tone: "blue" },
  { agent: "Resource Intelligence", action: "Shortage detected", detail: "Essential medicines below threshold", time: "8 min ago", tone: "red" },
  { agent: "Central Coordinator", action: "Dispatch plan consolidated", detail: "Plan awaiting administrator approval", time: "14 min ago", tone: "amber" },
  { agent: "Fleet Monitor", action: "Vehicle assignment validated", detail: "VH-014 capacity check passed", time: "21 min ago", tone: "green" },
];
