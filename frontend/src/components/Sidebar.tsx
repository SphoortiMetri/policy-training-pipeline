import ModelSelector from "./ModelSelector";
import type { Company, LlmProviderId, PolicyRecord } from "../types";

interface SidebarProps {
  companies: Company[];
  selectedCompanyId: string | null;
  policies: PolicyRecord[];
  selectedPolicyId: string | null;
  pipelineRunning?: boolean;
  onProviderChange?: (provider: LlmProviderId) => void;
  onSelectCompany: (id: string) => void;
  onCreateCompany: () => void;
  onLoadDemo: () => void;
  onGoHome: () => void;
  onUploadPolicy: () => void;
  onSelectPolicy: (id: string) => void;
}

function policyStatusLabel(status: PolicyRecord["status"]): string {
  switch (status) {
    case "pending":
      return "Pending";
    case "running":
      return "Running…";
    case "complete":
      return "Ready";
    case "failed":
      return "Failed";
  }
}

export default function Sidebar({
  companies,
  selectedCompanyId,
  policies,
  selectedPolicyId,
  pipelineRunning = false,
  onProviderChange,
  onSelectCompany,
  onCreateCompany,
  onLoadDemo,
  onGoHome,
  onUploadPolicy,
  onSelectPolicy,
}: SidebarProps) {
  const selectedCompany = companies.find((c) => c.id === selectedCompanyId);

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-zinc-800 bg-[#0f0f0f]">
      <div className="border-b border-zinc-800 px-4 py-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Library
        </p>
        <p className="mt-1 text-sm font-medium text-zinc-200">Companies & policies</p>
      </div>

      <ModelSelector
        variant="sidebar"
        disabled={pipelineRunning}
        onProviderChange={onProviderChange}
      />

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <button
          type="button"
          onClick={onGoHome}
          className="mb-2 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          <span aria-hidden>⌂</span>
          Home
        </button>
        <button
          type="button"
          onClick={onLoadDemo}
          className="mb-2 flex w-full items-center gap-2 rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2.5 text-left text-sm font-medium text-white hover:bg-zinc-700"
        >
          <span aria-hidden>◆</span>
          View sample output
        </button>
        <button
          type="button"
          onClick={onCreateCompany}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-300 hover:bg-zinc-800"
        >
          <span className="text-lg leading-none">+</span>
          Create a new company
        </button>

        {companies.length > 0 && (
          <div className="mt-6">
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Companies
            </p>
            <ul className="mt-2 space-y-0.5">
              {companies.map((company) => (
                <li key={company.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCompany(company.id)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      selectedCompanyId === company.id
                        ? "bg-zinc-800 font-medium text-white"
                        : "text-zinc-400 hover:bg-zinc-900"
                    }`}
                  >
                    {company.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {selectedCompany && (
          <div className="mt-6">
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Policies
            </p>
            <button
              type="button"
              onClick={onUploadPolicy}
              className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-300 hover:bg-zinc-800"
            >
              <span className="text-lg leading-none">+</span>
              Upload a policy
            </button>
            {policies.length > 0 && (
              <ul className="mt-2 space-y-0.5">
                {policies.map((policy) => (
                  <li key={policy.id}>
                    <button
                      type="button"
                      onClick={() => onSelectPolicy(policy.id)}
                      className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${
                        selectedPolicyId === policy.id
                          ? "bg-zinc-800 ring-1 ring-zinc-600"
                          : "hover:bg-zinc-900"
                      }`}
                    >
                      <p className="truncate text-sm font-medium text-zinc-200">
                        {policy.fileName}
                      </p>
                      <p
                        className={`mt-0.5 text-xs ${
                          policy.status === "complete"
                            ? "text-emerald-400"
                            : policy.status === "failed"
                              ? "text-red-400"
                              : policy.status === "running"
                                ? "text-zinc-300"
                                : "text-zinc-500"
                        }`}
                      >
                        {policyStatusLabel(policy.status)}
                        {policy.lastRunCostUsd != null && policy.status === "complete"
                          ? ` · $${policy.lastRunCostUsd < 0.01 ? policy.lastRunCostUsd.toFixed(4) : policy.lastRunCostUsd.toFixed(2)}`
                          : ""}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {policies.length === 0 && (
              <p className="mt-3 px-3 text-xs text-zinc-400">No policies yet</p>
            )}
          </div>
        )}
      </nav>
    </aside>
  );
}
