import { useCallback, useEffect, useState } from "react";
import {
  checkHealth,
  createCompany as apiCreateCompany,
  fetchCompanies,
  fetchPolicies,
  fetchPolicy,
  runPolicy,
  uploadPolicies,
} from "./api/client";
import AgentStatus from "./components/AgentStatus";
import CreateCompanyForm from "./components/CreateCompanyForm";
import ModelSelector from "./components/ModelSelector";
import Sidebar from "./components/Sidebar";
import TrainingLibrary from "./components/TrainingLibrary";
import HomeButton from "./components/HomeButton";
import LandingPage from "./components/LandingPage";
import TrainGenShell from "./components/TrainGenShell";
import UsagePanel from "./components/UsagePanel";
import { DEMO_COMPANY_ID, DEMO_POLICY_ID } from "./demo/demoData";
import { getSampleById, type SampleId } from "./demo/samplePolicies";
import type {
  Company,
  LlmProviderId,
  MainView,
  PipelineResult,
  PolicyRecord,
  StatusEvent,
  UsageSummary,
} from "./types";

export default function App() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [policiesByCompany, setPoliciesByCompany] = useState<Record<string, PolicyRecord[]>>(
    {}
  );
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);
  const [mainView, setMainView] = useState<MainView>("welcome");

  const [status, setStatus] = useState<StatusEvent>({ stage: "queued" });
  const [error, setError] = useState<string | null>(null);
  const [llmProvider, setLlmProvider] = useState<LlmProviderId>("groq");
  const [liveUsage, setLiveUsage] = useState<UsageSummary | null>(null);
  const [supabaseReady, setSupabaseReady] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  const selectedCompany = companies.find((c) => c.id === selectedCompanyId);
  const policies = selectedCompanyId ? policiesByCompany[selectedCompanyId] ?? [] : [];
  const selectedPolicy = policies.find((p) => p.id === selectedPolicyId);
  const isDemoCompany =
    selectedCompanyId === DEMO_COMPANY_ID ||
    Boolean(selectedCompanyId?.startsWith("sample-"));

  const realCompanies = companies.filter(
    (c) => !c.id.startsWith("demo-") && !c.id.startsWith("sample-")
  );

  const uploadCompany = (() => {
    if (
      selectedCompanyId &&
      realCompanies.some((c) => c.id === selectedCompanyId)
    ) {
      return realCompanies.find((c) => c.id === selectedCompanyId) ?? null;
    }
    if (realCompanies.length === 1) return realCompanies[0];
    return null;
  })();

  const refreshPolicies = useCallback(async (companyId: string) => {
    if (companyId.startsWith("demo-") || companyId.startsWith("sample-")) return;
    const list = await fetchPolicies(companyId);
    setPoliciesByCompany((prev) => ({ ...prev, [companyId]: list }));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const health = await checkHealth();
        if (!cancelled) setSupabaseReady(health.supabase);
        if (health.supabase) {
          try {
            const list = await fetchCompanies();
            if (!cancelled) setCompanies(list);
          } catch {
            if (!cancelled) setSupabaseReady(false);
          }
        }
      } catch {
        if (!cancelled) setSupabaseReady(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updatePolicy = useCallback(
    (companyId: string, policyId: string, patch: Partial<PolicyRecord>) => {
      setPoliciesByCompany((prev) => ({
        ...prev,
        [companyId]: (prev[companyId] ?? []).map((p) =>
          p.id === policyId ? { ...p, ...patch } : p
        ),
      }));
    },
    []
  );

  const runPipelineForPolicy = useCallback(
    (companyId: string, policyId: string): Promise<void> => {
      setMainView("processing");
      setError(null);
      setLiveUsage(null);
      setStatus({ stage: "queued" });
      updatePolicy(companyId, policyId, { status: "running" });

      return new Promise((resolve, reject) => {
        runPolicy(policyId, llmProvider)
          .then(({ job_id: jobId }) => {
            const es = new EventSource(`/api/jobs/${jobId}/stream`);

            es.addEventListener("status", (event) => {
              const data = JSON.parse((event as MessageEvent).data) as StatusEvent;
              setStatus(data);
              if (data.usage) setLiveUsage(data.usage);
              if (data.stage === "failed" && data.error) {
                setError(data.error);
              }
            });

            es.addEventListener("complete", async (event) => {
              es.close();
              const payload = JSON.parse((event as MessageEvent).data) as {
                status: string;
                error?: string;
              };
              if (payload.status === "failed") {
                let message = payload.error ?? "Pipeline failed";
                if (!payload.error) {
                  try {
                    const errRes = await fetch(`/api/jobs/${jobId}/result`);
                    const body = await errRes.json().catch(() => ({}));
                    if (typeof body.detail === "string") message = body.detail;
                  } catch {
                    /* use default */
                  }
                }
                setError(message);
                updatePolicy(companyId, policyId, { status: "failed" });
                setMainView("upload-policy");
                void refreshPolicies(companyId);
                reject(new Error(message));
                return;
              }
              try {
                const resultRes = await fetch(`/api/jobs/${jobId}/result`);
                if (!resultRes.ok) {
                  const body = await resultRes.json().catch(() => ({}));
                  throw new Error(
                    typeof body.detail === "string" ? body.detail : "Could not fetch results"
                  );
                }
                const pipelineResult = (await resultRes.json()) as PipelineResult;
                updatePolicy(companyId, policyId, {
                  status: "complete",
                  result: pipelineResult,
                });
                setMainView("library");
                setStatus({ stage: "done" });
                if (pipelineResult.usage) setLiveUsage(pipelineResult.usage);
                await refreshPolicies(companyId);
                resolve();
              } catch (err) {
                const message =
                  err instanceof Error ? err.message : "Failed to load results";
                setError(message);
                updatePolicy(companyId, policyId, { status: "failed" });
                setMainView("upload-policy");
                void refreshPolicies(companyId);
                reject(err);
              }
            });

            es.onerror = () => {
              es.close();
              setError("Lost connection to pipeline stream");
              updatePolicy(companyId, policyId, { status: "failed" });
              setMainView("upload-policy");
              void refreshPolicies(companyId);
              reject(new Error("Stream error"));
            };
          })
          .catch((err) => {
            const message = err instanceof Error ? err.message : "Failed to start pipeline";
            setError(message);
            updatePolicy(companyId, policyId, { status: "failed" });
            setMainView("upload-policy");
            reject(err);
          });
      });
    },
    [updatePolicy, llmProvider, refreshPolicies]
  );

  const goHome = useCallback(() => {
    setMainView("welcome");
    setSelectedPolicyId(null);
    setError(null);
  }, []);

  const loadSample = useCallback((sampleId: SampleId) => {
    const sample = getSampleById(sampleId);
    if (!sample) return;

    setCompanies((prev) => {
      if (prev.some((c) => c.id === sample.companyId)) return prev;
      return [
        ...prev,
        {
          id: sample.companyId,
          name: sample.companyName,
          createdAt: new Date().toISOString(),
        },
      ];
    });
    setPoliciesByCompany((prev) => {
      const existing = prev[sample.companyId] ?? [];
      const rest = existing.filter((p) => p.id !== sample.policyId);
      return {
        ...prev,
        [sample.companyId]: [
          ...rest,
          {
            id: sample.policyId,
            companyId: sample.companyId,
            fileName: sample.fileName,
            status: "complete",
            result: sample.result,
          },
        ],
      };
    });
    setSelectedCompanyId(sample.companyId);
    setSelectedPolicyId(sample.policyId);
    setMainView("library");
    setStatus({ stage: "done" });
    setError(null);
    if (sample.result.usage) setLiveUsage(sample.result.usage);
  }, []);

  const handleCreateCompany = async (name: string) => {
    if (!supabaseReady) {
      setError("Supabase is not configured on the backend.");
      return;
    }
    try {
      const company = await apiCreateCompany(name);
      setCompanies((prev) => [...prev, company]);
      setPoliciesByCompany((prev) => ({ ...prev, [company.id]: [] }));
      setSelectedCompanyId(company.id);
      setSelectedPolicyId(null);
      setMainView("upload-policy");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create company");
    }
  };

  const handleUploadFiles = async (files: File[]) => {
    if (!supabaseReady) {
      setError("Supabase is not configured on the backend.");
      return;
    }

    if (!uploadCompany) {
      setError("Create a company first, then upload your policy PDFs.");
      setMainView("create-company");
      return;
    }

    setError(null);
    try {
      const companyId = uploadCompany.id;
      const policy = await uploadPolicies(companyId, files);
      setPoliciesByCompany((prev) => ({
        ...prev,
        [companyId]: [...(prev[companyId] ?? []), policy],
      }));
      setSelectedCompanyId(companyId);
      setSelectedPolicyId(policy.id);
      setMainView("upload-policy");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  };

  const processSelectedPolicy = () => {
    if (!selectedCompanyId || !selectedPolicyId || isDemoCompany) return;
    void runPipelineForPolicy(selectedCompanyId, selectedPolicyId).catch(() => {});
  };

  const handleSelectCompany = async (id: string) => {
    setSelectedCompanyId(id);
    setSelectedPolicyId(null);
    setMainView(id.startsWith("sample-") ? "welcome" : "upload-policy");
    setError(null);
    setLiveUsage(null);
    if (id.startsWith("demo-") || id.startsWith("sample-")) return;
    try {
      await refreshPolicies(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load policies");
    }
  };

  const handleSelectPolicy = async (policyId: string) => {
    setSelectedPolicyId(policyId);
    const policy = policies.find((p) => p.id === policyId);
    if (!policy) return;

    setError(null);

    if (policyId === DEMO_POLICY_ID) {
      setMainView("library");
      setStatus({ stage: "done" });
      if (policy.result?.usage) setLiveUsage(policy.result.usage);
      return;
    }

    if (policy.status === "running") {
      setMainView("processing");
      return;
    }

    if (policy.status === "complete") {
      try {
        const full = await fetchPolicy(policyId);
        updatePolicy(selectedCompanyId!, policyId, {
          status: full.status,
          result: full.result,
        });
        if (full.result?.usage) setLiveUsage(full.result.usage);
        setMainView("library");
        setStatus({ stage: "done" });
      } catch (err) {
        if (policy.result) {
          setMainView("library");
          setStatus({ stage: "done" });
        } else {
          setError(err instanceof Error ? err.message : "Failed to load policy");
          setMainView("upload-policy");
        }
      }
      return;
    }

    setMainView("upload-policy");
  };

  const pipelineResult = selectedPolicy?.result ?? null;
  const isRunning = selectedPolicy?.status === "running";
  const displayUsage = pipelineResult?.usage ?? liveUsage;
  const showUsagePanel =
    mainView === "processing" || mainView === "library" || Boolean(displayUsage);
  const showSidebar = mainView !== "welcome";

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-zinc-100">
      {showSidebar ? (
      <Sidebar
        companies={companies}
        selectedCompanyId={selectedCompanyId}
        policies={policies}
        selectedPolicyId={selectedPolicyId}
        pipelineRunning={isRunning}
        onProviderChange={setLlmProvider}
        onSelectCompany={(id) => void handleSelectCompany(id)}
        onCreateCompany={() => {
          setMainView("create-company");
          setError(null);
        }}
        onLoadDemo={() => loadSample("breeze")}
        onGoHome={goHome}
        onUploadPolicy={() => {
          if (selectedCompanyId) {
            setMainView("upload-policy");
            setError(null);
          }
        }}
        onSelectPolicy={(id) => void handleSelectPolicy(id)}
      />
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col items-center overflow-y-auto px-4 py-10 sm:px-8">
            {loading && (
              <p className="text-center text-sm text-zinc-500">Loading…</p>
            )}

            {error && (
              <div className="mb-6 w-full max-w-2xl rounded-lg border border-red-900/50 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                {error}
              </div>
            )}

            {!loading && mainView !== "welcome" && (
              <div className="mb-6 flex w-full max-w-3xl justify-start">
                <HomeButton onClick={goHome} />
              </div>
            )}

            {!loading && mainView === "welcome" && (
              <>
                <LandingPage
                  disabled={!supabaseReady || isRunning}
                  uploadCompany={uploadCompany}
                  companies={realCompanies}
                  onCreateCompany={() => {
                    setMainView("create-company");
                    setError(null);
                  }}
                  onSelectUploadCompany={(id) => {
                    setSelectedCompanyId(id);
                    setError(null);
                  }}
                  pendingPolicy={
                    selectedPolicy?.status === "pending"
                      ? {
                          fileName: selectedPolicy.fileName,
                          documentCount: selectedPolicy.documentCount,
                          fileNames: selectedPolicy.fileNames,
                        }
                      : null
                  }
                  showGenerate={selectedPolicy?.status === "pending"}
                  onSelectSample={loadSample}
                  onUpload={(files) => void handleUploadFiles(files)}
                  onGenerate={processSelectedPolicy}
                />
                {supabaseReady === false && (
                  <p className="mt-4 max-w-3xl text-center text-xs text-amber-400/90">
                    Supabase not configured — add keys to backend/.env to save uploads.
                  </p>
                )}
              </>
            )}

            {mainView === "create-company" && (
              <TrainGenShell>
                <CreateCompanyForm
                  onSubmit={(name) => void handleCreateCompany(name)}
                  onCancel={() => setMainView(selectedCompanyId ? "upload-policy" : "welcome")}
                  dark
                />
              </TrainGenShell>
            )}

            {mainView === "upload-policy" && selectedCompany && !isRunning && (
              <div className="w-full max-w-3xl">
                <p className="mb-4 text-center text-sm text-zinc-500">{selectedCompany.name}</p>
                <div className="mb-6 rounded-xl border border-zinc-800 bg-[#141414] p-4">
                  <ModelSelector
                    variant="card"
                    disabled={isRunning || isDemoCompany}
                    onProviderChange={setLlmProvider}
                  />
                </div>
                <LandingPage
                  disabled={isRunning || !supabaseReady || isDemoCompany}
                  uploadCompany={isDemoCompany ? null : uploadCompany}
                  companies={realCompanies}
                  onCreateCompany={() => {
                    setMainView("create-company");
                    setError(null);
                  }}
                  onSelectUploadCompany={(id) => {
                    setSelectedCompanyId(id);
                    setError(null);
                  }}
                  pendingPolicy={
                    selectedPolicy?.status === "pending"
                      ? {
                          fileName: selectedPolicy.fileName,
                          documentCount: selectedPolicy.documentCount,
                          fileNames: selectedPolicy.fileNames,
                        }
                      : null
                  }
                  showGenerate={selectedPolicy?.status === "pending"}
                  onSelectSample={loadSample}
                  onUpload={(files) => void handleUploadFiles(files)}
                  onGenerate={processSelectedPolicy}
                />
              </div>
            )}

            {mainView === "processing" && isRunning && (
              <TrainGenShell className="max-w-2xl">
                <AgentStatus status={status} fileName={selectedPolicy?.fileName} />
              </TrainGenShell>
            )}

            {mainView === "library" &&
              pipelineResult &&
              selectedPolicy?.status === "complete" && (
                <TrainingLibrary
                  key={selectedPolicy.id}
                  result={pipelineResult}
                  fileName={selectedPolicy.fileName}
                  isDemo={isDemoCompany}
                />
              )}
        </main>

        <UsagePanel
          usage={displayUsage}
          companyId={isDemoCompany ? null : selectedCompanyId}
          visible={showUsagePanel}
          dark
        />
      </div>
    </div>
  );
}
