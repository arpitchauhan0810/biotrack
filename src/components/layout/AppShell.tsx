import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  GraduationCap,
  Map,
  Sparkles,
  GitBranch,
  FlaskConical,
  BookOpen,
  Globe2,
  Award,
  Languages,
  CalendarClock,
  FolderLock,
  ScrollText,
  Settings,
  Compass,
  Wrench,
  Search,
  Menu,
  X,
  Wifi,
  WifiOff,
  Dna,
  CheckCircle2,
  AlertCircle,
  Info,
  Bell,
  Sun,
  Moon,
  LogOut,
  Cloud,
} from "lucide-react";
import { useBioTrack } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { collectDueReminders, sendBrowserNotification } from "@/lib/notifications";
import { ROUTE_MODULE_MAP } from "@/lib/templates";
import type { RouteId } from "@/types/biotrack";
import { cn, todayIso } from "@/lib/utils";

// Lazy-load GlobalSearchModal so it adds zero mount cost until opened
const GlobalSearchModal = lazy(() =>
  import("@/components/common/GlobalSearchModal").then((m) => ({ default: m.GlobalSearchModal })),
);

interface NavItem {
  id: RouteId;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "Core" | "Research & Portfolio" | "Master's Prep" | "System";
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard, group: "Core" },
  { id: "academics", label: "Academics", shortLabel: "Grades", icon: GraduationCap, group: "Core" },
  { id: "roadmap", label: "Learning Roadmap", shortLabel: "Roadmap", icon: Map, group: "Core" },
  { id: "skills", label: "Skills & Courses", icon: Sparkles, group: "Core" },
  { id: "planner", label: "Calendar & Focus", shortLabel: "Focus", icon: CalendarClock, group: "Core" },
  { id: "projects", label: "GitHub Portfolio", icon: GitBranch, group: "Research & Portfolio" },
  { id: "discover", label: "Discover & Catalog", icon: Compass, group: "Research & Portfolio" },
  { id: "tools", label: "Bio Lab Tools", icon: Wrench, group: "Research & Portfolio" },
  { id: "research", label: "Internships & CRM", icon: FlaskConical, group: "Research & Portfolio" },
  { id: "papers", label: "Paper Library", icon: BookOpen, group: "Research & Portfolio" },
  { id: "final-year", label: "Final-Year Thesis", icon: ScrollText, group: "Research & Portfolio" },
  { id: "study-abroad", label: "Study Abroad", icon: Globe2, group: "Master's Prep" },
  { id: "scholarships", label: "Scholarships", icon: Award, group: "Master's Prep" },
  { id: "ielts", label: "IELTS Centre", icon: Languages, group: "Master's Prep" },
  { id: "documents", label: "Document Vault", icon: FolderLock, group: "Master's Prep" },
  { id: "settings", label: "Settings & Backup", icon: Settings, group: "System" },
];

const GROUPS: NavItem["group"][] = ["Core", "Research & Portfolio", "Master's Prep", "System"];

