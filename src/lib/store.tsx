import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  BioTrackBackup,
  BioTrackData,
  DashboardWidgetConfig,
  EntityName,
  GradingStep,
  RouteId,
} from "@/types/biotrack";
import {
  ENTITY_NAMES,
  deleteRecordFromDb,
  loadAllData,
  mergeData,
  putRecord,
  replaceAllData,
  resetToFreshSeed,
} from "@/lib/db";
import { createEmptyData } from "@/lib/seed";
import { DEFAULT_SCALE, parseScale } from "@/lib/academics";
import { parseEnabledModules, type OptionalModuleConfig } from "@/lib/templates";
import { createId, nowIso } from "@/lib/utils";

export interface ToastItem {
  id: string;
  message: string;
  tone: "success" | "error" | "info";
}

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetConfig[] = [
  { id: "kpis", label: "Core KPIs", visible: true },
  { id: "goals", label: "Daily & Weekly Goals", visible: true },
  { id: "roadmap_chart", label: "Monthly & Semester Progress", visible: true },
  { id: "deadlines", label: "Upcoming Deadlines", visible: true },
  { id: "study_hours", label: "Learning Hours Trend", visible: true },
  { id: "portfolio_snapshot", label: "Projects, Internships & Scholarships", visible: true },
  { id: "ielts_snapshot", label: "IELTS Progress", visible: true },
  { id: "state_legend", label: "Verification State Legend", visible: true },
];

interface BioTrackContextValue {
  data: BioTrackData;
  loading: boolean;
  error: string | null;
  lastSavedAt: string | null;
  isOnline: boolean;
  route: RouteId;
  setRoute: (route: RouteId) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem["tone"]) => void;
  dismissToast: (id: string) => void;
  // CRUD
  addRecord: <K extends EntityName>(
    entity: K,
    fields: Omit<BioTrackData[K][number], "id" | "created_at" | "updated_at"> & Partial<Pick<BioTrackData[K][number], "id">>,
  ) => Promise<BioTrackData[K][number]>;
  updateRecord: <K extends EntityName>(
    entity: K,
    id: string,
    patch: Partial<BioTrackData[K][number]>,
  ) => Promise<void>;
  deleteRecord: (entity: EntityName, id: string) => Promise<void>;
  // Settings helpers
  getSetting: (key: string, fallback?: string) => string;
  setSetting: (key: string, value: string) => Promise<void>;
  gradingScale: GradingStep[];
  dashboardWidgets: DashboardWidgetConfig[];
  setDashboardWidgets: (widgets: DashboardWidgetConfig[]) => Promise<void>;
  enabledModules: OptionalModuleConfig;
  setEnabledModules: (modules: OptionalModuleConfig) => Promise<void>;
  onboardingCompleted: boolean;
  wizardOpen: boolean;
  setWizardOpen: (open: boolean) => void;
  activeFocusTask: { id: string; title: string } | null;
  setActiveFocusTask: (task: { id: string; title: string } | null) => void;
  // Backup / restore / import
  buildBackup: () => BioTrackBackup;
  restoreBackup: (incoming: BioTrackData, mode: "replace" | "merge") => Promise<{ added: number; updated: number; skipped: number }>;
  resetAllData: () => Promise<void>;
  refreshFromDb: () => Promise<void>;
}

const BioTrackContext = createContext<BioTrackContextValue | null>(null);

const VALID_ROUTES: RouteId[] = [
  "dashboard",
  "academics",
  "roadmap",
  "skills",
  "projects",
  "research",
  "papers",
  "discover",
  "tools",
  "study-abroad",
  "scholarships",
  "ielts",
  "planner",
  "documents",
  "final-year",
  "settings",
];

