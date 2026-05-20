import type { QuizQuestion } from "../types";

interface QuizPanelProps {
  moduleTitle: string;
  quizzes: QuizQuestion[];
  dark?: boolean;
}

export default function QuizPanel({ moduleTitle, quizzes, dark = false }: QuizPanelProps) {
  if (quizzes.length === 0) {
    return <p className={`text-sm ${dark ? "text-zinc-500" : "text-zinc-500"}`}>No quiz questions for this module.</p>;
  }

  return (
    <div className="max-w-2xl space-y-8">
      <p className={`text-sm ${dark ? "text-zinc-500" : "text-zinc-600"}`}>
        Quiz for{" "}
        <strong className={dark ? "text-white" : "text-zinc-800"}>{moduleTitle}</strong> —{" "}
        {quizzes.length} question{quizzes.length === 1 ? "" : "s"}
      </p>
      {quizzes.map((q, index) => (
        <section
          key={q.id}
          className={`rounded-xl border p-5 ${
            dark
              ? "border-zinc-800 bg-zinc-900/40"
              : "border-zinc-200 bg-white shadow-sm"
          }`}
        >
          <p className={`text-xs font-medium ${dark ? "text-zinc-500" : "text-zinc-400"}`}>
            Question {index + 1}
          </p>
          <p className={`mt-2 font-medium ${dark ? "text-white" : "text-zinc-900"}`}>{q.question}</p>
          <ul className="mt-4 space-y-2">
            {q.options.map((opt, i) => (
              <li
                key={opt}
                className={`rounded-lg border px-3 py-2 text-sm ${
                  i === q.correct_index
                    ? dark
                      ? "border-emerald-800/60 bg-emerald-950/40 font-medium text-emerald-200"
                      : "border-teal-200 bg-teal-50 font-medium text-teal-900"
                    : dark
                      ? "border-zinc-800 bg-zinc-900/30 text-zinc-300"
                      : "border-zinc-100 bg-zinc-50 text-zinc-700"
                }`}
              >
                {opt}
              </li>
            ))}
          </ul>
          <p className={`mt-4 text-sm leading-relaxed ${dark ? "text-zinc-400" : "text-zinc-600"}`}>
            {q.explanation}
          </p>
        </section>
      ))}
    </div>
  );
}
