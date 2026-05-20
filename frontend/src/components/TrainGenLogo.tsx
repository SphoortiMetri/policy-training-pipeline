interface TrainGenLogoProps {
  showVersion?: boolean;
  className?: string;
}

export default function TrainGenLogo({ showVersion = true, className = "" }: TrainGenLogoProps) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-600 bg-zinc-800">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
            <rect x="1" y="1" width="5" height="5" rx="1" fill="currentColor" className="text-zinc-300" />
            <rect x="8" y="1" width="5" height="5" rx="1" fill="currentColor" className="text-zinc-500" />
            <rect x="1" y="8" width="5" height="5" rx="1" fill="currentColor" className="text-zinc-500" />
            <rect x="8" y="8" width="5" height="5" rx="1" fill="currentColor" className="text-zinc-300" />
          </svg>
        </span>
        <span className="text-base font-semibold tracking-tight text-white">TrainGen</span>
      </div>
      {showVersion ? (
        <span className="text-xs font-medium text-zinc-500">v0.1</span>
      ) : null}
    </div>
  );
}
