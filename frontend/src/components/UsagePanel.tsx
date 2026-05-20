import { useEffect, useState } from "react";
import { fetchCostHistory } from "../api/client";
import type { CostHistory, UsageSummary } from "../types";

interface UsagePanelProps {
  usage: UsageSummary | null;
  companyId: string | null;
  visible?: boolean;
  dark?: boolean;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function formatUsd(amount: number): string {
  if (amount === 0) return "$0.00";
  if (amount < 0.01) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(2)}`;
}

const STAGE_ORDER: Record<string, number> = {
  extracting: 0,
  validating_citations: 1,
  generating_modules: 2,
  module: 2,
  validating_linkage: 3,
  generating_quizzes: 4,
  quiz: 4,
  validating_grounding: 5,
};

function sortSteps(steps: UsageSummary["steps"]) {
  return [...steps].sort((a, b) => {
    const aKey = a.step_id.startsWith("module_")
      ? "module"
      : a.step_id.startsWith("quiz_")
        ? "quiz"
        : a.step_id;
    const bKey = b.step_id.startsWith("module_")
      ? "module"
      : b.step_id.startsWith("quiz_")
        ? "quiz"
        : b.step_id;
    const ao = STAGE_ORDER[aKey] ?? 50;
    const bo = STAGE_ORDER[bKey] ?? 50;
    if (ao !== bo) return ao - bo;
    return a.label.localeCompare(b.label);
  });
}

/** Collapse repetitive module/quiz rows in the sidebar. */
function compactSteps(steps: UsageSummary["steps"]) {
  const sorted = sortSteps(steps);
  const head: typeof sorted = [];
  const moduleRows: typeof sorted = [];
  const quizRows: typeof sorted = [];

  for (const step of sorted) {
    if (step.step_id.startsWith("module_")) moduleRows.push(step);
    else if (step.step_id.startsWith("quiz_")) quizRows.push(step);
    else head.push(step);
  }

  const sum = (rows: typeof sorted) =>
    rows.reduce(
      (acc, r) => ({
        cost: acc.cost + r.cost_usd,
        in: acc.in + r.input_tokens,
        out: acc.out + r.output_tokens,
      }),
      { cost: 0, in: 0, out: 0 }
    );

  const out = [...head];
  if (moduleRows.length > 0) {
    const t = sum(moduleRows);
    out.push({
      step_id: "modules_summary",
      label: `Modules (${moduleRows.length})`,
      input_tokens: t.in,
      output_tokens: t.out,
      total_tokens: t.in + t.out,
      cost_usd: t.cost,
      llm_call: true,
    });
  }
  if (quizRows.length > 0) {
    const t = sum(quizRows);
    out.push({
      step_id: "quizzes_summary",
      label: `Quizzes (${quizRows.length})`,
      input_tokens: t.in,
      output_tokens: t.out,
      total_tokens: t.in + t.out,
      cost_usd: t.cost,
      llm_call: true,
    });
  }
  return out;
}

export default function UsagePanel({
  usage,
  companyId,
  visible = true,
  dark = true,
}: UsagePanelProps) {
  const [history, setHistory] = useState<CostHistory | null>(null);
  const [showAllSteps, setShowAllSteps] = useState(false);

  useEffect(() => {
    if (!companyId || companyId.startsWith("demo-") || companyId.startsWith("sample-")) {
      setHistory(null);
      return;
    }
    let cancelled = false;
    void fetchCostHistory(companyId)
      .then((data) => {
        if (!cancelled) setHistory(data);
      })
      .catch(() => {
        if (!cancelled) setHistory(null);
      });
    return () => {
      cancelled = true;
    };
  }, [companyId, usage?.total_cost_usd]);

  if (!visible) return null;

  const border = dark ? "border-zinc-800" : "border-zinc-100";
  const muted = dark ? "text-zinc-500" : "text-zinc-400";
  const text = dark ? "text-zinc-200" : "text-zinc-800";
  const accent = dark ? "text-emerald-400" : "text-teal-700";

  const steps = usage
    ? showAllSteps
      ? sortSteps(usage.steps)
      : compactSteps(usage.steps)
    : [];

  return (
    <aside
      className={`flex h-full w-64 shrink-0 flex-col border-l ${
        dark ? "border-zinc-800/80 bg-[#0a0a0a]" : "border-zinc-200 bg-white"
      }`}
    >
      <div className={`shrink-0 border-b px-4 py-4 ${border}`}>
        <p className={`text-[10px] font-semibold uppercase tracking-widest ${muted}`}>
          Usage & cost
        </p>
        {usage ? (
          <>
            <p className={`mt-3 text-[10px] font-medium uppercase tracking-wide ${muted}`}>
              Current run
            </p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${dark ? "text-white" : "text-zinc-900"}`}>
              {formatUsd(usage.total_cost_usd)}
            </p>
            <p className={`mt-1 text-xs ${muted}`}>
              {formatTokens(usage.total_tokens)} tokens · {usage.llm_calls} LLM calls
            </p>
            <p className={`mt-0.5 text-[11px] ${dark ? "text-zinc-600" : "text-zinc-400"}`}>
              {usage.model}
            </p>
          </>
        ) : (
          <p className={`mt-3 text-sm ${muted}`}>Run the pipeline to see costs.</p>
        )}

        {history && history.runs.length > 0 ? (
          <div className={`mt-4 rounded-lg border px-3 py-2.5 ${dark ? "border-emerald-900/40 bg-emerald-950/30" : "border-teal-200 bg-teal-50"}`}>
            <p className={`text-[10px] font-semibold uppercase tracking-wide ${dark ? "text-emerald-500/90" : "text-teal-800"}`}>
              Company total
            </p>
            <p className={`text-lg font-semibold tabular-nums ${dark ? "text-emerald-400" : "text-teal-900"}`}>
              {formatUsd(history.totalCostUsd)}
            </p>
            <p className={`text-[11px] ${dark ? "text-emerald-600" : "text-teal-700"}`}>
              {formatTokens(history.totalTokens)} tokens · {history.runs.length} run
              {history.runs.length === 1 ? "" : "s"}
            </p>
          </div>
        ) : null}
      </div>

      {usage ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className={`grid grid-cols-2 gap-2 border-b px-4 py-3 ${border}`}>
            <div
              className={`rounded-lg border px-2.5 py-2 ${
                dark ? "border-zinc-800 bg-zinc-900/80" : "border-zinc-100 bg-zinc-50"
              }`}
            >
              <p className={`text-[10px] font-medium uppercase tracking-wide ${muted}`}>Input</p>
              <p className={`mt-0.5 text-sm font-semibold tabular-nums ${dark ? "text-white" : "text-zinc-800"}`}>
                {formatTokens(usage.total_input_tokens)}
              </p>
            </div>
            <div
              className={`rounded-lg border px-2.5 py-2 ${
                dark ? "border-zinc-800 bg-zinc-900/80" : "border-zinc-100 bg-zinc-50"
              }`}
            >
              <p className={`text-[10px] font-medium uppercase tracking-wide ${muted}`}>Output</p>
              <p className={`mt-0.5 text-sm font-semibold tabular-nums ${dark ? "text-white" : "text-zinc-800"}`}>
                {formatTokens(usage.total_output_tokens)}
              </p>
            </div>
          </div>

          <div className={`flex items-center justify-between border-b px-4 py-2 ${border}`}>
            <p className={`text-[10px] font-semibold uppercase tracking-wide ${muted}`}>
              This run
            </p>
            {usage.steps.length > 6 ? (
              <button
                type="button"
                onClick={() => setShowAllSteps((v) => !v)}
                className={`text-[10px] ${dark ? "text-zinc-500 hover:text-zinc-300" : "text-teal-700"}`}
              >
                {showAllSteps ? "Summary" : "All steps"}
              </button>
            ) : null}
          </div>

          <ul className="min-h-0 flex-1 overflow-y-auto px-3 py-2 [scrollbar-width:thin]">
            {steps.map((step) => (
              <li
                key={`${step.step_id}-${step.label}`}
                className={`mb-1.5 rounded-lg border px-3 py-2 ${
                  dark ? "border-zinc-800/80 bg-zinc-900/40" : "border-zinc-100"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-xs font-medium leading-snug ${text}`}>{step.label}</p>
                  <span className={`shrink-0 text-xs tabular-nums ${accent}`}>
                    {formatUsd(step.cost_usd)}
                  </span>
                </div>
                {step.llm_call ? (
                  <p className={`mt-0.5 text-[11px] tabular-nums ${muted}`}>
                    {formatTokens(step.input_tokens)} in · {formatTokens(step.output_tokens)} out
                  </p>
                ) : null}
              </li>
            ))}
          </ul>

          {usage.pricing_note ? (
            <p className={`shrink-0 border-t px-4 py-2 text-[10px] leading-snug ${border} ${dark ? "text-zinc-600" : "text-zinc-400"}`}>
              {usage.pricing_note}
            </p>
          ) : null}
        </div>
      ) : null}

      {history && history.runs.length > 0 ? (
        <>
          <p className={`shrink-0 border-t border-b px-4 py-2 text-[10px] font-semibold uppercase tracking-wide ${border} ${muted}`}>
            Run history
          </p>
          <ul className="max-h-36 shrink-0 overflow-y-auto px-3 py-2">
            {history.runs.map((run) => (
              <li
                key={run.runId}
                className={`mb-1.5 rounded-lg border px-3 py-2 ${
                  dark ? "border-zinc-800/80 bg-zinc-900/40" : "border-zinc-100"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className={`line-clamp-2 text-xs font-medium leading-snug ${text}`}>
                    {run.policyName}
                  </p>
                  <span
                    className={`shrink-0 text-xs tabular-nums ${
                      run.status === "done"
                        ? accent
                        : dark
                          ? "text-red-400"
                          : "text-red-600"
                    }`}
                  >
                    {formatUsd(run.totalCostUsd)}
                  </span>
                </div>
                <p className={`mt-1 text-[11px] ${muted}`}>
                  {new Date(run.completedAt).toLocaleDateString()} · {run.llmModel}
                </p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className={`px-4 py-3 text-xs ${muted}`}>
          {companyId ? "History appears after completed runs." : ""}
        </p>
      )}
    </aside>
  );
}
