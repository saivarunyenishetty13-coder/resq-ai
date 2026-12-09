import type { DataSource } from "@/lib/operations/types";

const sourceLabels: Record<DataSource, string> = {
  LIVE: "LIVE",
  DATABASE: "DATABASE",
  SIMULATED: "SIMULATED",
  FALLBACK: "FALLBACK",
};

const sourceStyles: Record<DataSource, string> = {
  LIVE: "border-sky-400/20 bg-sky-400/10 text-sky-300",
  DATABASE: "border-violet-400/20 bg-violet-400/10 text-violet-300",
  SIMULATED: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  FALLBACK: "border-orange-400/20 bg-orange-400/10 text-orange-300",
};

export default function DataSourceBadge({ source }: { source: DataSource }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-1 text-[9px] font-semibold tracking-wider ${sourceStyles[source]}`}
      aria-label={`Data source: ${sourceLabels[source]}`}
    >
      {sourceLabels[source]}
    </span>
  );
}
