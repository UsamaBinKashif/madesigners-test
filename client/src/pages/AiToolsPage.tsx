import { useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/context/AuthContext";

const base = import.meta.env.VITE_API_URL || "";

type Tab = "copy" | "social" | "hashtags";

async function streamCopy(
  token: string,
  body: object,
  onChunk: (text: string) => void,
): Promise<void> {
  const res = await fetch(`${base}/api/generate/copy`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      Accept: "text/event-stream",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || res.statusText);
  }
  const reader = res.body?.getReader();
  if (!reader) throw new Error("No response body");
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      const m = line.match(/^data:\s*(.+)$/);
      if (!m) continue;
      try {
        const j = JSON.parse(m[1]) as { text?: string };
        if (j.text) onChunk(j.text);
      } catch {
      }
    }
  }
}

export function AiToolsPage() {
  const { token } = useAuth();
  const [tab, setTab] = useState<Tab>("copy");
  const [copyForm, setCopyForm] = useState({
    product: "",
    tone: "",
    platform: "Meta",
    word_limit: 80,
  });
  const [copyOut, setCopyOut] = useState("");
  const [copyLoading, setCopyLoading] = useState(false);

  const [socialForm, setSocialForm] = useState({
    platform: "Instagram",
    campaign_goal: "",
    brand_voice: "",
  });
  const [socialOut, setSocialOut] = useState<string[] | null>(null);

  const [hashForm, setHashForm] = useState({ content: "", industry: "" });
  const [hashOut, setHashOut] = useState<string[] | null>(null);

  const [err, setErr] = useState<string | null>(null);

  async function runCopy() {
    if (!token) return;
    setErr(null);
    setCopyOut("");
    setCopyLoading(true);
    try {
      await streamCopy(token, copyForm, (t) => setCopyOut((o) => o + t));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Copy failed");
    } finally {
      setCopyLoading(false);
    }
  }

  async function runSocial() {
    if (!token) return;
    setErr(null);
    setSocialOut(null);
    try {
      const r = await apiFetch<{ captions: string[] }>("/api/generate/social", {
        method: "POST",
        token,
        body: JSON.stringify(socialForm),
      });
      setSocialOut(r.captions);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  async function runHashtags() {
    if (!token) return;
    setErr(null);
    setHashOut(null);
    try {
      const r = await apiFetch<{ hashtags: string[] }>("/api/generate/hashtags", {
        method: "POST",
        token,
        body: JSON.stringify(hashForm),
      });
      setHashOut(r.hashtags);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <AppShell title="AI copy tools">
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6 lg:px-8">
        {!token && (
          <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <Link className="font-semibold text-md-accent underline" to="/login">
              Sign in
            </Link>{" "}
            to use these tools.
          </p>
        )}

        {token && (
          <>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["copy", "Ad copy (stream)"],
                  ["social", "Social captions"],
                  ["hashtags", "Hashtags"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${
                    tab === k ? "bg-md-accent text-white" : "border border-md-muted/40 dark:border-md-muted/30"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {err && <p className="text-sm text-red-600 dark:text-red-400">{err}</p>}

            {tab === "copy" && (
              <div className="space-y-4 rounded-2xl border border-md-muted/20 bg-white/80 p-5 dark:border-md-mist/10 dark:bg-md-panel/80">
                <Field label="Product / service" v={copyForm.product} onChange={(product) => setCopyForm((f) => ({ ...f, product }))} />
                <Field label="Tone" v={copyForm.tone} onChange={(tone) => setCopyForm((f) => ({ ...f, tone }))} />
                <Field label="Platform" v={copyForm.platform} onChange={(platform) => setCopyForm((f) => ({ ...f, platform }))} />
                <label className="block text-sm font-medium">
                  Word limit
                  <input
                    type="number"
                    min={10}
                    max={500}
                    className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={copyForm.word_limit}
                    onChange={(e) => setCopyForm((f) => ({ ...f, word_limit: Number(e.target.value) }))}
                  />
                </label>
                <button
                  type="button"
                  disabled={copyLoading}
                  onClick={() => void runCopy()}
                  className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                >
                  {copyLoading ? "Streaming…" : "Generate"}
                </button>
                {copyOut && (
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-black/5 p-3 text-sm dark:bg-white/5">
                    {copyOut}
                  </pre>
                )}
              </div>
            )}

            {tab === "social" && (
              <div className="space-y-4 rounded-2xl border border-md-muted/20 bg-white/80 p-5 dark:border-md-mist/10 dark:bg-md-panel/80">
                <Field label="Platform" v={socialForm.platform} onChange={(platform) => setSocialForm((f) => ({ ...f, platform }))} />
                <Field
                  label="Campaign goal"
                  v={socialForm.campaign_goal}
                  onChange={(campaign_goal) => setSocialForm((f) => ({ ...f, campaign_goal }))}
                />
                <Field
                  label="Brand voice"
                  v={socialForm.brand_voice}
                  onChange={(brand_voice) => setSocialForm((f) => ({ ...f, brand_voice }))}
                />
                <button
                  type="button"
                  onClick={() => void runSocial()}
                  className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  Generate 5 captions
                </button>
                {socialOut && (
                  <ol className="list-decimal space-y-2 pl-5 text-sm">
                    {socialOut.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            {tab === "hashtags" && (
              <div className="space-y-4 rounded-2xl border border-md-muted/20 bg-white/80 p-5 dark:border-md-mist/10 dark:bg-md-panel/80">
                <label className="block text-sm font-medium">
                  Content
                  <textarea
                    className="mt-1 min-h-[100px] w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
                    value={hashForm.content}
                    onChange={(e) => setHashForm((f) => ({ ...f, content: e.target.value }))}
                  />
                </label>
                <Field label="Industry" v={hashForm.industry} onChange={(industry) => setHashForm((f) => ({ ...f, industry }))} />
                <button
                  type="button"
                  onClick={() => void runHashtags()}
                  className="rounded-lg bg-md-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  Generate hashtags
                </button>
                {hashOut && (
                  <p className="text-sm leading-relaxed">{hashOut.join(" ")}</p>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </AppShell>
  );
}

function Field({
  label,
  v,
  onChange,
}: {
  label: string;
  v: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input
        className="mt-1 w-full rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 dark:border-md-muted/30"
        value={v}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
