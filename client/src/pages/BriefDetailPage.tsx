import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import type { CreativeDirectionDoc } from "@/types";
import { downloadCreativeBriefPdf } from "@/utils/briefPdf";

type BriefDetail = {
  id: string;
  title: string;
  formInput: Record<string, string>;
  creativeDirection: CreativeDirectionDoc;
  createdAt: string;
  updatedAt: string;
};

export function BriefDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [row, setRow] = useState<BriefDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token || !id) {
      setRow(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const r = await apiFetch<BriefDetail>(`/api/briefs/${id}`, { token });
      setRow(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Not found");
      setRow(null);
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove() {
    if (!token || !id || !confirm("Delete this brief permanently?")) return;
    try {
      await apiFetch(`/api/briefs/${id}`, { method: "DELETE", token });
      navigate("/briefs");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    }
  }

  const doc = row?.creativeDirection;

  return (
    <AppShell title={row?.title ?? "Brief"}>
      <main className="space-y-6 px-4 py-6 lg:px-8">
        <Link to="/briefs" className="text-sm text-md-accent hover:underline">
          ← All briefs
        </Link>

        {!token && (
          <p className="text-sm">
            <Link className="text-md-accent underline" to="/login">
              Sign in
            </Link>{" "}
            to view this brief.
          </p>
        )}

        {token && loading && <p className="text-sm text-md-muted">Loading…</p>}
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        {token && row && doc && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-md-muted">
                Saved {format(parseISO(row.createdAt), "MMM d, yyyy HH:mm")}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadCreativeBriefPdf(doc, `brief-${row.title.replace(/\s+/g, "-").slice(0, 40)}.pdf`)
                  }
                  className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => void remove()}
                  className="rounded-lg border border-md-muted/40 px-4 py-2 text-sm dark:border-md-muted/30"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-md-muted/20 bg-white/80 p-6 dark:border-md-mist/10 dark:bg-md-panel/80">
              <h2 className="font-display text-lg font-semibold">Brief input</h2>
              <dl className="mt-3 space-y-1 text-sm">
                {Object.entries(row.formInput).map(([k, v]) => (
                  <div key={k} className="grid gap-1 sm:grid-cols-3">
                    <dt className="text-md-muted">{k}</dt>
                    <dd className="sm:col-span-2 whitespace-pre-wrap">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-6 rounded-2xl border border-md-muted/25 bg-white p-8 text-md-ink shadow-sm dark:border-md-mist/10 dark:bg-md-mist dark:text-md-ink">
              <h2 className="font-display text-xl font-bold">AI creative direction</h2>
              {doc.campaignTitle && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-md-muted">Campaign title</h3>
                  <p className="mt-1 text-lg font-semibold">{doc.campaignTitle}</p>
                </section>
              )}
              {doc.headlines && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-md-muted">Headlines</h3>
                  <ol className="mt-2 list-decimal space-y-1 pl-5">
                    {doc.headlines.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ol>
                </section>
              )}
              {doc.toneOfVoiceGuide && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-md-muted">Tone of voice</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{doc.toneOfVoiceGuide}</p>
                </section>
              )}
              {doc.channels && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-md-muted">Channels</h3>
                  <ul className="mt-2 space-y-1 text-sm">
                    {doc.channels.map((c) => (
                      <li key={c.name}>
                        <span className="font-medium">{c.name}</span> — {c.budgetPercent}%
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {doc.heroVisualDirection && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-md-muted">Hero visual</h3>
                  <p className="mt-2 text-sm leading-relaxed">{doc.heroVisualDirection}</p>
                </section>
              )}
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
