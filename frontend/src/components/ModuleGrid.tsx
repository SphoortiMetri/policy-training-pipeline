import { useMemo, useState } from "react";
import type { Behavior, Module, QuizQuestion, ValidationFinding } from "../types";

type PriorityFilter = "all" | "high" | "medium" | "low";

interface ModuleGridProps {
  modules: Module[];
  quizzes: QuizQuestion[];
  behaviorsById: Map<string, Behavior>;
  findingsByModuleId: Map<string, ValidationFinding[]>;
  onSelectModule: (moduleId: string, pane?: "module" | "quiz") => void;
}

function priorityTier(score: number): PriorityFilter {
  if (score >= 13) return "high";
  if (score >= 10) return "medium";
  return "low";
}

function priorityBadge(score: number): { label: string; className: string } {
  const tier = priorityTier(score);
  if (tier === "high")
    return { label: "High", className: "bg-red-950/80 text-red-300 ring-1 ring-red-800/60" };
  if (tier === "medium")
    return { label: "Medium", className: "bg-amber-950/80 text-amber-200 ring-1 ring-amber-800/50" };
  return { label: "Low", className: "bg-zinc-800 text-zinc-400 ring-1 ring-zinc-700" };
}

function hasIssue(findings: ValidationFinding[]): boolean {
  return findings.some((f) => f.severity === "error" || f.severity === "warning");
}

export default function ModuleGrid({
  modules,
  quizzes,
  behaviorsById,
  findingsByModuleId,
  onSelectModule,
}: ModuleGridProps) {
  const [filter, setFilter] = useState<PriorityFilter>("all");
  const [visibleCount, setVisibleCount] = useState(8);

  const filtered = useMemo(() => {
    return modules.filter((m) => {
      const b = behaviorsById.get(m.behavior_id);
      if (!b || filter === "all") return true;
      return priorityTier(b.priority_score) === filter;
    });
  }, [modules, behaviorsById, filter]);

  const counts = useMemo(() => {
    const c = { all: modules.length, high: 0, medium: 0, low: 0 };
    for (const m of modules) {
      const b = behaviorsById.get(m.behavior_id);
      if (!b) continue;
      c[priorityTier(b.priority_score)] += 1;
    }
    return c;
  }, [modules, behaviorsById]);

  const visible = filtered.slice(0, visibleCount);
  const chips: { id: PriorityFilter; label: string }[] = [
    { id: "all", label: `All ${counts.all}` },
    { id: "high", label: `High priority ${counts.high}` },
    { id: "medium", label: `Medium ${counts.medium}` },
    { id: "low", label: `Low ${counts.low}` },
  ];

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => {
              setFilter(chip.id);
              setVisibleCount(8);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              filter === chip.id
                ? "bg-white text-zinc-900"
                : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((module) => {
          const behavior = behaviorsById.get(module.behavior_id);
          const badge = behavior ? priorityBadge(behavior.priority_score) : null;
          const findings = findingsByModuleId.get(module.id) ?? [];
          const quizCount = quizzes.filter((q) => q.module_id === module.id).length;
          const description =
            module.hook.length > 120 ? `${module.hook.slice(0, 117)}…` : module.hook;

          return (
            <button
              key={module.id}
              type="button"
              onClick={() => onSelectModule(module.id)}
              className="group rounded-xl border border-zinc-800 bg-[#1a1a1a] p-4 text-left transition-colors hover:border-zinc-600 hover:bg-[#222]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {badge ? (
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${badge.className}`}>
                      {badge.label}
                    </span>
                  ) : null}
                  {hasIssue(findings) ? (
                    <span className="text-amber-400" title="Validation note" aria-hidden>
                      ⚠
                    </span>
                  ) : null}
                </div>
                <span className="text-xs text-zinc-500">{module.duration_sec}s</span>
              </div>
              <h3 className="mt-3 text-sm font-semibold leading-snug text-white group-hover:text-zinc-100">
                {module.title}
              </h3>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-500">{description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3 text-xs text-zinc-500">
                <span>
                  {module.citation} · {quizCount} quiz {quizCount === 1 ? "q" : "qs"}
                </span>
                <span className="flex items-center gap-2">
                  {quizCount > 0 ? (
                    <span
                      role="link"
                      tabIndex={0}
                      className="text-zinc-400 underline-offset-2 hover:text-white hover:underline"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectModule(module.id, "quiz");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectModule(module.id, "quiz");
                        }
                      }}
                    >
                      Take quiz →
                    </span>
                  ) : null}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {visible.length < filtered.length ? (
        <p className="mt-6 text-center text-xs text-zinc-500">
          Showing {visible.length} of {filtered.length} —{" "}
          <button
            type="button"
            className="underline underline-offset-2 hover:text-zinc-300"
            onClick={() => setVisibleCount((n) => n + 8)}
          >
            load more
          </button>
        </p>
      ) : filtered.length > 8 ? (
        <p className="mt-6 text-center text-xs text-zinc-500">
          Showing all {filtered.length} modules
        </p>
      ) : null}
    </div>
  );
}
