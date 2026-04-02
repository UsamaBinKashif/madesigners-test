import { useEffect, useRef } from "react";
import { apiFetch } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export function ThemeFromSettings() {
  const { token } = useAuth();
  const { setTheme } = useTheme();
  const done = useRef(false);

  useEffect(() => {
    if (!token) {
      done.current = false;
      return;
    }
    if (done.current) return;
    let cancelled = false;
    void (async () => {
      try {
        const r = await apiFetch<{ settings: Record<string, unknown> }>("/api/settings/me", { token });
        if (cancelled) return;
        const t = r.settings?.theme;
        if (t === "light" || t === "dark") setTheme(t);
        done.current = true;
      } catch {
        done.current = true;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, setTheme]);

  return null;
}
