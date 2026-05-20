import type { ReactNode } from "react";
import TrainGenLogo from "./TrainGenLogo";

interface TrainGenShellProps {
  children: ReactNode;
  className?: string;
  headerRight?: ReactNode;
  showLogo?: boolean;
}

export default function TrainGenShell({
  children,
  className = "",
  headerRight,
  showLogo = true,
}: TrainGenShellProps) {
  return (
    <div
      className={`mx-auto w-full max-w-2xl rounded-2xl border border-zinc-800 bg-[#141414] p-6 shadow-2xl shadow-black/40 sm:p-8 ${className}`}
    >
      {showLogo ? (
        <div className="mb-8 flex items-start justify-between gap-4">
          <TrainGenLogo />
          {headerRight}
        </div>
      ) : null}
      {children}
    </div>
  );
}