function readRouteFromHash(): RouteId {
  if (typeof window === "undefined") return "dashboard";
  const hash = window.location.hash.replace(/^#\/?/, "").split("?")[0] as RouteId;
  return VALID_ROUTES.includes(hash) ? hash : "dashboard";
}

export function BioTrackProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<BioTrackData>(createEmptyData);
  const dataRef = useRef<BioTrackData>(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [route, setRouteState] = useState<RouteId>(readRouteFromHash);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [activeFocusTask, setActiveFocusTask] = useState<{ id: string; title: string } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastItem["tone"] = "success") => {
      const id = createId("tst");
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    [],
  );

  const setRoute = useCallback((next: RouteId) => {
    setRouteState(next);
    if (typeof window !== "undefined") {
      window.location.hash = `#/${next}`;
    }
    if (next !== "projects") {
      setSelectedProjectId(null);
    }
  }, []);

  useEffect(() => {
    const onHash = () => setRouteState(readRouteFromHash());
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const refreshFromDb = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const loaded = await loadAllData();
      setData(loaded);
      setLastSavedAt(nowIso());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open local IndexedDB storage.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshFromDb();
  }, [refreshFromDb]);

  const addRecord = useCallback(
    async <K extends EntityName>(
      entity: K,
      fields: Omit<BioTrackData[K][number], "id" | "created_at" | "updated_at"> &
        Partial<Pick<BioTrackData[K][number], "id">>,
    ): Promise<BioTrackData[K][number]> => {
      const ts = nowIso();
      const record = {
        ...fields,
        id: fields.id || createId(entity.slice(0, 3).toLowerCase()),
        created_at: ts,
        updated_at: ts,
      } as BioTrackData[K][number];
      await putRecord(entity, record);
      setData((prev) => ({
        ...prev,
        [entity]: [...prev[entity], record],
      }));
      setLastSavedAt(ts);
      return record;
    },
    [],
  );

  const updateRecord = useCallback(
    async <K extends EntityName>(entity: K, id: string, patch: Partial<BioTrackData[K][number]>) => {
      const ts = nowIso();
      const currentList = dataRef.current[entity];
      const existing = currentList.find((item) => item.id === id);
      if (!existing) return;
      const updated = { ...existing, ...patch, id, updated_at: ts } as BioTrackData[K][number];
      await putRecord(entity, updated);
      setData((prev) => {
        const idx = prev[entity].findIndex((item) => item.id === id);
        if (idx === -1) return prev;
        const nextList = prev[entity].slice();
        nextList[idx] = updated;
        const next = { ...prev, [entity]: nextList };
        dataRef.current = next;
        return next;
      });
      setLastSavedAt(ts);
    },
    [],
  );

  const deleteRecord = useCallback(async (entity: EntityName, id: string) => {
    const snapshot = dataRef.current;
    const childTaskIds =
      entity === "Project" ? snapshot.ProjectTask.filter((t) => t.project_id === id).map((t) => t.id) : [];
    const childLogIds =
      entity === "Internship" ? snapshot.ResearchLog.filter((l) => l.internship_id === id).map((l) => l.id) : [];

    await deleteRecordFromDb(entity, id);
    await Promise.all([
      ...childTaskIds.map((tid) => deleteRecordFromDb("ProjectTask", tid)),
      ...childLogIds.map((lid) => deleteRecordFromDb("ResearchLog", lid)),
    ]);

    const ts = nowIso();
    setData((prev) => {
      const next: BioTrackData = {
        ...prev,
        [entity]: prev[entity].filter((item) => item.id !== id),
      };
      if (entity === "Project") {
        next.ProjectTask = prev.ProjectTask.filter((t) => t.project_id !== id);
      }
      if (entity === "Internship") {
        next.ResearchLog = prev.ResearchLog.filter((l) => l.internship_id !== id);
      }
      dataRef.current = next;
      return next;
    });
    setLastSavedAt(ts);
  }, []);

  const getSetting = useCallback(
    (key: string, fallback = ""): string => {
      const found = data.AppSetting.find((s) => s.key === key);
      return found ? found.value : fallback;
    },
    [data.AppSetting],
  );

  const setSetting = useCallback(
    async (key: string, value: string) => {
      const existing = data.AppSetting.find((s) => s.key === key);
      if (existing) {
        await updateRecord("AppSetting", existing.id, { value });
      } else {
        await addRecord("AppSetting", { id: `set_${key}`, key, value });
      }
    },
    [addRecord, data.AppSetting, updateRecord],
  );

  const gradingScale = useMemo<GradingStep[]>(() => {
    const raw = data.AppSetting.find((s) => s.key === "grading_scale")?.value;
    return raw ? parseScale(raw) : DEFAULT_SCALE;
  }, [data.AppSetting]);

  const dashboardWidgets = useMemo<DashboardWidgetConfig[]>(() => {
    const raw = data.AppSetting.find((s) => s.key === "dashboard_widgets")?.value;
    if (!raw) return DEFAULT_DASHBOARD_WIDGETS;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        const known = new Map(DEFAULT_DASHBOARD_WIDGETS.map((w) => [w.id, w]));
        const ordered: DashboardWidgetConfig[] = [];
        for (const item of parsed) {
          if (item && typeof item.id === "string" && known.has(item.id)) {
            ordered.push({
              id: item.id,
              label: known.get(item.id)!.label,
              visible: Boolean(item.visible),
            });
            known.delete(item.id);
          }
        }
        known.forEach((w) => ordered.push(w));
        return ordered;
      }
    } catch {
      /* fallback */
    }
    return DEFAULT_DASHBOARD_WIDGETS;
  }, [data.AppSetting]);

  const setDashboardWidgets = useCallback(
    async (widgets: DashboardWidgetConfig[]) => {
      await setSetting("dashboard_widgets", JSON.stringify(widgets));
    },
    [setSetting],
  );

  const enabledModules = useMemo<OptionalModuleConfig>(() => {
    const raw = data.AppSetting.find((s) => s.key === "enabled_modules")?.value;
    return parseEnabledModules(raw);
  }, [data.AppSetting]);

  const themeMode = data.AppSetting.find((s) => s.key === "theme_mode")?.value === "light" ? "light" : "dark";

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.classList.toggle("light", themeMode === "light");
    root.classList.toggle("dark", themeMode === "dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", themeMode === "light" ? "#f6f4ef" : "#0b0f14");
  }, [themeMode]);

  const setEnabledModules = useCallback(
    async (modules: OptionalModuleConfig) => {
      await setSetting("enabled_modules", JSON.stringify(modules));
    },
    [setSetting],
  );

  // If onboarding_completed is explicitly "false" -> show wizard.
  // Existing users/imported backups without the flag skip directly to dashboard.
  const onboardingCompleted = useMemo(() => {
    const flag = data.AppSetting.find((s) => s.key === "onboarding_completed")?.value;
    return flag !== "false";
  }, [data.AppSetting]);

  const buildBackup = useCallback((): BioTrackBackup => {
    return {
      schemaVersion: 2,
      schema_version: 2,
      app: "BioTrack",
      exported_at: nowIso(),
      data,
    };
  }, [data]);

  const restoreBackup = useCallback(
    async (incoming: BioTrackData, mode: "replace" | "merge") => {
      const normalized = createEmptyData();
      const ts = nowIso();
      for (const name of ENTITY_NAMES) {
        const list = Array.isArray(incoming[name]) ? incoming[name] : [];
        (normalized[name] as unknown[]) = list
          .filter((item) => item && typeof item === "object")
          .map((item) => {
            const obj = item as unknown as Record<string, unknown>;
            return {
              ...obj,
              id: typeof obj.id === "string" && obj.id ? obj.id : createId(name.slice(0, 3).toLowerCase()),
              created_at: typeof obj.created_at === "string" ? obj.created_at : ts,
              updated_at: typeof obj.updated_at === "string" ? obj.updated_at : ts,
            };
          });
      }

      // Deduplicate AppSetting by key (e.g. Base44 imports with random IDs) keeping the newest updated_at
      if (normalized.AppSetting.length > 0) {
        const byKey = new Map<string, BioTrackData["AppSetting"][number]>();
        for (const s of normalized.AppSetting) {
          if (!s.key) continue;
          const prev = byKey.get(s.key);
          if (!prev || new Date(s.updated_at || 0).getTime() >= new Date(prev.updated_at || 0).getTime()) {
            byKey.set(s.key, { ...s, id: `set_${s.key}` });
          }
        }
        normalized.AppSetting = Array.from(byKey.values());
      }

      if (mode === "replace") {
        await replaceAllData(normalized, false);
        setData(normalized);
        setLastSavedAt(ts);
        const total = ENTITY_NAMES.reduce((sum, n) => sum + normalized[n].length, 0);
        return { added: total, updated: 0, skipped: 0 };
      }

      const result = await mergeData(normalized);
      const reloaded = await loadAllData();
      setData(reloaded);
      setLastSavedAt(ts);
      return result;
    },
    [],
  );

  const resetAllData = useCallback(async () => {
    const fresh = await resetToFreshSeed();
    const flag = fresh.AppSetting.find((s) => s.key === "onboarding_completed");
    if (flag) {
      const updated = { ...flag, value: "true" };
      await putRecord("AppSetting", updated);
      fresh.AppSetting = fresh.AppSetting.map((s) => (s.id === flag.id ? updated : s));
    }
    setData(fresh);
    setLastSavedAt(nowIso());
    notify("Workspace reset to B.Sc. Biotechnology (2026–2029) template.", "info");
  }, [notify]);

  const value: BioTrackContextValue = {
    data,
    loading,
    error,
    lastSavedAt,
    isOnline,
    route,
    setRoute,
    selectedProjectId,
    setSelectedProjectId,
    searchOpen,
    setSearchOpen,
    toasts,
    notify,
    dismissToast,
    addRecord,
    updateRecord,
    deleteRecord,
    getSetting,
    setSetting,
    gradingScale,
    dashboardWidgets,
    setDashboardWidgets,
    enabledModules,
    setEnabledModules,
    onboardingCompleted,
    wizardOpen,
    setWizardOpen,
    activeFocusTask,
    setActiveFocusTask,
    buildBackup,
    restoreBackup,
    resetAllData,
    refreshFromDb,
  };

  return <BioTrackContext.Provider value={value}>{children}</BioTrackContext.Provider>;
}

export function useBioTrack() {
  const ctx = useContext(BioTrackContext);
  if (!ctx) {
    throw new Error("useBioTrack must be used inside BioTrackProvider");
  }
  return ctx;
}
