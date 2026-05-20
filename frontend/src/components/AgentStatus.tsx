import type { StatusEvent } from "../types";

interface AgentStatusProps {
  status: StatusEvent;
  fileName?: string;
}

const STEPS = [
  {
    key: "extractor",
    label: "Extractor",
    validator: false,
    stages: ["extracting"],
    waiting: "Waiting",
    done: (s: StatusEvent) =>
      s.total ? `Found ${s.total} trainable behaviors` : "Behaviors extracted",
  },
  {
    key: "citations",
    label: "Citation validator",
    validator: true,
    stages: ["validating_citations"],
    waiting: "Waiting",
    done: () => "Quotes verified against source",
  },
  {
    key: "modules",
    label: "Module generator",
    validator: false,
    stages: ["generating_modules"],
    waiting: "Waiting",
    done: (s: StatusEvent) =>
      s.total ? `Wrote ${s.total} training modules` : "Modules generated",
  },
  {
    key: "linkage",
    label: "Linkage validator",
    validator: true,
    stages: ["validating_linkage"],
    waiting: "Waiting",
    done: () => "Module → behavior links checked",
  },
  {
    key: "quizzes",
    label: "Quiz generator",
    validator: false,
    stages: ["generating_quizzes"],
    waiting: "Waiting",
    done: (s: StatusEvent) =>
      s.total ? `Wrote quizzes for ${s.total} modules` : "Quizzes generated",
  },
  {
    key: "grounding",
    label: "Grounding validator",
    validator: true,
    stages: ["validating_grounding"],
    waiting: "Waiting",
    done: () => "Quiz explanations grounded in modules",
  },
] as const;

const STAGE_ORDER = [
  "queued",
  "extracting",
  "validating_citations",
  "generating_modules",
  "validating_linkage",
  "generating_quizzes",
  "validating_grounding",
  "done",
  "failed",
];

function stageIndex(stage: string): number {
  const i = STAGE_ORDER.indexOf(stage);
  return i === -1 ? 0 : i;
}

function rowState(
  rowStages: readonly string[],
  currentStage: string
): "waiting" | "running" | "done" {
  if (currentStage === "done") return "done";
  if (currentStage === "failed") return "waiting";
  const current = stageIndex(currentStage);
  const rowEnd = Math.max(...rowStages.map((s) => stageIndex(s)));
  if (rowStages.includes(currentStage as (typeof rowStages)[number])) return "running";
  if (current > rowEnd) return "done";
  return "waiting";
}

function currentStepNumber(stage: string): number {
  const map: Record<string, number> = {
    queued: 1,
    extracting: 1,
    validating_citations: 2,
    generating_modules: 3,
    validating_linkage: 4,
    generating_quizzes: 5,
    validating_grounding: 6,
    done: 6,
    failed: 0,
  };
  return map[stage] ?? 1;
}

function progressPercent(status: StatusEvent): number {
  const step = currentStepNumber(status.stage);
  let within = 0;
  if (status.stage === "generating_modules" && status.current && status.total) {
    within = (status.current / status.total) * (100 / 6);
  } else if (status.stage === "generating_quizzes" && status.current && status.total) {
    within = (status.current / status.total) * (100 / 6);
  }
  return Math.min(100, ((step - 1) / 6) * 100 + within);
}

function runningDetail(status: StatusEvent, rowStages: readonly string[]): string {
  if (status.stage === "generating_modules" && rowStages.includes("generating_modules")) {
    if (status.current != null && status.total != null) {
      return `Writing module ${status.current} of ${status.total}`;
    }
  }
  if (status.stage === "generating_quizzes" && rowStages.includes("generating_quizzes")) {
    if (status.current != null && status.total != null) {
      return `Writing quiz ${status.current} of ${status.total}`;
    }
  }
  if (status.stage === "extracting" && rowStages.includes("extracting")) {
    return "Reading policy and extracting behaviors";
  }
  if (status.stage === "validating_citations" && rowStages.includes("validating_citations")) {
    return "Verifying quotes against source text";
  }
  if (status.stage === "validating_linkage" && rowStages.includes("validating_linkage")) {
    return "Checking module → behavior links";
  }
  if (status.stage === "validating_grounding" && rowStages.includes("validating_grounding")) {
    return "Checking quiz explanations vs module content";
  }
  return "Running";
}

