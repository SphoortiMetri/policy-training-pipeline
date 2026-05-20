import { useEffect, useMemo, useRef, useState } from "react";
import type { LibraryPane, PipelineResult, ValidationFinding } from "../types";
import ModuleGrid from "./ModuleGrid";
import ModuleReader from "./ModuleReader";
import QuizOverview from "./QuizOverview";
import QuizPanel from "./QuizPanel";
import TrainGenShell from "./TrainGenShell";
import ValidationBanner from "./ValidationBanner";

interface TrainingLibraryProps {
  result: PipelineResult;
  fileName?: string;
  isDemo?: boolean;
  onScrollToItem?: (itemId: string) => void;
}

function buildFindingsByModule(result: PipelineResult): Map<string, ValidationFinding[]> {
  const map = new Map<string, ValidationFinding[]>();
  for (const module of result.modules) {
    const quizIds = new Set(
      result.quizzes.filter((q) => q.module_id === module.id).map((q) => q.id)
    );
    const findings = result.validation.findings.filter(
      (f) =>
        f.severity !== "info" &&
        (f.item_id === module.id ||
          f.item_id === module.behavior_id ||
          quizIds.has(f.item_id))
    );
    if (findings.length) map.set(module.id, findings);
  }
  return map;
}

export default function TrainingLibrary({
  result,
  fileName,
  isDemo = false,
  onScrollToItem,
}: TrainingLibraryProps) {
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [pane, setPane] = useState<LibraryPane>("module");
  const lessonRef = useRef<HTMLDivElement>(null);
  const quizRef = useRef<HTMLDivElement>(null);

  const safeResult = useMemo(
    () => ({
      ...result,
      quizzes: result.quizzes ?? [],
    }),
    [result]
  );

  const behaviorsById = useMemo(
    () => new Map(safeResult.behaviors.map((b) => [b.id, b])),
    [safeResult.behaviors]
  );
  const findingsByModuleId = useMemo(
    () => buildFindingsByModule(safeResult),
    [safeResult]
  );

  const openModule = (moduleId: string, initialPane: LibraryPane = "module") => {
    setSelectedModuleId(moduleId);
    setPane(initialPane);
  };

  useEffect(() => {
    if (!selectedModuleId) return;
    if (pane === "quiz") {
      const timer = window.setTimeout(() => {
        quizRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [selectedModuleId, pane]);

  const scrollToPane = (target: LibraryPane) => {
    setPane(target);
    const el = target === "quiz" ? quizRef.current : lessonRef.current;
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectedModule =
    safeResult.modules.find((m) => m.id === selectedModuleId) ?? null;
  const moduleQuizzes = selectedModule
    ? safeResult.quizzes.filter((q) => q.module_id === selectedModule.id)
    : [];

  const { errors, warnings } = safeResult.validation.summary;

  const handleScrollToItem = (itemId: string) => {
    if (itemId.startsWith("Q-")) {
      const num = itemId.split("-")[1];
      openModule(`M-${num}`, "quiz");
    } else if (itemId.startsWith("B-")) {
      openModule(itemId.replace("B-", "M-"), "module");
    } else if (itemId.startsWith("M-")) {
      openModule(itemId, "module");
    }
    onScrollToItem?.(itemId);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(safeResult, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(fileName ?? "training").replace(/\.pdf$/i, "")}_library.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (selectedModule) {
    return (
      <TrainGenShell className="max-w-3xl" showLogo={false}>
        <button
          type="button"
          onClick={() => {
            setSelectedModuleId(null);
            setPane("module");
          }}
          className="mb-6 text-sm text-zinc-500 hover:text-white"
        >
          ← All modules
        </button>
        <div className="mb-6 flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
          <button
            type="button"
            onClick={() => scrollToPane("module")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              pane === "module" ? "bg-white text-zinc-900" : "text-zinc-400 hover:text-white"
            }`}
          >
            Lesson
          </button>
          <button
            type="button"
            onClick={() => scrollToPane("quiz")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              pane === "quiz" ? "bg-white text-zinc-900" : "text-zinc-400 hover:text-white"
            }`}
          >
            Quiz ({moduleQuizzes.length})
          </button>
        </div>
        <div ref={lessonRef} className="scroll-mt-4">
          <ModuleReader
            module={selectedModule}
            behavior={behaviorsById.get(selectedModule.behavior_id)}
            dark
          />
        </div>
        <div ref={quizRef} className="mt-10 scroll-mt-4 border-t border-zinc-800 pt-8">
          <QuizPanel moduleTitle={selectedModule.title} quizzes={moduleQuizzes} dark />
        </div>
      </TrainGenShell>
    );
  }

  return (
    <TrainGenShell
      className="max-w-3xl"
      headerRight={
        <button
          type="button"
          onClick={exportJson}
          className="flex items-center gap-2 rounded-lg border border-zinc-600 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <path d="M12 3v12M8 11l4 4 4-4M5 21h14" />
          </svg>
          Export JSON
        </button>
      }
    >
      <h2 className="text-3xl font-semibold tracking-tight text-white">
        {safeResult.modules.length} modules ready
      </h2>
      <p className="mt-2 text-sm text-zinc-500">
        {fileName ? `From ${fileName}` : "From policy"}
        {" · "}
        {safeResult.quizzes.length} quiz questions
        {warnings + errors > 0
          ? ` · ${warnings + errors} validation ${warnings + errors === 1 ? "warning" : "warnings"}`
          : ""}
        {isDemo ? " · Sample data" : ""}
      </p>

      <div className="mt-5">
        <ValidationBanner report={safeResult.validation} onScrollToItem={handleScrollToItem} />
      </div>

      <ModuleGrid
        modules={safeResult.modules}
        quizzes={safeResult.quizzes}
        behaviorsById={behaviorsById}
        findingsByModuleId={findingsByModuleId}
        onSelectModule={(id, initialPane) => openModule(id, initialPane ?? "module")}
      />

      <QuizOverview
        modules={safeResult.modules}
        quizzes={safeResult.quizzes}
        onOpenModuleQuiz={(id) => openModule(id, "quiz")}
      />
    </TrainGenShell>
  );
}