const MOBILE_BOTTOM_TABS: Array<{ id: RouteId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "dashboard", label: "Home", icon: LayoutDashboard },
  { id: "academics", label: "Grades", icon: GraduationCap },
  { id: "roadmap", label: "Roadmap", icon: Map },
  { id: "planner", label: "Focus", icon: CalendarClock },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    data,
    route,
    setRoute,
    searchOpen,
    setSearchOpen,
    isOnline,
    lastSavedAt,
    toasts,
    dismissToast,
    getSetting,
    setSetting,
    enabledModules,
  } = useBioTrack();
  const auth = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        const modKey = ROUTE_MODULE_MAP[item.id];
        return modKey ? enabledModules[modKey] : true;
      }),
    [enabledModules],
  );
  const startYear = getSetting("start_year", "2026");
  const gradYear = getSetting("graduation", "2029");
  const yearRange = `${startYear}–${gradYear}`;
  const displayName = getSetting("display_name", "");

  const dueReminders = useMemo(() => collectDueReminders(data, 3), [data]);
  const notificationsEnabled = getSetting("notifications_enabled", "false") === "true";
  const isLightTheme = getSetting("theme_mode", "light") !== "dark";
  const toggleTheme = () => {
    void setSetting("theme_mode", isLightTheme ? "dark" : "light");
  };

  // Fire at most one daily digest notification for due/overdue items when user opted in.
  useEffect(() => {
    if (!notificationsEnabled || !dueReminders.length) return;
    const today = todayIso();
    if (getSetting("last_reminder_check", "") === today) return;
    const overdueCount = dueReminders.filter((r) => r.daysLeft < 0).length;
    const todayCount = dueReminders.filter((r) => r.daysLeft === 0).length;
    const body =
      overdueCount || todayCount
        ? `${todayCount} due today · ${overdueCount} overdue · ${dueReminders.length} total in next 3 days.`
        : `${dueReminders.length} upcoming deadline${dueReminders.length === 1 ? "" : "s"} in the next 3 days.`;
    sendBrowserNotification("BioTrack Daily Reminders", body, `biotrack-daily-${today}`);
    void setSetting("last_reminder_check", today);
  }, [notificationsEnabled, dueReminders, getSetting, setSetting]);

  const savedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : "—";

  const sidebarContent = (
    <div className="flex h-full flex-col glass-chrome">
      <div className="flex items-center gap-2.5 border-b border-sidebar-border px-4 py-4">
        <div
          className="bt-float flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          style={{
            background: "var(--accent-amber-soft)",
            borderColor: "rgba(229, 169, 42, 0.28)",
          }}
        >
          <img src="./images/icons/biotech.png" alt="BioTrack" className="bt-cutout h-8 w-8" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-sm font-bold text-foreground">
            {displayName ? `${displayName}'s Tracker` : "BioTrack"}
          </p>
          <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {yearRange}
          </p>
        </div>
        <button
          type="button"
          className="btn-icon h-11 w-11 min-h-[44px] min-w-[44px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={() => {
            setSearchOpen(true);
            setMobileOpen(false);
          }}
          className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-foreground hover:text-foreground focus-ring"
        >
          <span className="flex items-center gap-2">
            <Search className="h-4 w-4" />
            Quick search…
          </span>
          <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
        </button>
      </div>

      <nav className="mt-3 flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Primary navigation">
        {GROUPS.map((group) => {
          const items = visibleNavItems.filter((item) => item.group === group);
          if (!items.length) return null;
          return (
            <div key={group}>
              <p className="label-mono mb-1.5 px-3 text-[9px]">{group}</p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setRoute(item.id);
                        setMobileOpen(false);
                      }}
                      className={cn("nav-item w-full text-left focus-ring", active && "nav-item-active")}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", active && "text-primary")} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border px-4 py-3 space-y-2">
        {dueReminders.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setRoute("planner");
              setMobileOpen(false);
            }}
            className="flex min-h-[44px] w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-medium hover:opacity-90"
            style={{
              background: "var(--accent-amber-soft)",
              borderColor: "rgba(229, 169, 42, 0.34)",
              color: "var(--accent-amber)",
            }}
          >
            <span className="flex items-center gap-1.5">
              <Bell className="h-3.5 w-3.5" />
              {dueReminders.length} due / soon
            </span>
            <span className="font-mono text-[10px]">View →</span>
          </button>
        )}
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5 truncate">
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5 shrink-0 text-primary" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            )}
            {isOnline ? "Local · Online" : "Offline mode"}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="stat-num text-[10px]">{savedTime}</span>
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-icon h-8 w-8 min-h-[32px] min-w-[32px]"
              aria-label={isLightTheme ? "Switch to archival dark theme" : "Switch to paper light theme"}
              title={isLightTheme ? "Dark theme" : "Paper light theme"}
            >
              {isLightTheme ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        <p className="truncate text-[11px] text-muted-foreground/80">
          {getSetting("degree", "My Degree")} · Sem {getSetting("current_semester", "1")}
        </p>
        {auth.user && (
          <div className="flex items-center justify-between gap-2 border-t border-sidebar-border pt-2 text-[11px]">
            <span className="flex items-center gap-1.5 truncate text-primary">
              <Cloud className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{auth.user.email}</span>
            </span>
            <button
              type="button"
              onClick={() => void auth.signOut()}
              className="btn-ghost min-h-[28px] shrink-0 px-2 py-0.5 text-[10px]"
              aria-label="Sign out"
            >
              <LogOut className="h-3 w-3" /> Out
            </button>
          </div>
        )}
        {auth.configured && !auth.user && auth.guestMode && (
          <button
            type="button"
            onClick={auth.exitGuestMode}
            className="btn-secondary min-h-[34px] w-full text-[11px]"
          >
            <Cloud className="h-3.5 w-3.5 text-primary" /> Sign in / Create account
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen w-full overflow-x-clip bg-background">
      {/* Fixed ambient aurora mesh behind translucent liquid-glass cards (transform-only, zero blur) */}
      <div className="bt-ambient-mesh no-print" aria-hidden="true">
        <div className="bt-orb bt-orb-1" />
        <div className="bt-orb bt-orb-2" />
        <div className="bt-orb bt-orb-3" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="no-print sticky top-0 z-20 hidden h-screen w-60 shrink-0 border-r border-sidebar-border glass-chrome lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (zero backdrop-blur for 60fps) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/65" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-[min(280px,82vw)] border-r border-sidebar-border glass-chrome bt-enter">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Liquid-tinted Mobile Top Header — ZERO backdrop-filter blur, >= 44px tap targets */}
        <header className="no-print glass-chrome sticky top-0 z-30 flex items-center justify-between border-b border-border px-2 py-1.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="btn-icon h-11 w-11 min-h-[44px] min-w-[44px]"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: "var(--brand-gold)", color: "var(--brand-gold-ink)" }}
            >
              <Dna className="h-4 w-4" />
            </span>
            <span className="truncate font-heading text-sm font-bold">
              {displayName ? `${displayName}'s Ledger` : `BioTrack ${yearRange}`}
            </span>
          </div>
          <div className="flex items-center">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-icon h-11 w-11 min-h-[44px] min-w-[44px]"
              aria-label={isLightTheme ? "Switch to dark theme" : "Switch to light theme"}
            >
              {isLightTheme ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="btn-icon h-11 w-11 min-h-[44px] min-w-[44px]"
              aria-label="Open search"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main key={route} className="bt-enter mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-8 lg:px-8">
          {children}
        </main>
      </div>

      {/* Ergonomic Mobile Bottom Navigation (< 768px) — glass chrome, >= 44px tap targets */}
      <nav
        aria-label="Mobile quick navigation"
        className="no-print glass-chrome fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-border pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setRoute(tab.id);
                setMobileOpen(false);
              }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-[58px] min-w-[44px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium active:scale-[0.94] focus-ring",
                active ? "text-foreground" : "text-muted-foreground",
              )}
              style={{ transition: "transform 140ms ease, opacity 140ms ease" }}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="h-0.5 w-6 rounded-full"
                  style={{
                    position: "absolute",
                    top: 0,
                    backgroundColor: "var(--brand-gold)",
                  }}
                />
              )}
              <span
                className={cn(
                  "flex h-7 w-10 items-center justify-center rounded-full",
                  active && "text-foreground",
                )}
                style={
                  active
                    ? { backgroundColor: "var(--accent-amber-soft)", color: "var(--accent-amber)" }
                    : undefined
                }
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex min-h-[58px] min-w-[44px] flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium text-muted-foreground active:scale-[0.94] focus-ring"
          aria-label="More modules"
        >
          <span className="flex h-7 w-10 items-center justify-center rounded-full">
            <Menu className="h-[18px] w-[18px]" />
          </span>
          <span>More</span>
        </button>
      </nav>

      {/* Lazy-mounted Global Search Modal */}
      {searchOpen && (
        <Suspense fallback={null}>
          <GlobalSearchModal />
        </Suspense>
      )}

      {/* Solid Toast Stack — zero backdrop-blur */}
      <div className="no-print pointer-events-none fixed bottom-20 right-3 z-[110] flex max-w-[calc(100vw-24px)] flex-col gap-2 md:bottom-4 md:right-4 md:max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto bt-enter flex items-center gap-2.5 rounded-lg border bg-card px-3.5 py-2.5 text-xs shadow-lg",
              t.tone === "success" && "border-primary/40 text-foreground",
              t.tone === "error" && "border-destructive/50",
              t.tone === "info" && "border-border text-foreground",
            )}
            style={t.tone === "error" ? { color: "var(--accent-rose)" } : undefined}
            role="status"
          >
            {t.tone === "success" && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
            {t.tone === "error" && <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />}
            {t.tone === "info" && <Info className="h-4 w-4 shrink-0 text-sky-400" />}
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="btn-icon h-9 w-9 min-h-[36px] min-w-[36px]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
