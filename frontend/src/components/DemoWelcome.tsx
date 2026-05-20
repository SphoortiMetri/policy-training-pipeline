interface DemoWelcomeProps {
  onLoadDemo: () => void;
  onCreateCompany: () => void;
}

export default function DemoWelcome({ onLoadDemo, onCreateCompany }: DemoWelcomeProps) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Interview demo
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-zinc-900">
          Policy → training modules → quizzes
        </h2>
        <p className="mt-3 text-zinc-600 leading-relaxed">
          Load a sample security policy run to explore the library instantly — four
          micro-modules with scenario-based quizzes and citation validation. No API key
          or wait time.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onLoadDemo}
            className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-teal-700"
          >
            View sample output
          </button>
          <button
            type="button"
            onClick={onCreateCompany}
            className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Create a new company
          </button>
        </div>
      </div>

      <ul className="mt-8 grid gap-4 sm:grid-cols-3 text-sm text-zinc-600">
        <li className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="font-medium text-zinc-800">3-agent pipeline</p>
          <p className="mt-1">Extract behaviors → modules → quizzes</p>
        </li>
        <li className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="font-medium text-zinc-800">Deterministic validators</p>
          <p className="mt-1">Citations, linkage, grounding checks</p>
        </li>
        <li className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="font-medium text-zinc-800">Ready to deploy</p>
          <p className="mt-1">Review cards before assigning training</p>
        </li>
      </ul>
    </div>
  );
}
