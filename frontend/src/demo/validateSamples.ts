import type { PipelineResult } from "../types";
import { SAMPLE_POLICIES } from "./samplePolicies";

export function validatePipelineResult(name: string, result: PipelineResult): string[] {
  const errors: string[] = [];
  const moduleIds = new Set(result.modules.map((m) => m.id));
  const behaviorIds = new Set(result.behaviors.map((b) => b.id));

  if (result.modules.length === 0) {
    errors.push(`${name}: no modules`);
  }

  for (const mod of result.modules) {
    if (!behaviorIds.has(mod.behavior_id)) {
      errors.push(`${name}: module ${mod.id} references missing behavior ${mod.behavior_id}`);
    }
    if (!mod.title.trim() || !mod.hook.trim()) {
      errors.push(`${name}: module ${mod.id} has empty title or hook`);
    }
  }

  const quizzes = result.quizzes ?? [];
  if (quizzes.length === 0) {
    errors.push(`${name}: no quizzes`);
  }

  for (const quiz of quizzes) {
    if (!moduleIds.has(quiz.module_id)) {
      errors.push(`${name}: quiz ${quiz.id} references missing module ${quiz.module_id}`);
    }
    if (!behaviorIds.has(quiz.tests_behavior_id)) {
      errors.push(
        `${name}: quiz ${quiz.id} references missing behavior ${quiz.tests_behavior_id}`
      );
    }
    if (quiz.options.length < 2) {
      errors.push(`${name}: quiz ${quiz.id} needs at least 2 options`);
    }
    if (quiz.correct_index < 0 || quiz.correct_index >= quiz.options.length) {
      errors.push(`${name}: quiz ${quiz.id} has invalid correct_index`);
    }
  }

  for (const mod of result.modules) {
    const count = quizzes.filter((q) => q.module_id === mod.id).length;
    if (count === 0) {
      errors.push(`${name}: module ${mod.id} (${mod.title}) has no quizzes`);
    }
  }

  return errors;
}

/** Throws if any sample library is incomplete. Called at import time in dev/build. */
export function assertAllSamplesValid(): void {
  const allErrors: string[] = [];
  for (const sample of SAMPLE_POLICIES) {
    allErrors.push(...validatePipelineResult(sample.title, sample.result));
  }
  if (allErrors.length > 0) {
    throw new Error(`Invalid sample data:\n${allErrors.join("\n")}`);
  }
}
