import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";
import type { CreativeDirectionDoc } from "@/types";
import { downloadCreativeBriefPdf } from "@/utils/briefPdf";

type Step = 1 | 2 | 3 | 4;

const initial = {
  clientName: "",
  industry: "",
  website: "",
  competitors: "",
  objective: "awareness" as "awareness" | "consideration" | "conversion",
  audience: "",
  budget: "",
  tone: "",
  imageryStyle: "",
  colorDirection: "",
  dosAndDonts: "",
};

export function BriefBuilderPage() {
  const { token, user } = useAuth();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doc, setDoc] = useState<CreativeDirectionDoc | null>(null);
  const [savedBriefId, setSavedBriefId] = useState<string | null>(null);

  const canNext = useMemo(() => {
    if (step === 1)
      return (
        form.clientName.trim() &&
        form.industry.trim() &&
        form.website.trim() &&
        form.competitors.trim()
      );
    if (step === 2) return form.audience.trim() && form.budget.trim();
    if (step === 3)
      return (
        form.tone.trim() &&
        form.imageryStyle.trim() &&
        form.colorDirection.trim() &&
        form.dosAndDonts.trim()
      );
    return true;
  }, [step, form]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    if (!token) {
      setError("Please sign in to generate a brief (Gemini runs on the server).");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ id: string; creativeDirection: CreativeDirectionDoc }>(
        "/api/briefs/generate",
        {
          method: "POST",
          token,
          body: JSON.stringify(form),
        },
      );
      setSavedBriefId(res.id);
      setDoc(res.creativeDirection);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  }

  function exportPdf() {
    if (!doc) return;
    downloadCreativeBriefPdf(doc, "creative-direction.pdf");
  }

  return (
    <AppShell title="Creative brief builder">
      <main className="mx-auto max-w-3xl px-4 py-8 lg:px-6">
        {!token && (
          <p className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
            You are not signed in.{" "}
            <Link className="font-semibold text-md-accent underline" to="/login">
              Sign in
            </Link>{" "}
            to call the AI endpoint.
          </p>
        )}
        {user && <p className="mb-4 text-sm text-md-muted">Signed in as {user.email}</p>}

        <ol className="mb-8 flex gap-2 text-xs font-semibold uppercase tracking-wide text-md-muted">
          {([1, 2, 3, 4] as const).map((s) => (
            <li
              key={s}
              className={`flex-1 rounded-lg border px-2 py-2 text-center ${
                step === s
                  ? "border-md-accent bg-md-accent/10 text-md-accent"
                  : "border-md-muted/30 bg-white/50 dark:bg-md-panel/60"
              }`}
            >
              {s}. {s === 1 ? "Client" : s === 2 ? "Objective" : s === 3 ? "Creative" : "Review"}
            </li>
          ))}
        </ol>

        {step === 1 && (
          <div className="space-y-4 rounded-2xl border border-md-muted/25 bg-white/90 p-6 dark:border-md-mist/10 dark:bg-md-panel/80">
            <Field label="Client name" value={form.clientName} onChange={(v) => update("clientName", v)} />
            <Field label="Industry" value={form.industry} onChange={(v) => update("industry", v)} />
            <Field label="Website" value={form.website} onChange={(v) => update("website", v)} />
            <Field
              label="Key competitors"
              value={form.competitors}
              onChange={(v) => update("competitors", v)}
              multiline
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 rounded-2xl border border-md-muted/25 bg-white/90 p-6 dark:border-md-mist/10 dark:bg-md-panel/80">
            <label className="block text-sm font-medium">
              Campaign objective
              <select
                className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                value={form.objective}
                onChange={(e) => update("objective", e.target.value as typeof form.objective)}
              >
                <option value="awareness">Awareness</option>
                <option value="consideration">Consideration</option>
                <option value="conversion">Conversion</option>
              </select>
            </label>
            <Field label="Target audience" value={form.audience} onChange={(v) => update("audience", v)} multiline />
            <Field label="Budget notes" value={form.budget} onChange={(v) => update("budget", v)} multiline />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 rounded-2xl border border-md-muted/25 bg-white/90 p-6 dark:border-md-mist/10 dark:bg-md-panel/80">
            <Field label="Tone" value={form.tone} onChange={(v) => update("tone", v)} />
            <Field label="Imagery style" value={form.imageryStyle} onChange={(v) => update("imageryStyle", v)} />
            <Field label="Color direction" value={form.colorDirection} onChange={(v) => update("colorDirection", v)} />
            <Field
              label="Do's and don'ts"
              value={form.dosAndDonts}
              onChange={(v) => update("dosAndDonts", v)}
              multiline
            />
          </div>
        )}

        {step === 4 && !doc && (
          <div className="rounded-2xl border border-md-muted/25 bg-white/90 p-6 dark:border-md-mist/10 dark:bg-md-panel/80">
            <h2 className="font-display text-lg font-semibold">Review &amp; submit</h2>
            <p className="mt-1 text-sm text-md-muted">Confirm details before sending to Gemini.</p>
            <dl className="mt-4 space-y-2 text-sm">
              {Object.entries(form).map(([k, v]) => (
                <div key={k} className="grid gap-1 sm:grid-cols-3">
                  <dt className="text-md-muted">{k}</dt>
                  <dd className="sm:col-span-2">{String(v)}</dd>
                </div>
              ))}
            </dl>
            {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
          </div>
        )}

        {doc && (
          <div className="print-root space-y-6 rounded-2xl border border-md-muted/25 bg-white p-8 text-md-ink shadow-sm dark:border-md-mist/10 dark:bg-md-mist dark:text-md-ink">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold">AI creative direction</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportPdf}
                  className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  Export PDF
                </button>
                {savedBriefId && (
                  <Link
                    to={`/briefs/${savedBriefId}`}
                    className="rounded-lg border border-md-muted/40 px-4 py-2 text-sm dark:border-md-muted/30"
                  >
                    Open saved brief
                  </Link>
                )}
              </div>
            </div>
            {savedBriefId && (
              <p className="text-xs text-md-muted">
                Saved to your library.{" "}
                <Link className="text-md-accent hover:underline" to="/briefs">
                  View all briefs
                </Link>
              </p>
            )}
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
        )}

        <div className="mt-8 flex flex-wrap justify-between gap-3">
          {!doc && (
          <button
            type="button"
            className="rounded-lg border border-md-muted/40 px-4 py-2 text-sm dark:border-md-muted/30"
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as Step) : s))}
            disabled={step === 1}
          >
            Back
          </button>
          )}
          {step < 3 && (
            <button
              type="button"
              disabled={!canNext}
              className="rounded-lg bg-md-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
              onClick={() => setStep((s) => ((s + 1) as Step))}
            >
              Next
            </button>
          )}
          {step === 3 && (
            <button
              type="button"
              disabled={!canNext}
              className="rounded-lg bg-md-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
              onClick={() => setStep(4)}
            >
              Review
            </button>
          )}
          {step === 4 && !doc && (
            <button
              type="button"
              disabled={loading}
              className="rounded-lg bg-md-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
              onClick={() => void submit()}
            >
              {loading ? "Sending…" : "Submit to AI"}
            </button>
          )}
          {doc && (
            <button
              type="button"
              className="ml-auto rounded-lg border border-md-muted/40 px-4 py-2 text-sm dark:border-md-muted/30"
              onClick={() => {
                setDoc(null);
                setSavedBriefId(null);
                setForm(initial);
                setStep(1);
                setError(null);
              }}
            >
              New brief
            </button>
          )}
        </div>
      </main>
    </AppShell>
  );
}

function Field({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      {multiline ? (
        <textarea
          className="mt-1 min-h-[88px] w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 text-sm outline-none ring-md-accent focus:ring-2 dark:border-md-muted/30"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 text-sm outline-none ring-md-accent focus:ring-2 dark:border-md-muted/30"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
