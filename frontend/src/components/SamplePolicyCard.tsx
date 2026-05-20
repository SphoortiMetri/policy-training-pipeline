import type { SamplePolicy } from "../demo/samplePolicies";

interface SamplePolicyCardProps {
  sample: SamplePolicy;
  onSelect: () => void;
}

function SampleIcon({ icon }: { icon: SamplePolicy["icon"] }) {
  const base = "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg";
  if (icon === "fintech") {
    return (
      <span className={`${base} bg-blue-500/20 text-blue-400`} aria-hidden>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        </svg>
      </span>
    );
  }
  if (icon === "industrial") {
    return (
      <span className={`${base} bg-orange-500/20 text-orange-400`} aria-hidden>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      </span>
    );
  }
  return (
    <span className={`${base} bg-emerald-500/20 text-emerald-400`} aria-hidden>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
      </svg>
    </span>
  );
}

export default function SamplePolicyCard({ sample, onSelect }: SamplePolicyCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full flex-col rounded-xl border border-zinc-800 bg-[#1a1a1a] p-4 text-left transition-colors hover:border-zinc-600 hover:bg-[#1e1e1e]"
    >
      <div className="flex items-start gap-3">
        <SampleIcon icon={sample.icon} />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-wider text-zinc-500">{sample.industry}</p>
          <p className="mt-0.5 text-sm font-semibold text-white">{sample.title}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{sample.description}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3">
        <span className="text-xs text-zinc-500">{sample.meta}</span>
        <span
          className="text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-300"
          aria-hidden
        >
          →
        </span>
      </div>
    </button>
  );
}
