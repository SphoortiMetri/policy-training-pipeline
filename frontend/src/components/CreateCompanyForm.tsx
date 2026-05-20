interface CreateCompanyFormProps {
  onSubmit: (name: string) => void;
  onCancel: () => void;
  dark?: boolean;
}

export default function CreateCompanyForm({
  onSubmit,
  onCancel,
  dark = false,
}: CreateCompanyFormProps) {
  return (
    <form
      className={dark ? "" : "mx-auto max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm"}
      onSubmit={(e) => {
        e.preventDefault();
        const name = new FormData(e.currentTarget).get("name") as string;
        if (name.trim()) onSubmit(name.trim());
      }}
    >
      <h2 className={`text-lg font-semibold ${dark ? "text-white" : "text-zinc-900"}`}>
        Create a new company
      </h2>
      <p className={`mt-1 text-sm ${dark ? "text-zinc-500" : "text-zinc-500"}`}>
        Add an organization, then upload one or more security policies.
      </p>
      <label
        className={`mt-4 block text-sm font-medium ${dark ? "text-zinc-400" : "text-zinc-700"}`}
        htmlFor="company-name"
      >
        Company name
      </label>
      <input
        id="company-name"
        name="name"
        type="text"
        required
        autoFocus
        placeholder="e.g. Acme Corp"
        className={
          dark
            ? "mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
            : "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
        }
      />
      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          className={
            dark
              ? "rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
              : "rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          }
        >
          Create company
        </button>
        <button
          type="button"
          onClick={onCancel}
          className={
            dark
              ? "rounded-lg border border-zinc-600 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
              : "rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50"
          }
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
