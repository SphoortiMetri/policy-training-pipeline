import { useRef } from "react";

interface UploaderProps {
  disabled?: boolean;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}

export default function Uploader({ disabled, multiple = true, onFiles }: UploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const pdfs = Array.from(files).filter((f) => f.name.toLowerCase().endsWith(".pdf"));
    if (pdfs.length === 0) {
      alert("Please upload PDF file(s).");
      return;
    }
    if (pdfs.length < files.length) {
      alert("Only PDF files were added; other file types were skipped.");
    }
    onFiles(pdfs);
  };

  return (
    <div
      className={`rounded-xl border border-dashed px-6 py-12 text-center transition-colors ${
        disabled
          ? "cursor-not-allowed border-zinc-800 bg-[#0f0f0f] opacity-50"
          : "cursor-pointer border-zinc-700 bg-[#0f0f0f] hover:border-zinc-500"
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => {
        if (!disabled && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        disabled={disabled}
        multiple={multiple}
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-400">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
          <path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3" />
        </svg>
      </div>
      <p className="text-base font-medium text-white">Drop your policy PDFs here</p>
      <p className="mt-2 text-sm text-zinc-500">
        One or more PDFs — combined into a single training library (150k char limit)
      </p>
      <button
        type="button"
        disabled={disabled}
        className="mt-6 rounded-lg border border-zinc-600 bg-transparent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50"
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) inputRef.current?.click();
        }}
      >
        Choose file
      </button>
    </div>
  );
}
