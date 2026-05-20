export type PipelineStage = "idle" | "running" | "complete";

export type PolicyStatus = "pending" | "running" | "complete" | "failed";

export type LibraryPane = "module" | "quiz";

export type ValidationSeverity = "error" | "warning" | "info";
export type ValidationStage = "citation" | "linkage" | "grounding";

export interface Company {
  id: string;
  name: string;
  createdAt: string;
}

export interface PolicyRecord {
  id: string;
  companyId?: string;
  fileName: string;
  fileNames?: string[];
  documentCount?: number;
  status: PolicyStatus;
  result?: PipelineResult;
  createdAt?: string;
  lastRunCostUsd?: number | null;
  lastRunTokens?: number | null;
  completedAt?: string | null;
  llmModel?: string | null;
}

export interface CostHistoryRun {
  runId: string;
  policyId: string;
  policyName: string;
  completedAt: string;
  llmProvider: string;
  llmModel: string;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  totalCostUsd: number;
  status: string;
}

export interface CostHistory {
  companyId: string;
  totalCostUsd: number;
  totalTokens: number;
  runs: CostHistoryRun[];
}

export interface Behavior {
  id: string;
  behavior: string;
  source_quote: string;
  source_section: string;
  impact: number;
  frequency: number;
  ambiguity: number;
  priority_score: number;
}

export interface Module {
  id: string;
  behavior_id: string;
  title: string;
  hook: string;
  key_points: string[];
  scenario: string;
  duration_sec: number;
  citation: string;
}

export interface QuizQuestion {
  id: string;
  module_id: string;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
  tests_behavior_id: string;
}

export interface ValidationFinding {
  severity: ValidationSeverity;
  stage: ValidationStage;
  item_id: string;
  message: string;
  details: string | null;
}

export interface ValidationReport {
  findings: ValidationFinding[];
  summary: {
    errors: number;
    warnings: number;
    info: number;
    items_checked: number;
  };
}

export interface PipelineResult {
  behaviors: Behavior[];
  modules: Module[];
  quizzes: QuizQuestion[];
  validation: ValidationReport;
  usage?: UsageSummary | null;
}

export interface StepUsageRecord {
  step_id: string;
  label: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cost_usd: number;
  model?: string | null;
  provider?: string | null;
  llm_call: boolean;
}

export interface UsageSummary {
  provider: string;
  model: string;
  pricing_tier: string;
  pricing_note: string;
  steps: StepUsageRecord[];
  total_input_tokens: number;
  total_output_tokens: number;
  total_tokens: number;
  total_cost_usd: number;
  llm_calls: number;
}

export interface StatusEvent {
  stage: string;
  current?: number;
  total?: number;
  error?: string;
  usage?: UsageSummary;
}

export type LlmProviderId = "groq" | "gemini" | "ollama" | "anthropic";

export interface LlmProviderInfo {
  id: LlmProviderId;
  label: string;
  model: string;
  configured: boolean;
  hint: string;
}

export interface LlmSettings {
  current: LlmProviderId;
  label: string;
  providers: LlmProviderInfo[];
}

export type MainView =
  | "welcome"
  | "create-company"
  | "upload-policy"
  | "processing"
  | "library";
