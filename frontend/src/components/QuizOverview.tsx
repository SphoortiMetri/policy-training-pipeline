import { useState } from "react";
import type { Module, QuizQuestion } from "../types";

interface QuizOverviewProps {
  modules: Module[];
  quizzes: QuizQuestion[];
  onOpenModuleQuiz: (moduleId: string) => void;
}

export default function QuizOverview({
  modules,
  quizzes,
  onOpenModuleQuiz,
}: QuizOverviewProps) {
  const [open, setOpen] = useState(true);

  if (quizzes.length === 0) {
    return null;
  }

  const modulesById = new Map(modules.map((m) => [m.id, m]));

  return (
    <section className="mt-8 border-t border-zinc-800 pt-8">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="text-sm font-semibold text-white">
          All quizzes ({quizzes.length})
        </span>
        <span className="text-xs text-zinc-500">{open ? "Hide" : "Show questions"}</span>
      </button>

      {open ? (
        <ul className="mt-4 space-y-4">
          {quizzes.map((q, index) => {
            const module = modulesById.get(q.module_id);
            return (
              <li
                key={q.id}
                className="rounded-xl border border-zinc-800 bg-[#1a1a1a] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {module?.title ?? q.module_id} · Q{index + 1}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenModuleQuiz(q.module_id)}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Open module →
                  </button>
                </div>
                <p className="mt-2 text-sm font-medium text-zinc-100">{q.question}</p>
                <ul className="mt-3 space-y-1.5">
                  {q.options.map((opt, i) => (
                    <li
                      key={opt}
                      className={`rounded-md px-2.5 py-1.5 text-xs ${
                        i === q.correct_index
                          ? "bg-emerald-950/50 text-emerald-200 ring-1 ring-emerald-800/40"
                          : "bg-zinc-900/60 text-zinc-400"
                      }`}
                    >
                      {opt}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs leading-relaxed text-zinc-500">{q.explanation}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-zinc-500">
          Expand to preview every question, answer, and explanation on this page.
        </p>
      )}
    </section>
  );
}
