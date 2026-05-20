import { useRef } from "react";
import { SAMPLE_POLICIES, type SampleId } from "../demo/samplePolicies";
import SamplePolicyCard from "./SamplePolicyCard";
import TrainGenLogo from "./TrainGenLogo";

interface UploadCompany {
  id: string;
  name: string;
}

interface LandingPageProps {
  disabled?: boolean;
  uploadCompany?: UploadCompany | null;
  companies?: UploadCompany[];
  onCreateCompany?: () => void;
  onSelectUploadCompany?: (companyId: string) => void;
  pendingPolicy?: {
    fileName: string;
    documentCount?: number;
    fileNames?: string[];
  } | null;
  onSelectSample: (id: SampleId) => void;
  onUpload: (files: File[]) => void;
  onGenerate?: () => void;
  showGenerate?: boolean;
}

function UploadIcon() {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-400">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
        <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
      </svg>
    </span>
  );
}

export default function LandingPage({
  disabled = false,
  uploadCompany = null,
  companies = [],
  onCreateCompany,
  onSelectUploadCompany,
  pendingPolicy = null,
  onSelectSample,
  onUpload,
  onGenerate,
  showGenerate = false,
}: LandingPageProps) {
  const uploadReady = Boolean(uploadCompany) && !disabled;
  const inputRef = useRef<HTMLInputElement>(null);
  const processRef = useRef<HTMLDivElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files?.length || !uploadReady) return;
    const pdfs = Array.from(files).filter((f) => f.name.toLowerCase().endsWith(".pdf"));
    if (pdfs.length === 0) {
      alert("Please upload PDF file(s).");
      return;
    }
    onUpload(pdfs);
  };

  const scrollToHowItWorks = () => {
    processRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="mx-auto w-full max-w-3xl rounded-2xl border border-zinc-800 bg-[#141414] p-6 shadow-2xl shadow-black/40 sm:p-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <TrainGenLogo showVersion={false} />
        <button
          type="button"
          onClick={scrollToHowItWorks}
          className="text-sm text-zinc-500 transition-colors hover:text-zinc-300"
        >
          How it works
        </button>
      </div>

      <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[1.65rem] sm:leading-snug">
        Turn any security policy into a training library
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-500">
        Three AI agents extract behaviors from your policy, write training modules for each one, and
        generate quizzes. Every module is grounded in a specific clause.
      </p>

      <p className="mt-8 text-xs font-medium uppercase tracking-wider text-zinc-600">
        Try it on a sample policy
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {SAMPLE_POLICIES.map((sample) => (
          <SamplePolicyCard
            key={sample.id}
            sample={sample}
            onSelect={() => onSelectSample(sample.id)}
          />
        ))}
      </div>

      <div className="relative my-8 flex items-center">
        <div className="h-px flex-1 bg-zinc-800" />
        <span className="px-4 text-xs font-medium uppercase tracking-wider text-zinc-600">or</span>
        <div className="h-px flex-1 bg-zinc-800" />
      </div>
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-600">
        Upload your own policy
      </p>

      <div className="mt-3 rounded-xl border border-zinc-800 bg-[#0f0f0f] p-4 sm:p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          Step 1 — Company
        </p>
        {uploadCompany ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-200">
              Uploading for <strong className="text-white">{uploadCompany.name}</strong>
            </p>
            {companies.length > 1 && onSelectUploadCompany ? (
              <select
                value={uploadCompany.id}
                onChange={(e) => onSelectUploadCompany(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-zinc-500">
              Create a company workspace first, then add your policy PDFs.
            </p>
            {companies.length > 1 && onSelectUploadCompany ? (
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) onSelectUploadCompany(e.target.value);
                }}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              >
                <option value="" disabled>
                  Select an existing company…
                </option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : null}
            {onCreateCompany ? (
              <button
                type="button"
                onClick={onCreateCompany}
                disabled={disabled}
                className="rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-50"
              >
                Create company
              </button>
            ) : null}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Step 2 — Policy PDFs
      </p>
      <div
        className={`mt-3 flex flex-col gap-4 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5 ${
          uploadReady
            ? "border-zinc-700 bg-[#0f0f0f]"
            : "cursor-not-allowed border-zinc-800 bg-zinc-950/50 opacity-60"
        }`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (uploadReady) handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          disabled={!uploadReady}
          multiple
          onChange={(e) => handleFiles(e.target.files)}
        />
        <UploadIcon />
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-sm font-medium text-white">Drop your policy PDFs here</p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {uploadReady
              ? "PDF only, up to 150,000 characters — combined into one library"
              : "Complete step 1 to enable upload"}
          </p>
        </div>
        <button
          type="button"
          disabled={!uploadReady}
          onClick={() => uploadReady && inputRef.current?.click()}
          className="shrink-0 rounded-lg border border-zinc-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50"
        >
          Browse
        </button>
      </div>


      {showGenerate && pendingPolicy && onGenerate ? (
        <div className="mt-6 rounded-xl border border-zinc-700 bg-zinc-900/50 px-4 py-4 text-center">
          <p className="text-sm text-zinc-300">
            <strong className="text-white">
              {(pendingPolicy.documentCount ?? 1) > 1
                ? `${pendingPolicy.documentCount} PDFs`
                : pendingPolicy.fileName}
            </strong>{" "}
            ready to process
          </p>
          {(pendingPolicy.fileNames?.length ?? 0) > 1 ? (
            <ul className="mx-auto mt-2 max-w-sm text-left text-xs text-zinc-500">
              {pendingPolicy.fileNames!.map((name) => (
                <li key={name} className="truncate">
                  · {name}
                </li>
              ))}
            </ul>
          ) : null}
          <button
            type="button"
            onClick={onGenerate}
            className="mt-3 rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
          >
            Generate training modules
          </button>
        </div>
      ) : null}

      <div
        ref={processRef}
        className="mt-10 grid gap-6 border-t border-zinc-800 pt-8 sm:grid-cols-3"
      >
        <div>
          <p className="text-sm font-medium text-zinc-300">
            <span className="mr-1.5 text-zinc-500">①</span>
            Extract
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Agent finds every trainable behavior
          </p>
        </div>
        <div>
          <p className="text-sm font-medium text-zinc-300">
            <span className="mr-1.5 text-zinc-500">②</span>
            Generate
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Module + quiz for each behavior
          </p>
        </div>
        <div>
          <p className="text-sm font-medium text-zinc-300">
            <span className="mr-1.5 text-zinc-500">③</span>
            Validate
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Citation + grounding checks
          </p>
        </div>
      </div>
    </div>
  );
}