function CheckIcon() {
  return (
    <svg className="h-5 w-5 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="10" className="stroke-emerald-500/40" fill="rgb(16 185 129 / 0.15)" />
      <path d="M8 12l2.5 2.5L16 9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg className="h-5 w-5 animate-spin text-white" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" className="opacity-20" />
      <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ShieldIcon({ muted = false }: { muted?: boolean }) {
  return (
    <svg
      className={`h-5 w-5 ${muted ? "text-zinc-600" : "text-zinc-400"}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M12 2 4 5v6c0 5.25 3.5 10.15 8 11.35C16.5 21.15 20 16.25 20 11V5l-8-3z" />
    </svg>
  );
}

function AgentIcon({ muted = false }: { muted?: boolean }) {
  return (
    <svg
      className={`h-5 w-5 ${muted ? "text-zinc-600" : "text-zinc-400"}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.38-1 1.73V7h1a7 7 0 0 1 7 7h-2a5 5 0 0 0-5-5h-1v1.27c-.6-.35-1-.99-1-1.73a2 2 0 0 1 2-2zM5 18a2 2 0 1 1 4 0 2 2 0 0 1-4 0zm10 0a2 2 0 1 1 4 0 2 2 0 0 1-4 0zM7 20h10v2H7v-2z" />
    </svg>
  );
}

export default function AgentStatus({ status, fileName }: AgentStatusProps) {
  const step = currentStepNumber(status.stage);
  const stepLabel =
    status.stage === "generating_modules" && status.current && status.total
      ? `Step ${step} of 6 — generating module ${status.current} of ${status.total}`
      : status.stage === "generating_quizzes" && status.current && status.total
        ? `Step ${step} of 6 — generating quiz ${status.current} of ${status.total}`
        : `Step ${step} of 6`;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">Processing your policy</h2>
          <p className="mt-1 text-sm text-zinc-500">{stepLabel}</p>
        </div>
        {fileName ? (
          <span className="flex max-w-[40%] items-center gap-2 truncate rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs text-zinc-400">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
            </svg>
            <span className="truncate">{fileName}</span>
          </span>
        ) : null}
      </div>

      <div className="mb-6 h-1 overflow-hidden rounded-full bg-zinc-800">
        <div
          className="h-full rounded-full bg-white transition-all duration-500"
          style={{ width: `${progressPercent(status)}%` }}
        />
      </div>

      <ul className="space-y-1">
        {STEPS.map((row) => {
          const state = rowState(row.stages, status.stage);
          const isRunning = state === "running";
          const isDone = state === "done";
          const sub =
            state === "running"
              ? runningDetail(status, row.stages)
              : isDone
                ? row.done(status)
                : row.waiting;

          return (
            <li
              key={row.key}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 ${
                isRunning ? "border border-zinc-700 bg-zinc-900/60" : ""
              }`}
            >
              <div className="shrink-0">
                {isDone ? (
                  <CheckIcon />
                ) : isRunning ? (
                  <SpinnerIcon />
                ) : row.validator ? (
                  <ShieldIcon muted />
                ) : (
                  <AgentIcon muted />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-medium ${
                      isRunning ? "text-white" : isDone ? "text-zinc-300" : "text-zinc-600"
                    }`}
                  >
                    {row.label}
                  </span>
                  {isRunning ? (
                    <span className="shrink-0 text-xs text-zinc-400">running</span>
                  ) : null}
                </div>
                <p
                  className={`mt-0.5 text-xs ${
                    isRunning ? "text-zinc-400" : isDone ? "text-zinc-500" : "text-zinc-600"
                  }`}
                >
                  {sub}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
