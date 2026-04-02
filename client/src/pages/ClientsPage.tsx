import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import type { ClientRow } from "@/types";

export function ClientsPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", industry: "", website: "", notes: "" });
  const [editing, setEditing] = useState<ClientRow | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ data: ClientRow[] }>(
        `/api/clients?pageSize=100${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`,
        { token },
      );
      setRows(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load clients");
    } finally {
      setLoading(false);
    }
  }, [token, q]);

  useEffect(() => {
    const t = setTimeout(() => void load(), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  async function createClient(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !form.name.trim()) return;
    setError(null);
    try {
      await apiFetch("/api/clients", {
        method: "POST",
        token,
        body: JSON.stringify({
          name: form.name.trim(),
          industry: form.industry.trim() || null,
          website: form.website.trim() || null,
          notes: form.notes.trim() || null,
        }),
      });
      setForm({ name: "", industry: "", website: "", notes: "" });
      setCreating(false);
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    }
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !editing) return;
    setError(null);
    try {
      await apiFetch(`/api/clients/${editing.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          name: editing.name.trim(),
          industry: editing.industry?.trim() || null,
          website: editing.website?.trim() || null,
          notes: editing.notes?.trim() || null,
        }),
      });
      setEditing(null);
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function archiveClient(id: string) {
    if (!token || !confirm("Archive this client? They cannot be deleted while campaigns exist.")) return;
    setError(null);
    try {
      await apiFetch(`/api/clients/${id}`, { method: "DELETE", token });
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Archive failed");
    }
  }

  return (
    <AppShell title="Clients">
      <main className="space-y-6 px-4 py-6 lg:px-8">
        {!token && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <Link className="font-semibold text-md-accent underline" to="/login">
              Sign in
            </Link>{" "}
            to manage clients.
          </p>
        )}

        {token && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold">Directory</h2>
                <p className="text-sm text-md-muted">Create clients, then attach them to campaigns.</p>
              </div>
              <button
                type="button"
                onClick={() => setCreating((c) => !c)}
                className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white"
              >
                {creating ? "Cancel" : "Add client"}
              </button>
            </div>

            {creating && (
              <form
                onSubmit={createClient}
                className="grid gap-3 rounded-2xl border border-md-muted/20 bg-white/80 p-4 dark:border-md-mist/10 dark:bg-md-panel/80 sm:grid-cols-2"
              >
                <label className="sm:col-span-2 block text-sm font-medium">
                  Name *
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Industry
                  <input
                    className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={form.industry}
                    onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Website
                  <input
                    className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={form.website}
                    onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                  />
                </label>
                <label className="sm:col-span-2 block text-sm font-medium">
                  Notes
                  <textarea
                    className="mt-1 min-h-[72px] w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  />
                </label>
                <button type="submit" className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white">
                  Save client
                </button>
              </form>
            )}

            <input
              placeholder="Search clients…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="max-w-md rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 text-sm dark:border-md-muted/30"
            />

            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {loading ? (
              <p className="text-sm text-md-muted">Loading…</p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-md-muted/20 bg-white/80 dark:border-md-mist/10 dark:bg-md-panel/80">
                <table className="min-w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-md-muted/30 text-xs uppercase text-md-muted dark:border-md-mist/10">
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Industry</th>
                      <th className="px-3 py-2">Website</th>
                      <th className="px-3 py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((c) => (
                      <tr key={c.id} className="border-b border-md-muted/15 last:border-0 dark:border-md-mist/10">
                        <td className="px-3 py-2 font-medium">{c.name}</td>
                        <td className="px-3 py-2 text-md-muted">{c.industry ?? "—"}</td>
                        <td className="px-3 py-2 text-md-muted">
                          {c.website ? (
                            <a href={c.website} className="text-md-accent hover:underline" target="_blank" rel="noreferrer">
                              Link
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            className="text-md-accent hover:underline"
                            onClick={() => setEditing(c)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ml-3 text-md-muted hover:text-red-600 dark:hover:text-red-400"
                            onClick={() => void archiveClient(c.id)}
                          >
                            Archive
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length === 0 && <p className="p-6 text-sm text-md-muted">No clients yet.</p>}
              </div>
            )}

            {editing && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                <form
                  onSubmit={saveEdit}
                  className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-md-muted/20 bg-md-mist p-6 dark:border-md-mist/10 dark:bg-md-panel"
                >
                  <h3 className="font-display text-lg font-semibold">Edit client</h3>
                  <label className="mt-4 block text-sm font-medium">
                    Name
                    <input
                      required
                      className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    />
                  </label>
                  <label className="mt-3 block text-sm font-medium">
                    Industry
                    <input
                      className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={editing.industry ?? ""}
                      onChange={(e) => setEditing({ ...editing, industry: e.target.value || null })}
                    />
                  </label>
                  <label className="mt-3 block text-sm font-medium">
                    Website
                    <input
                      className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={editing.website ?? ""}
                      onChange={(e) => setEditing({ ...editing, website: e.target.value || null })}
                    />
                  </label>
                  <label className="mt-3 block text-sm font-medium">
                    Notes
                    <textarea
                      className="mt-1 min-h-[88px] w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={editing.notes ?? ""}
                      onChange={(e) => setEditing({ ...editing, notes: e.target.value || null })}
                    />
                  </label>
                  <div className="mt-6 flex justify-end gap-2">
                    <button
                      type="button"
                      className="rounded-lg border border-md-muted/40 px-4 py-2 text-sm dark:border-md-muted/30"
                      onClick={() => setEditing(null)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white">
                      Save
                    </button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}
      </main>
    </AppShell>
  );
}
