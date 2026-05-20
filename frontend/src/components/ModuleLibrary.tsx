import { useState } from "react";
import type {
  Behavior,
  Module,
  PipelineResult,
  QuizQuestion,
  ValidationFinding,
} from "../types";

interface ModuleLibraryProps {
  result: PipelineResult;
  scrollTargetId: string | null;
  onScrolled?: () => void;
  expandFirstQuiz?: boolean;
}

function priorityLabel(score: number): { label: string; className: string } {
  if (score >= 13) return { label: "High", className: "bg-red-100 text-red-800" };
  if (score >= 10) return { label: "Medium", className: "bg-amber-100 text-amber-800" };
  return { label: "Low", className: "bg-zinc-100 text-zinc-700" };
}

function findingsForCard(
  module: Module,
  quizzes: QuizQuestion[],
  findings: ValidationFinding[]
): ValidationFinding[] {
  const quizIds = new Set(
    quizzes.filter((q) => q.module_id === module.id).map((q) => q.id)
  );
  return findings.filter(
    (f) =>
      f.severity !== "info" &&
      (f.item_id === module.id ||
        f.item_id === module.behavior_id ||
        quizIds.has(f.item_id))
  );
}

function worstSeverity(findings: ValidationFinding[]): "error" | "warning" | null {
  if (findings.some((f) => f.severity === "error")) return "error";
  if (findings.some((f) => f.severity === "warning")) return "warning";
  return null;
}

export default function ModuleLibrary({
  result,
  scrollTargetId,
  onScrolled,
  expandFirstQuiz = false,
}: ModuleLibraryProps) {
  const behaviorById = new Map(result.behaviors.map((b) => [b.id, b]));
  const { errors, warnings } = result.validation.summary;

  return (
    <div>
      <p className="text-sm text-zinc-600">
        Generated {result.modules.length} modules and {result.quizzes.length} quiz questions.
        Validation: {errors} errors, {warnings} warnings.
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {result.modules.map((module, index) => (
          <ModuleCard
            key={module.id}
            module={module}
            behavior={behaviorById.get(module.behavior_id)}
            quizzes={result.quizzes.filter((q) => q.module_id === module.id)}
            findings={findingsForCard(module, result.quizzes, result.validation.findings)}
            highlight={
              scrollTargetId === module.id ||
              (scrollTargetId?.startsWith(`Q-${module.id.replace("M-", "")}-`) ?? false)
            }
            onHighlightDone={onScrolled}
            defaultQuizOpen={expandFirstQuiz && index === 0}
          />
        ))}
      </div>
    </div>
  );
}

function ModuleCard({
  module,
  behavior,
  quizzes,
  findings,
  highlight,
  onHighlightDone,
  defaultQuizOpen = false,
}: {
  module: Module;
  behavior?: Behavior;
  quizzes: QuizQuestion[];
  findings: ValidationFinding[];
  highlight: boolean;
  onHighlightDone?: () => void;
  defaultQuizOpen?: boolean;
}) {
  const [quizOpen, setQuizOpen] = useState(defaultQuizOpen);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const severity = worstSeverity(findings);
  const priority = behavior ? priorityLabel(behavior.priority_score) : null;

  const cardRef = (el: HTMLDivElement | null) => {
    if (highlight && el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      onHighlightDone?.();
    }
  };

  return (
    <article
      ref={cardRef}
      id={module.id}
      className={`rounded-xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${
        highlight ? "ring-2 ring-teal-400" : "border-zinc-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-zinc-900">{module.title}</h3>
          <p className="mt-0.5 text-xs text-zinc-500">{module.duration_sec}s read</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {priority && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priority.className}`}>
              {priority.label}
            </span>
          )}
          {severity && (
            <div className="relative">
              <button
                type="button"
                className="text-lg leading-none"
                onClick={() => setTooltipOpen((o) => !o)}
                aria-label="Validation issues"
              >
                {severity === "error" ? "⛔" : "⚠️"}
              </button>
              {tooltipOpen && (
                <div className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-2 text-xs shadow-lg">
                  {findings.map((f) => (
                    <p key={`${f.item_id}-${f.message}`} className="mb-1 text-zinc-700">
                      <strong>{f.item_id}:</strong> {f.message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="mt-3 text-sm italic text-zinc-600">{module.hook}</p>

      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-800">
        {module.key_points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>

      <p className="mt-3 text-sm text-zinc-700">{module.scenario}</p>

      <button
        type="button"
        className="mt-4 text-sm font-medium text-teal-700 hover:text-teal-900"
        onClick={() => setQuizOpen((o) => !o)}
      >
        {quizOpen ? "Hide quiz" : `View quiz (${quizzes.length})`}
      </button>

      {quizOpen && (
        <div className="mt-3 space-y-4 border-t border-zinc-100 pt-3">
          {quizzes.map((q) => (
            <div key={q.id} id={q.id} className="text-sm">
              <p className="font-medium text-zinc-800">{q.question}</p>
              <ul className="mt-2 space-y-1">
                {q.options.map((opt, i) => (
                  <li
                    key={opt}
                    className={i === q.correct_index ? "text-teal-800 font-medium" : "text-zinc-600"}
                  >
                    {i === q.correct_index ? "✓ " : "○ "}
                    {opt}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-zinc-500">{q.explanation}</p>
            </div>
          ))}
        </div>
      )}

      <p className="mt-4 text-xs text-zinc-400">Source: {module.citation}</p>
    </article>
  );
}
