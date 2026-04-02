import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import type { CampaignRow, ClientRow } from "@/types";

const statuses = ["draft", "active", "paused", "completed"] as const;

export function CampaignFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const isEdit = Boolean(id);
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    clientId: "",
    status: "draft" as (typeof statuses)[number],
    budget: 0,
    spend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
  });

  const loadClients = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<{ data: ClientRow[] }>("/api/clients?pageSize=100", { token });
    setClients(res.data);
  }, [token]);

  const loadCampaign = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError(null);
    try {
      const c = await apiFetch<CampaignRow & { dailyTrend?: unknown }>(`/api/campaigns/${id}`, { token });
      setForm({
        name: c.name,
        clientId: c.clientId ?? "",
        status: c.status as (typeof statuses)[number],
        budget: c.budget,
        spend: c.spend,
        impressions: c.impressions,
        clicks: c.clicks,
        conversions: c.conversions,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load campaign");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    if (token) void loadClients();
  }, [token, loadClients]);

  useEffect(() => {
    if (isEdit && token) void loadCampaign();
  }, [isEdit, token, loadCampaign]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      if (isEdit && id) {
        await apiFetch(`/api/campaigns/${id}`, {
          method: "PUT",
          token,
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/api/campaigns", {
          method: "POST",
          token,
          body: JSON.stringify(form),
        });
      }
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title={isEdit ? "Edit campaign" : "New campaign"}>
      <main className="mx-auto max-w-xl px-4 py-8 lg:px-8">
        {!token && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <Link className="font-semibold text-md-accent underline" to="/login">
              Sign in
            </Link>{" "}
            to create campaigns.
          </p>
        )}

        {token && (
          <>
            <Link to="/" className="text-sm text-md-accent hover:underline">
              ← Dashboard
            </Link>
            {loading ? (
              <p className="mt-6 text-sm text-md-muted">Loading…</p>
            ) : (
              <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-4 rounded-2xl border border-md-muted/20 bg-white/80 p-6 dark:border-md-mist/10 dark:bg-md-panel/80">
                {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
                <label className="block text-sm font-medium">
                  Campaign name *
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Client *
                  <select
                    required
                    className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={form.clientId}
                    onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value }))}
                  >
                    <option value="">Select a client…</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="text-xs text-md-muted">
                  No client?{" "}
                  <Link to="/clients" className="text-md-accent hover:underline">
                    Add one first
                  </Link>
                  .
                </p>
                <label className="block text-sm font-medium">
                  Status
                  <select
                    className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as (typeof statuses)[number] }))
                    }
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-medium">
                    Budget
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={form.budget}
                      onChange={(e) => setForm((f) => ({ ...f, budget: Number(e.target.value) }))}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Spend
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={form.spend}
                      onChange={(e) => setForm((f) => ({ ...f, spend: Number(e.target.value) }))}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Impressions
                    <input
                      type="number"
                      min={0}
                      className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={form.impressions}
                      onChange={(e) => setForm((f) => ({ ...f, impressions: Number(e.target.value) }))}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Clicks
                    <input
                      type="number"
                      min={0}
                      className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={form.clicks}
                      onChange={(e) => setForm((f) => ({ ...f, clicks: Number(e.target.value) }))}
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Conversions
                    <input
                      type="number"
                      min={0}
                      className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                      value={form.conversions}
                      onChange={(e) => setForm((f) => ({ ...f, conversions: Number(e.target.value) }))}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={saving || !form.clientId}
                  className="rounded-lg bg-md-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
                >
                  {saving ? "Saving…" : isEdit ? "Update campaign" : "Create campaign"}
                </button>
              </form>
            )}
          </>
        )}
      </main>
    </AppShell>
  );
}
