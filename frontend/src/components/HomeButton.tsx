interface HomeButtonProps {
  onClick: () => void;
  className?: string;
}

export default function HomeButton({ onClick, className = "" }: HomeButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/80 px-3 py-1.5 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:bg-zinc-800 hover:text-white ${className}`}
    >
      <span aria-hidden className="text-base leading-none">
        ⌂
      </span>
      Home
    </button>
  );
}
