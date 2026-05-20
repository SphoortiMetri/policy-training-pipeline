import { useCallback, useEffect, useState } from "react";
import type { LlmProviderId, LlmSettings } from "../types";

const STORAGE_KEY = "policy-pipeline-llm-provider";

interface ModelSelectorProps {
  disabled?: boolean;
  onProviderChange?: (provider: LlmProviderId) => void;
  /** sidebar = left panel; card = upload screen; inline = compact header */
  variant?: "sidebar" | "card" | "inline";
}

export function loadStoredProvider(): LlmProviderId | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (
    stored === "groq" ||
    stored === "gemini" ||
    stored === "ollama" ||
    stored === "anthropic"
  ) {
    return stored;
  }
  return null;
}

export default function ModelSelector({
  disabled = false,
  onProviderChange,
  variant = "sidebar",
}: ModelSelectorProps) {
  const [settings, setSettings] = useState<LlmSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/llm/providers");
    if (!res.ok) throw new Error("Could not load model providers");
    return (await res.json()) as LlmSettings;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let data = await refresh();
        const stored = loadStoredProvider();
        if (stored && stored !== data.current) {
          const putRes = await fetch("/api/llm/provider", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ provider: stored }),
          });
          if (putRes.ok) {
            data = await refresh();
          }
        }
        if (!cancelled) {
          setSettings(data);
          onProviderChange?.(data.current);
        }
      } catch {
        if (!cancelled) setError("Start backend: uvicorn main:app --reload");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refresh, onProviderChange]);

  const handleChange = async (provider: LlmProviderId) => {
    if (!settings || provider === settings.current) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/llm/provider", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof body.detail === "string" ? body.detail : "Could not switch model");
      }
      localStorage.setItem(STORAGE_KEY, provider);
      const data = await refresh();
      setSettings(data);
      onProviderChange?.(provider);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to switch model");
    } finally {
      setSaving(false);
    }
  };

  const isSidebar = variant === "sidebar";
  const isCard = variant === "card";
  const isStacked = isSidebar || isCard;
  const current = settings?.providers.find((p) => p.id === settings.current);

  const wrapClass = isCard
    ? "rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3"
    : isSidebar
      ? "mx-3 mb-4 rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-3"
      : "flex flex-col items-end gap-1";

  if (loading) {
    return (
      <div
        className={
          isCard
            ? "rounded-xl border border-zinc-800 px-4 py-3 text-xs text-zinc-500"
            : isSidebar
              ? "mx-3 mb-3 rounded-lg border border-zinc-800 px-3 py-3 text-xs text-zinc-500"
              : "text-xs text-zinc-400"
        }
        aria-busy="true"
      >
        Loading models…
      </div>
    );
  }

  if (!settings) {
    return (
      <div
        className={
          isCard
            ? "rounded-xl border border-amber-900/50 bg-amber-950/30 px-4 py-3 text-xs text-amber-300"
            : isSidebar
              ? "mx-3 mb-3 rounded-lg border border-amber-900/50 bg-amber-950/30 px-3 py-3 text-xs text-amber-300"
              : "text-xs text-amber-700"
        }
      >
        {error ?? "Backend offline"}
      </div>
    );
  }

  return (
    <div className={wrapClass}>
      <label className={isStacked ? "block" : "flex items-center gap-2 text-xs text-zinc-500"}>
        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          AI model
        </span>
        <select
          value={settings.current}
          disabled={disabled || saving}
          onFocus={() => {
            void refresh()
              .then((data) => {
                setSettings(data);
                setError(null);
              })
              .catch(() => {});
          }}
          onChange={(e) => void handleChange(e.target.value as LlmProviderId)}
          className={
            isStacked
              ? "mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm font-medium text-white disabled:opacity-50"
              : "rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-sm font-medium text-zinc-800 disabled:opacity-50"
          }
        >
          {settings.providers.map((p) => (
            <option key={p.id} value={p.id} className="bg-zinc-900 text-white">
              {p.label} — {p.model}
              {!p.configured ? " (setup needed)" : ""}
            </option>
          ))}
        </select>
      </label>

      {saving ? (
        <p className={`mt-2 text-xs text-zinc-500 ${isStacked ? "" : "text-right"}`}>Switching…</p>
      ) : current && !current.configured ? (
        <p
          className={`mt-2 text-xs text-amber-400 ${isStacked ? "" : "max-w-xs text-right text-amber-700"}`}
        >
          {current.hint}
        </p>
      ) : (
        <p className={`mt-2 text-xs text-zinc-500 ${isStacked ? "" : "text-right"}`}>
          {settings.label}
          {isCard
            ? " · used when you generate training"
            : isSidebar
              ? " · next pipeline run"
              : ""}
        </p>
      )}
      {error ? (
        <p className={`mt-1 text-xs text-red-400 ${isStacked ? "" : "text-right text-red-600"}`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
