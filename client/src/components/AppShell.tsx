import { NavLink } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

const navCls = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-3 py-2 text-sm transition ${
    isActive
      ? "bg-md-accent/20 font-semibold text-md-ink dark:text-md-mist"
      : "text-md-ink/80 hover:bg-black/5 dark:text-md-mist/80 dark:hover:bg-white/5"
  }`;

export function AppShell({
  children,
  title,
  headerRight,
}: {
  children: React.ReactNode;
  title?: string;
  headerRight?: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <div className="flex min-h-screen bg-md-mist text-md-ink dark:bg-md-ink dark:text-md-mist">
      <aside className="hidden w-64 flex-col border-r border-md-muted/25 bg-md-slate/40 dark:border-md-mist/15 dark:bg-md-panel lg:flex">
        <div className="border-b border-md-muted/20 px-5 py-6 dark:border-md-mist/10">
          <div className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-md-muted">
            Maddesigner
          </div>
          <div className="mt-2 font-display text-lg font-bold text-md-ink dark:text-md-mist">
            Agency console
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <div className="px-2 text-xs font-semibold uppercase tracking-wider text-md-muted">Navigate</div>
          <ul className="mt-2 space-y-1">
            <li>
              <NavLink to="/" className={navCls} end>
                Dashboard
              </NavLink>
            </li>
            <li>
              <NavLink to="/clients" className={navCls}>
                Clients
              </NavLink>
            </li>
            <li>
              <NavLink to="/campaigns/new" className={navCls}>
                New campaign
              </NavLink>
            </li>
            <li>
              <NavLink to="/brief" className={navCls}>
                Brief builder
              </NavLink>
            </li>
            <li>
              <NavLink to="/briefs" className={navCls}>
                Saved briefs
              </NavLink>
            </li>
            <li>
              <NavLink to="/tools" className={navCls}>
                AI copy tools
              </NavLink>
            </li>
            <li>
              <NavLink to="/alerts" className={navCls}>
                Alert rules
              </NavLink>
            </li>
            <li>
              <NavLink to="/settings" className={navCls}>
                Settings
              </NavLink>
            </li>
          </ul>
        </nav>
        <div className="border-t border-md-muted/20 p-4 text-xs text-md-muted dark:border-md-mist/10">
          {user ? (
            <>
              <div className="truncate">{user.email}</div>
              <button
                type="button"
                className="mt-2 text-md-accent hover:underline"
                onClick={() => logout()}
              >
                Sign out
              </button>
            </>
          ) : (
            <NavLink to="/login" className="text-md-accent hover:underline">
              Sign in
            </NavLink>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-3 border-b border-md-muted/25 bg-white/50 px-4 py-3 backdrop-blur dark:border-md-mist/10 dark:bg-md-panel/90 lg:px-8">
          <div className="min-w-0 flex-1 lg:hidden">
            <div className="font-display text-sm font-bold">Maddesigner</div>
          </div>
          {title && (
            <div className="hidden min-w-0 flex-1 lg:block">
              <h1 className="font-display text-xl font-bold lg:text-2xl">{title}</h1>
            </div>
          )}
          <div className="flex items-center gap-2">
            {headerRight}
            <button
              type="button"
              onClick={toggle}
              className="rounded-lg border border-md-muted/40 px-3 py-2 text-xs font-medium dark:border-md-muted/30"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-auto">{children}</div>
      </div>
    </div>
  );
}
