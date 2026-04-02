import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { subDays, format, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { apiFetch } from "@/api/client";
import { AppShell } from "@/components/AppShell";
import { NotificationCenter } from "@/components/NotificationCenter";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import type { CampaignRow, ClientRow, MockBundle, TrendPoint } from "@/types";

type Preset = "7d" | "30d" | "90d" | "custom";

function computeKpis(rows: CampaignRow[]) {
  const impressions = rows.reduce((a, c) => a + c.impressions, 0);
  const clicks = rows.reduce((a, c) => a + c.clicks, 0);
  const conversions = rows.reduce((a, c) => a + c.conversions, 0);
  const spend = rows.reduce((a, c) => a + c.spend, 0);
  const ctr = impressions ? (clicks / impressions) * 100 : 0;
  const roas = spend ? (conversions * 95) / spend : 0;
  return { impressions, clicks, ctr, conversions, spend, roas };
}

function filterTrend(trend: TrendPoint[], from: Date, to: Date) {
  return trend.filter((p) => {
    const d = parseISO(p.date);
    return isWithinInterval(d, { start: startOfDay(from), end: endOfDay(to) });
  });
}

function presetFromSettings(v: unknown): Preset | null {
  if (v === "7d" || v === "30d" || v === "90d") return v;
  return null;
}

export function DashboardPage() {
  const { token, user, logout } = useAuth();
  const { theme } = useTheme();
  const [mock, setMock] = useState<MockBundle | null>(null);
  const [apiRows, setApiRows] = useState<CampaignRow[]>([]);
  const [apiTrend, setApiTrend] = useState<TrendPoint[]>([]);
  const [apiClients, setApiClients] = useState<ClientRow[]>([]);
  const [preset, setPreset] = useState<Preset>("30d");
  const [presetHydrated, setPresetHydrated] = useState(false);
  const [customFrom, setCustomFrom] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [customTo, setCustomTo] = useState(format(new Date(), "yyyy-MM-dd"));
  const [sortKey, setSortKey] = useState<keyof CampaignRow>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [filterClientId, setFilterClientId] = useState<string | null>(null);
  const [filterClientName, setFilterClientName] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/mock/campaigns.json")
      .then((r) => r.json())
      .then((j: MockBundle) => setMock(j));
  }, []);

  const loadApi = useCallback(async () => {
    if (!token) return;
    const [camp, trendRes, clientsRes] = await Promise.all([
      apiFetch<{ data: CampaignRow[] }>("/api/campaigns?pageSize=100", { token }),
      apiFetch<{ data: TrendPoint[] }>("/api/analytics/daily-trend", { token }),
      apiFetch<{ data: ClientRow[] }>("/api/clients?pageSize=100", { token }).catch(() => ({
        data: [] as ClientRow[],
      })),
    ]);
    setApiRows(camp.data);
    setApiTrend(trendRes.data);
    setApiClients(clientsRes.data);
  }, [token]);

  useEffect(() => {
    if (token) void loadApi();
  }, [token, loadApi]);

  useEffect(() => {
    if (!token || presetHydrated) return;
    let cancelled = false;
    void (async () => {
      try {
        const r = await apiFetch<{ settings: Record<string, unknown> }>("/api/settings/me", { token });
        if (cancelled) return;
        const p = presetFromSettings(r.settings?.defaultChartRange);
        if (p) setPreset(p);
      } catch {
      } finally {
        if (!cancelled) setPresetHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, presetHydrated]);

  const { from, to } = useMemo(() => {
    const end = new Date();
    if (preset === "custom") {
      return { from: parseISO(customFrom), to: parseISO(customTo) };
    }
    const days = preset === "7d" ? 7 : preset === "30d" ? 30 : 90;
    return { from: subDays(end, days - 1), to: end };
  }, [preset, customFrom, customTo]);

  const baseRows: CampaignRow[] = useMemo(() => {
    if (token && apiRows.length) return apiRows;
    if (mock?.campaigns) {
      return mock.campaigns.map((c) => ({
        ...c,
        ctr: c.impressions ? (c.clicks / c.impressions) * 100 : 0,
        roas: c.spend ? (c.conversions * 95) / c.spend : 0,
      }));
    }
    return [];
  }, [token, apiRows, mock]);

  const chartData = useMemo(() => {
    if (token && apiTrend.length) return filterTrend(apiTrend, from, to);
    if (mock?.dailyTrend) return filterTrend(mock.dailyTrend, from, to);
    return [];
  }, [token, apiTrend, mock, from, to]);

  const hasClientDirectory = Boolean(token && apiClients.length > 0);

  const filteredRows = useMemo(() => {
    let r = baseRows;
    if (filterClientId) r = r.filter((c) => c.clientId === filterClientId);
    else if (filterClientName) r = r.filter((c) => c.client === filterClientName);
    if (statusFilter !== "all") r = r.filter((c) => c.status === statusFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      r = r.filter((c) => c.name.toLowerCase().includes(q) || c.client.toLowerCase().includes(q));
    }
    const dir = sortDir === "asc" ? 1 : -1;
    return [...r].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });
  }, [baseRows, filterClientId, filterClientName, statusFilter, query, sortKey, sortDir]);

  const kpis = useMemo(() => computeKpis(filteredRows), [filteredRows]);

  const clientNamesFromRows = useMemo(
    () => [...new Set(baseRows.map((c) => c.client))].sort(),
    [baseRows],
  );

  function clearClientFilter() {
    setFilterClientId(null);
    setFilterClientName(null);
  }

  function selectClientFilter(id: string, name: string) {
    if (hasClientDirectory) {
      setFilterClientName(null);
      setFilterClientId(id);
    } else {
      setFilterClientId(null);
      setFilterClientName(name);
    }
  }

  const isClientFilterActive = (id: string, name: string) =>
    hasClientDirectory ? filterClientId === id : filterClientName === name;

  function toggleSort(key: keyof CampaignRow) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const axisColor = theme === "dark" ? "#DDDBD6" : "#5E5C57";
  const gridColor = theme === "dark" ? "#2A2A27" : "#C9C7C2";

  const chipBase =
    "shrink-0 snap-start rounded-full px-3.5 py-2 text-xs font-semibold transition border border-transparent";
  const chipOn = "bg-md-accent text-white border-md-accent shadow-sm";
  const chipOff =
    "bg-white/90 text-md-ink border-md-muted/25 hover:border-md-accent/40 dark:bg-md-panel/90 dark:text-md-mist dark:border-md-mist/15";

  return (
    <AppShell title="Campaign performance" headerRight={<NotificationCenter />}>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-md-muted/25 bg-white/50 px-4 py-3 backdrop-blur dark:border-md-mist/10 dark:bg-md-panel/90 lg:hidden">
          <p className="text-sm text-md-muted dark:text-md-mutedOnDark">
            {token && user ? (
              <>
                {user.email} ·{" "}
                <button type="button" className="text-md-accent hover:underline" onClick={logout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link className="text-md-accent hover:underline" to="/login">
                  Sign in
                </Link>{" "}
                for live data
              </>
            )}
          </p>
        </div>

        <main className="flex-1 space-y-6 px-4 py-6 lg:px-8">
          <h1 className="font-display text-xl font-bold lg:hidden">Campaign performance</h1>
          <section className="rounded-2xl border border-md-muted/20 bg-white/85 p-4 shadow-sm dark:border-md-mist/10 dark:bg-md-panel/75 lg:p-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
              <div className="min-w-0 lg:max-w-md">
                <h2 className="font-display text-sm font-semibold text-md-ink dark:text-md-mist">Date range</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(
                    [
                      ["7d", "Last 7d"],
                      ["30d", "Last 30d"],
                      ["90d", "Last 90d"],
                      ["custom", "Custom"],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setPreset(k)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        preset === k
                          ? "bg-md-accent text-white"
                          : "bg-white/70 text-md-ink hover:bg-white dark:bg-md-ink/40 dark:text-md-mist"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {preset === "custom" && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    <label className="text-xs text-md-muted">
                      From
                      <input
                        type="date"
                        value={customFrom}
                        onChange={(e) => setCustomFrom(e.target.value)}
                        className="ml-1 rounded-lg border border-md-muted/40 bg-transparent px-2 py-1.5 text-sm dark:border-md-muted/30"
                      />
                    </label>
                    <label className="text-xs text-md-muted">
                      To
                      <input
                        type="date"
                        value={customTo}
                        onChange={(e) => setCustomTo(e.target.value)}
                        className="ml-1 rounded-lg border border-md-muted/40 bg-transparent px-2 py-1.5 text-sm dark:border-md-muted/30"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 border-t border-md-muted/15 pt-5 dark:border-md-mist/10 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-md-ink dark:text-md-mist">Client filter</h2>
                  </div>
                  {token && (
                    <Link
                      to="/clients"
                      className="text-xs font-medium text-md-accent hover:underline"
                    >
                      Manage clients
                    </Link>
                  )}
                </div>
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-mandatory">
                  <button
                    type="button"
                    onClick={clearClientFilter}
                    className={`${chipBase} ${filterClientId === null && filterClientName === null ? chipOn : chipOff}`}
                  >
                    All clients
                  </button>
                  {hasClientDirectory
                    ? apiClients.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => selectClientFilter(c.id, c.name)}
                          className={`max-w-[200px] truncate ${chipBase} ${isClientFilterActive(c.id, c.name) ? chipOn : chipOff}`}
                        >
                          {c.name}
                        </button>
                      ))
                    : clientNamesFromRows.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => selectClientFilter("", name)}
                          className={`max-w-[200px] truncate ${chipBase} ${isClientFilterActive("", name) ? chipOn : chipOff}`}
                        >
                          {name}
                        </button>
                      ))}
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {(
              [
                ["Impressions", kpis.impressions.toLocaleString()],
                ["Clicks", kpis.clicks.toLocaleString()],
                ["CTR", `${kpis.ctr.toFixed(2)}%`],
                ["Conversions", kpis.conversions.toLocaleString()],
                ["Spend", `$${kpis.spend.toLocaleString(undefined, { maximumFractionDigits: 0 })}`],
                ["ROAS", kpis.roas.toFixed(2)],
              ] as const
            ).map(([label, val]) => (
              <div
                key={label}
                className="rounded-2xl border border-md-muted/20 bg-white/80 p-4 shadow-sm dark:border-md-mist/10 dark:bg-md-panel/80"
              >
                <div className="text-xs font-medium uppercase tracking-wide text-md-muted">{label}</div>
                <div className="mt-2 font-display text-2xl font-bold text-md-accent">{val}</div>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-md-muted/20 bg-white/80 p-4 dark:border-md-mist/10 dark:bg-md-panel/80 lg:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">30-day trend</h2>
            </div>
            <div className="mt-4 h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="date" tick={{ fill: axisColor, fontSize: 10 }} />
                  <YAxis tick={{ fill: axisColor, fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      background: theme === "dark" ? "#1E1E1C" : "#fff",
                      border: "1px solid #FF1A00",
                      borderRadius: 8,
                    }}
                  />
                  <Line type="monotone" dataKey="impressions" stroke="#FF1A00" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="clicks" stroke="#FF5C4D" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-md-muted/20 bg-white/80 p-4 dark:border-md-mist/10 dark:bg-md-panel/80 lg:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display text-lg font-semibold">Campaigns</h2>
                {token && (
                  <Link
                    to="/campaigns/new"
                    className="rounded-lg bg-md-accent px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    New campaign
                  </Link>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  placeholder="Search name or client"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="min-w-[200px] flex-1 rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 text-sm dark:border-md-muted/30"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-md-muted/40 bg-transparent px-3 py-2 text-sm dark:border-md-muted/30"
                >
                  <option value="all">All status</option>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-md-muted/30 text-xs uppercase text-md-muted dark:border-md-mist/10">
                    {(
                      [
                        ["name", "Campaign"],
                        ["client", "Client"],
                        ["status", "Status"],
                        ["budget", "Budget"],
                        ["spend", "Spend"],
                        ["impressions", "Impr."],
                        ["clicks", "Clicks"],
                        ["ctr", "CTR %"],
                        ["conversions", "Conv."],
                        ["roas", "ROAS"],
                      ] as const
                    ).map(([key, label]) => (
                      <th key={key} className="whitespace-nowrap px-3 py-2">
                        <button
                          type="button"
                          className="font-semibold hover:text-md-accent"
                          onClick={() => toggleSort(key)}
                        >
                          {label}
                          {sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
                        </button>
                      </th>
                    ))}
                    {token && <th className="px-3 py-2 text-right"> </th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((c) => (
                    <tr
                      key={c.id}
                      className="border-b border-md-muted/15 last:border-0 dark:border-md-mist/10"
                    >
                      <td className="px-3 py-2 font-medium">{c.name}</td>
                      <td className="px-3 py-2 text-md-muted">{c.client}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                            c.status === "active"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : c.status === "paused"
                                ? "bg-amber-500/15 text-amber-800 dark:text-amber-200"
                                : c.status === "completed"
                                  ? "bg-md-accent/15 text-md-accent"
                                  : "bg-md-muted/20 text-md-muted"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="px-3 py-2">${c.budget.toLocaleString()}</td>
                      <td className="px-3 py-2">${c.spend.toLocaleString()}</td>
                      <td className="px-3 py-2">{c.impressions.toLocaleString()}</td>
                      <td className="px-3 py-2">{c.clicks.toLocaleString()}</td>
                      <td className="px-3 py-2">{(c.ctr ?? 0).toFixed(2)}</td>
                      <td className="px-3 py-2">{c.conversions.toLocaleString()}</td>
                      <td className="px-3 py-2">{(c.roas ?? 0).toFixed(2)}</td>
                      {token && (
                        <td className="px-3 py-2 text-right">
                          <Link className="text-md-accent hover:underline" to={`/campaigns/${c.id}/edit`}>
                            Edit
                          </Link>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </AppShell>
  );
}
