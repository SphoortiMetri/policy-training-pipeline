import { useState } from "react";
import type { ValidationFinding, ValidationReport } from "../types";

interface ValidationBannerProps {
  report: ValidationReport;
  moduleCount?: number;
  onScrollToItem?: (itemId: string) => void;
}

export default function ValidationBanner({
  report,
  onScrollToItem,
}: ValidationBannerProps) {
  const [expanded, setExpanded] = useState(false);
  const { errors, warnings } = report.summary;

  if (errors === 0 && warnings === 0) return null;

  const modulesWithIssues = new Set(
    report.findings
      .filter((f) => f.severity !== "info")
      .map((f) => {
        if (f.item_id.startsWith("M-")) return f.item_id;
        if (f.item_id.startsWith("B-")) return f.item_id.replace("B-", "M-");
        if (f.item_id.startsWith("Q-")) {
          const num = f.item_id.split("-")[1];
          return `M-${num}`;
        }
        return f.item_id;
      })
  ).size;

  const isError = errors > 0;
  const message = isError
    ? `${errors} error${errors === 1 ? "" : "s"} require attention`
    : `${modulesWithIssues} module${modulesWithIssues === 1 ? "" : "s"} have citation drift — review before publishing`;

  const grouped = report.findings
    .filter((f) => f.severity !== "info")
    .reduce(
      (acc, f) => {
        if (!acc[f.stage]) acc[f.stage] = [];
        acc[f.stage].push(f);
        return acc;
      },
      {} as Record<string, ValidationFinding[]>
    );

  return (
    <div
      className={`mb-5 rounded-lg border px-4 py-3 ${
        isError
          ? "border-red-900/60 bg-red-950/40 text-red-200"
          : "border-amber-900/50 bg-[#3d2b00]/80 text-amber-200"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <span aria-hidden>{isError ? "✕" : "⚠"}</span>
          <span>{message}</span>
        </div>
        <button
          type="button"
          className="shrink-0 text-xs opacity-70 hover:opacity-100"
          onClick={() => setExpanded((e) => !e)}
        >
          {expanded ? "Hide" : "View"}
        </button>
      </div>
      {expanded && (
        <div className="mt-4 space-y-4 border-t border-current/10 pt-4">
          {Object.entries(grouped).map(([stage, findings]) => (
            <div key={stage}>
              <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{stage}</p>
              <ul className="mt-2 space-y-1">
                {findings.map((f) => (
                  <li key={`${f.item_id}-${f.message}`} className="text-sm">
                    <button
                      type="button"
                      className="underline-offset-2 hover:underline"
                      onClick={() => onScrollToItem?.(f.item_id)}
                    >
                      {f.item_id}
                    </button>
                    : {f.message}
                    {f.details && (
                      <span className="block text-xs opacity-70">{f.details}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
