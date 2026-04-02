import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import type { CampaignRow } from "@/types";

type RuleRow = {
  id: string;
  campaignId: string;
  metric: string;
  operator: string;
  threshold: number;
  enabled: boolean;
  createdAt: string;
};

export function AlertRulesPage() {
  const { token } = useAuth();
  const [rules, setRules] = useState<RuleRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState({
    campaignId: "",
    metric: "ctr" as "ctr" | "spend_ratio",
    operator: "lt" as "lt" | "gt",
    threshold: 1.5,
    enabled: true,
  });

  const campName = useMemo(() => {
    const m = new Map(campaigns.map((c) => [c.id, c.name]));
    return (id: string) => m.get(id) ?? id.slice(0, 8) + "…";
  }, [campaigns]);

  const load = useCallback(async () => {
    if (!token) {
      setRules([]);
      setCampaigns([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      const [r, c] = await Promise.all([
        apiFetch<{ data: RuleRow[] }>("/api/alert-rules", { token }),
        apiFetch<{ data: CampaignRow[] }>("/api/campaigns?pageSize=100", { token }),
      ]);
      setRules(r.data);
      setCampaigns(c.data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createRule(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !form.campaignId) return;
    setErr(null);
    try {
      await apiFetch("/api/alert-rules", {
        method: "POST",
        token,
        body: JSON.stringify(form),
      });
      setForm((f) => ({ ...f, campaignId: "" }));
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Create failed");
    }
  }

  async function toggleRule(id: string, enabled: boolean) {
    if (!token) return;
    try {
      await apiFetch(`/api/alert-rules/${id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ enabled }),
      });
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Update failed");
    }
  }

  async function deleteRule(id: string) {
    if (!token || !confirm("Delete this rule?")) return;
    try {
      await apiFetch(`/api/alert-rules/${id}`, { method: "DELETE", token });
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Delete failed");
    }
  }

  return (
    <AppShell title="Alert rules">
      <main className="space-y-8 px-4 py-6 lg:px-8">
        {!token && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <Link className="font-semibold text-md-accent underline" to="/login">
              Sign in
            </Link>{" "}
            to manage alert rules.
          </p>
        )}

        {token && (
          <>
            <p className="max-w-xl text-sm text-md-muted">
              Threshold alerts for campaigns. When a rule fires, you will see entries in the notification bell on the dashboard.
            </p>
            {err && <p className="text-sm text-red-600 dark:text-red-400">{err}</p>}

            <form
              onSubmit={createRule}
              className="grid max-w-xl gap-3 rounded-2xl border border-md-muted/20 bg-white/80 p-5 dark:border-md-mist/10 dark:bg-md-panel/80 sm:grid-cols-2"
            >
              <h2 className="sm:col-span-2 font-display text-base font-semibold">New rule</h2>
              <label className="sm:col-span-2 block text-sm font-medium">
                Campaign
                <select
                  required
                  className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                  value={form.campaignId}
                  onChange={(e) => setForm((f) => ({ ...f, campaignId: e.target.value }))}
                >
                  <option value="">Select…</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium">
                Metric
                <select
                  className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                  value={form.metric}
                  onChange={(e) => setForm((f) => ({ ...f, metric: e.target.value as typeof f.metric }))}
                >
                  <option value="ctr">CTR</option>
                  <option value="spend_ratio">Spend ratio</option>
                </select>
              </label>
              <label className="block text-sm font-medium">
                Operator
                <select
                  className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                  value={form.operator}
                  onChange={(e) => setForm((f) => ({ ...f, operator: e.target.value as typeof f.operator }))}
                >
                  <option value="lt">Below (&lt;)</option>
                  <option value="gt">Above (&gt;)</option>
                </select>
              </label>
              <label className="block text-sm font-medium">
                Threshold
                <input
                  type="number"
                  step="0.01"
                  min={0.01}
                  className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                  value={form.threshold}
                  onChange={(e) => setForm((f) => ({ ...f, threshold: Number(e.target.value) }))}
                />
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                />
                Enabled
              </label>
              <button
                type="submit"
                className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white sm:col-span-2"
              >
                Create rule
              </button>
            </form>

            <div>
              <h2 className="font-display text-base font-semibold">Your rules</h2>
              {loading ? (
                <p className="mt-2 text-sm text-md-muted">Loading…</p>
              ) : rules.length === 0 ? (
                <p className="mt-2 text-sm text-md-muted">No rules yet.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {rules.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-md-muted/20 bg-white/80 px-4 py-3 dark:border-md-mist/10 dark:bg-md-panel/80"
                    >
                      <div className="min-w-0 text-sm">
                        <div className="font-medium">{campName(r.campaignId)}</div>
                        <div className="text-xs text-md-muted">
                          {r.metric} {r.operator} {r.threshold} · {r.enabled ? "on" : "off"}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="rounded-lg border border-md-muted/40 px-3 py-1 text-xs dark:border-md-muted/30"
                          onClick={() => void toggleRule(r.id, !r.enabled)}
                        >
                          {r.enabled ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          className="text-xs text-red-600 dark:text-red-400"
                          onClick={() => void deleteRule(r.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
