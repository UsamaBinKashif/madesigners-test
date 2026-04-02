import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export function SettingsPage() {
  const { token, user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [email, setEmail] = useState<string | null>(null);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chartRange, setChartRange] = useState<string>("30d");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const r = await apiFetch<{
        email: string;
        settings: Record<string, unknown>;
        createdAt: string;
      }>("/api/settings/me", { token });
      setEmail(r.email);
      setCreatedAt(r.createdAt);
      const cr = r.settings?.defaultChartRange;
      if (typeof cr === "string") setChartRange(cr);
      const t = r.settings?.theme;
      if (t === "light" || t === "dark") setTheme(t);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, [token, setTheme]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await apiFetch("/api/settings/me", {
        method: "PATCH",
        token,
        body: JSON.stringify({
          settings: {
            theme,
            defaultChartRange: chartRange,
          },
        }),
      });
      setMessage("Settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="Settings">
      <main className="mx-auto max-w-lg space-y-6 px-4 py-8 lg:px-8">
        {!token && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <Link className="font-semibold text-md-accent underline" to="/login">
              Sign in
            </Link>{" "}
            to change account settings.
          </p>
        )}

        {token && (
          <form onSubmit={(e) => void save(e)} className="space-y-6 rounded-2xl border border-md-muted/20 bg-white/80 p-6 dark:border-md-mist/10 dark:bg-md-panel/80">
            {loading && <p className="text-sm text-md-muted">Loading…</p>}
            {message && <p className="text-sm text-emerald-700 dark:text-emerald-300">{message}</p>}
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-md-muted">Account</h2>
              <p className="mt-2 text-sm">
                <span className="text-md-muted">Email</span>
                <br />
                <span className="font-medium">{email ?? user?.email ?? "—"}</span>
              </p>
              {createdAt && (
                <p className="mt-2 text-xs text-md-muted">Member since {new Date(createdAt).toLocaleDateString()}</p>
              )}
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-md-muted">Appearance</h2>
              <p className="mt-2 text-sm text-md-muted">Theme applies immediately and is stored on your account.</p>
              <div className="mt-3 flex gap-2">
                {(["light", "dark"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTheme(t)}
                    className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${
                      theme === t
                        ? "bg-md-accent text-white"
                        : "border border-md-muted/40 dark:border-md-muted/30"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-md-muted">Dashboard</h2>
              <label className="mt-2 block text-sm font-medium">
                Default chart range
                <select
                  className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                  value={chartRange}
                  onChange={(e) => setChartRange(e.target.value)}
                >
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-md-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                {saving ? "Saving…" : "Save settings"}
              </button>
              <button
                type="button"
                className="rounded-lg border border-md-muted/40 px-5 py-2 text-sm dark:border-md-muted/30"
                onClick={() => logout()}
              >
                Sign out
              </button>
            </div>
          </form>
        )}
      </main>
    </AppShell>
  );
}
