import type { Behavior, Module } from "../types";

interface ModuleReaderProps {
  module: Module;
  behavior?: Behavior;
  dark?: boolean;
}

export default function ModuleReader({ module, behavior, dark = false }: ModuleReaderProps) {
  return (
    <article className="max-w-2xl">
      <header>
        <h2 className={`text-2xl font-semibold ${dark ? "text-white" : "text-zinc-900"}`}>
          {module.title}
        </h2>
        <p className={`mt-1 text-sm ${dark ? "text-zinc-500" : "text-zinc-500"}`}>
          {module.duration_sec} second read
          {behavior ? ` · Priority ${behavior.priority_score}` : ""}
        </p>
      </header>

      <p
        className={`mt-6 text-base italic leading-relaxed ${
          dark ? "text-zinc-400" : "text-zinc-600"
        }`}
      >
        {module.hook}
      </p>

      <section className="mt-8">
        <h3
          className={`text-sm font-semibold uppercase tracking-wide ${
            dark ? "text-zinc-500" : "text-zinc-500"
          }`}
        >
          Key points
        </h3>
        <ul className="mt-3 space-y-3">
          {module.key_points.map((point) => (
            <li
              key={point}
              className={`flex gap-3 rounded-lg border px-4 py-3 text-sm ${
                dark
                  ? "border-zinc-800 bg-zinc-900/50 text-zinc-200"
                  : "border-zinc-100 bg-zinc-50 text-zinc-800"
              }`}
            >
              <span className={`font-medium ${dark ? "text-emerald-400" : "text-teal-600"}`}>
                •
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h3
          className={`text-sm font-semibold uppercase tracking-wide ${
            dark ? "text-zinc-500" : "text-zinc-500"
          }`}
        >
          Scenario
        </h3>
        <p className={`mt-3 text-sm leading-relaxed ${dark ? "text-zinc-300" : "text-zinc-700"}`}>
          {module.scenario}
        </p>
      </section>

      {behavior ? (
        <p className={`mt-8 text-xs ${dark ? "text-zinc-500" : "text-zinc-400"}`}>
          Trained behavior: {behavior.behavior}
        </p>
      ) : null}

      <p className={`mt-4 text-xs ${dark ? "text-zinc-600" : "text-zinc-400"}`}>
        Policy source: {module.citation}
      </p>
    </article>
  );
}
