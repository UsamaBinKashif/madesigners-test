import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { useNotificationsSocket } from "@/hooks/useNotificationsSocket";

type Row = {
  id: string;
  title: string;
  body: string;
  severity: string;
  readAt: string | null;
  createdAt: string;
};

export function NotificationCenter() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<{ data: Row[]; unreadCount: number }>("/api/notifications?limit=40", {
      token,
    });
    setRows(res.data);
    setUnread(res.unreadCount);
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onNew = useCallback(
    (payload: { id: string; title: string; body: string; severity: string; createdAt: string }) => {
      setRows((prev) => [
        {
          id: payload.id,
          title: payload.title,
          body: payload.body,
          severity: payload.severity,
          readAt: null,
          createdAt: payload.createdAt,
        },
        ...prev,
      ]);
      setUnread((u) => u + 1);
    },
    [],
  );

  useNotificationsSocket(token, onNew);

  const badge = useMemo(() => (unread > 99 ? "99+" : String(unread)), [unread]);

  async function markRead(id: string) {
    if (!token) return;
    await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH", token });
    await refresh();
  }

  async function markAll() {
    if (!token) return;
    await apiFetch("/api/notifications/read-all", { method: "POST", token });
    await refresh();
  }

  if (!token) return null;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        className="relative rounded-lg border border-md-muted/40 bg-md-slate/30 p-2 text-md-ink transition hover:border-md-accent dark:border-md-muted/30 dark:bg-md-panel dark:text-md-mist"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="sr-only">Open notifications</span>
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5" />
          <path d="M9 17a3 3 0 006 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-md-accent px-1 text-[10px] font-semibold text-white">
            {badge}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] rounded-xl border border-md-muted/30 bg-md-mist shadow-2xl dark:border-md-mist/10 dark:bg-md-panel">
          <div className="flex items-center justify-between border-b border-md-muted/20 px-4 py-3 dark:border-md-mist/10">
            <span className="font-display text-sm font-semibold text-md-ink dark:text-md-mist">
              Alerts
            </span>
            <button
              type="button"
              className="text-xs font-medium text-md-accent hover:underline"
              onClick={() => void markAll()}
            >
              Mark all read
            </button>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {rows.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-md-muted">No alerts yet</li>
            )}
            {rows.map((r) => (
              <li
                key={r.id}
                className={`border-b border-md-muted/10 px-4 py-3 text-sm last:border-0 dark:border-md-mist/10 ${
                  r.readAt ? "opacity-70" : ""
                }`}
              >
                <div className="font-medium text-md-ink dark:text-md-mist">{r.title}</div>
                <p className="mt-1 text-xs text-md-muted">{r.body}</p>
                {!r.readAt && (
                  <button
                    type="button"
                    className="mt-2 text-xs text-md-accent hover:underline"
                    onClick={() => void markRead(r.id)}
                  >
                    Mark read
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
