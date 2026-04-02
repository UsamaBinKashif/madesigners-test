import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import type { BriefSummary } from "@/types";

export function BriefsPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<BriefSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ data: BriefSummary[] }>("/api/briefs?limit=100", { token });
      setRows(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load briefs");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppShell title="Saved briefs">
      <main className="space-y-6 px-4 py-6 lg:px-8">
        {!token && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <Link className="font-semibold text-md-accent underline" to="/login">
              Sign in
            </Link>{" "}
            to see saved briefs.
          </p>
        )}

        {token && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-md-muted">
                Briefs are saved when you generate with AI. Open any row to view, download PDF, or delete.
              </p>
              <Link
                to="/brief"
                className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white"
              >
                New brief
              </Link>
            </div>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {loading ? (
              <p className="text-sm text-md-muted">Loading…</p>
            ) : (
              <ul className="space-y-2">
                {rows.map((b) => (
                  <li key={b.id}>
                    <Link
                      to={`/briefs/${b.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-md-muted/20 bg-white/80 px-4 py-3 transition hover:border-md-accent/40 dark:border-md-mist/10 dark:bg-md-panel/80"
                    >
                      <div>
                        <div className="font-medium">{b.title}</div>
                        <div className="text-xs text-md-muted">
                          {b.summary.clientName} · {b.summary.objective} ·{" "}
                          {format(parseISO(b.createdAt), "MMM d, yyyy HH:mm")}
                        </div>
                      </div>
                      <span className="text-sm text-md-accent">View →</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {!loading && rows.length === 0 && (
              <p className="text-sm text-md-muted">No briefs yet. Use the brief builder and submit to AI.</p>
            )}
          </>
        )}
      </main>
    </AppShell>
  );
}
