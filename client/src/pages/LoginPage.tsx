import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export function LoginPage() {
  const { login } = useAuth();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();
  const [email, setEmail] = useState("demo@maddesigner.dev");
  const [password, setPassword] = useState("Demo123!");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      await login(email, password);
      nav("/");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-md-mist via-white to-md-muted/30 dark:from-md-ink dark:via-md-panel dark:to-md-ink">
      <header className="flex items-center justify-between px-6 py-4">
        <Link to="/" className="font-display text-lg font-semibold tracking-tight text-md-ink dark:text-md-mist">
          Maddesigner
        </Link>
        <button
          type="button"
          onClick={toggle}
          className="rounded-lg border border-md-muted/40 px-3 py-1.5 text-xs font-medium text-md-ink dark:text-md-mist"
        >
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </header>
      <main className="flex flex-1 items-center justify-center px-4">
        <form
          onSubmit={(e) => void onSubmit(e)}
          className="w-full max-w-md rounded-2xl border border-md-muted/30 bg-white/80 p-8 shadow-xl backdrop-blur dark:border-md-mist/10 dark:bg-md-panel/90"
        >
          <h1 className="font-display text-2xl font-bold text-md-ink dark:text-md-mist">Sign in</h1>
          <p className="mt-2 text-sm text-md-muted">Use the seeded demo account after running the server seed.</p>
          <label className="mt-6 block text-sm font-medium text-md-ink dark:text-md-mist">
            Email
            <input
              className="mt-1 w-full rounded-lg border border-md-muted/50 bg-transparent px-3 py-2 text-sm outline-none ring-md-accent focus:ring-2 dark:border-md-muted/30"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="mt-4 block text-sm font-medium text-md-ink dark:text-md-mist">
            Password
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-md-muted/50 bg-transparent px-3 py-2 text-sm outline-none ring-md-accent focus:ring-2 dark:border-md-muted/30"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {err && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{err}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-lg bg-md-accent py-2.5 text-sm font-semibold text-white transition hover:bg-md-accent/90 disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Continue"}
          </button>
          <Link to="/" className="mt-4 block text-center text-sm text-md-accent hover:underline">
            Back to dashboard
          </Link>
        </form>
      </main>
    </div>
  );
}
