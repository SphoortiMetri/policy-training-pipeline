import type { Behavior, Module, ValidationFinding } from "../types";

interface ModuleListPanelProps {
  modules: Module[];
  behaviorsById: Map<string, Behavior>;
  selectedModuleId: string | null;
  findingsByModuleId: Map<string, ValidationFinding[]>;
  onSelectModule: (moduleId: string) => void;
}

function priorityLabel(score: number): { label: string; className: string } {
  if (score >= 13) return { label: "High", className: "bg-red-100 text-red-700" };
  if (score >= 10) return { label: "Med", className: "bg-amber-100 text-amber-700" };
  return { label: "Low", className: "bg-zinc-100 text-zinc-600" };
}

function worstSeverity(findings: ValidationFinding[]): "error" | "warning" | null {
  if (findings.some((f) => f.severity === "error")) return "error";
  if (findings.some((f) => f.severity === "warning")) return "warning";
  return null;
}

export default function ModuleListPanel({
  modules,
  behaviorsById,
  selectedModuleId,
  findingsByModuleId,
  onSelectModule,
}: ModuleListPanelProps) {
  return (
    <div className="flex h-full w-56 shrink-0 flex-col border-r border-zinc-200 bg-zinc-50/80">
      <div className="border-b border-zinc-200 px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Modules</p>
        <p className="mt-0.5 text-xs text-zinc-400">{modules.length} lessons</p>
      </div>
      <ul className="flex-1 overflow-y-auto p-2">
        {modules.map((module, index) => {
          const behavior = behaviorsById.get(module.behavior_id);
          const priority = behavior ? priorityLabel(behavior.priority_score) : null;
          const findings = findingsByModuleId.get(module.id) ?? [];
          const severity = worstSeverity(findings);
          const selected = selectedModuleId === module.id;

          return (
            <li key={module.id}>
              <button
                type="button"
                onClick={() => onSelectModule(module.id)}
                className={`mb-1 w-full rounded-lg px-3 py-3 text-left transition-colors ${
                  selected ? "bg-white shadow-sm ring-1 ring-teal-200" : "hover:bg-white/80"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-400">{index + 1}</span>
                  {severity ? (
                    <span className="text-sm" title="Validation note">
                      {severity === "error" ? "!" : "?"}
                    </span>
                  ) : null}
                </div>
                <p
                  className={`mt-1 text-sm leading-snug ${
                    selected ? "font-semibold text-zinc-900" : "font-medium text-zinc-700"
                  }`}
                >
                  {module.title}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-zinc-500">{module.duration_sec}s</span>
                  {priority ? (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${priority.className}`}
                    >
                      {priority.label}
                    </span>
                  ) : null}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
