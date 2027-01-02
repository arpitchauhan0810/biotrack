import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Loader2, Share2, X } from "lucide-react";
import { BioTrackProvider, useBioTrack } from "@/lib/store";
import { AuthProvider, useAuth } from "@/lib/auth";
import { hasRemoteBioTrackData, pullAllFromSupabase, pushAllToSupabase } from "@/lib/supabase";
import { replaceAllData } from "@/lib/db";
import { buildSeedData, createEmptyData } from "@/lib/seed";
import { nowIso } from "@/lib/utils";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGate } from "@/components/auth/AuthGate";
import {
  clearPresetFromLocation,
  isBlueprintHashRoute,
  readPresetFromLocation,
  type ShareablePreset,
} from "@/lib/sharePreset";

const OnboardingWizard = lazy(() =>
  import("@/components/onboarding/OnboardingWizard").then((m) => ({ default: m.OnboardingWizard })),
);
const BlueprintView = lazy(() =>
  import("@/components/onboarding/BlueprintView").then((m) => ({ default: m.BlueprintView })),
);
const DashboardPage = lazy(() => import("@/modules/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const AcademicsPage = lazy(() => import("@/modules/AcademicsPage").then((m) => ({ default: m.AcademicsPage })));
const RoadmapPage = lazy(() => import("@/modules/RoadmapPage").then((m) => ({ default: m.RoadmapPage })));
const SkillsPage = lazy(() => import("@/modules/SkillsPage").then((m) => ({ default: m.SkillsPage })));
const ProjectsPage = lazy(() => import("@/modules/ProjectsPage").then((m) => ({ default: m.ProjectsPage })));
const ResearchPage = lazy(() => import("@/modules/ResearchPage").then((m) => ({ default: m.ResearchPage })));
const PapersPage = lazy(() => import("@/modules/PapersPage").then((m) => ({ default: m.PapersPage })));
const DiscoverPage = lazy(() => import("@/modules/DiscoverPage").then((m) => ({ default: m.DiscoverPage })));
const BioToolsPage = lazy(() => import("@/modules/BioToolsPage").then((m) => ({ default: m.BioToolsPage })));
const StudyAbroadPage = lazy(() => import("@/modules/StudyAbroadPage").then((m) => ({ default: m.StudyAbroadPage })));
const ScholarshipsPage = lazy(() => import("@/modules/ScholarshipsPage").then((m) => ({ default: m.ScholarshipsPage })));
const IeltsPage = lazy(() => import("@/modules/IeltsPage").then((m) => ({ default: m.IeltsPage })));
const PlannerPage = lazy(() => import("@/modules/PlannerPage").then((m) => ({ default: m.PlannerPage })));
const VaultPage = lazy(() => import("@/modules/VaultPage").then((m) => ({ default: m.VaultPage })));
const FinalYearPage = lazy(() => import("@/modules/FinalYearPage").then((m) => ({ default: m.FinalYearPage })));
const SettingsPage = lazy(() => import("@/modules/SettingsPage").then((m) => ({ default: m.SettingsPage })));

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2.5 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
      <p className="font-mono text-[10px] uppercase tracking-[0.16em]">Loading module…</p>
    </div>
  );
}

function CloudSyncBridge() {
  const { user } = useAuth();
  const { data, loading, lastSavedAt, onboardingCompleted, restoreBackup, refreshFromDb, notify } = useBioTrack();
  const checkedUserRef = useRef<string | null>(null);
  const readyToPushUserRef = useRef<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);

  // Per-user isolation & pull/onboarding gate when a real Supabase user signs in
  useEffect(() => {
    if (!user || loading || checkedUserRef.current === user.id) return;
    checkedUserRef.current = user.id;

    void (async () => {
      const lastUserId = (() => {
        try {
          return localStorage.getItem("biotrack_last_user_id");
        } catch {
          return null;
        }
      })();
      const switchedAccount = lastUserId !== user.id;

      try {
        const hasRemote = await hasRemoteBioTrackData();
        if (hasRemote) {
          const remote = await pullAllFromSupabase();
          const mergedRemote = { ...createEmptyData(), ...remote };
          await restoreBackup(mergedRemote, switchedAccount ? "replace" : "merge");
          if (switchedAccount) notify("Synced your account data from cloud.");
        } else if (switchedAccount || onboardingCompleted) {
          // Brand-new Supabase account on a device that had previous local/sample data:
          // reset cleanly so they ALWAYS get the 3-step personalization questionnaire!
          const fresh = buildSeedData();
          const fullName =
            typeof user.user_metadata?.full_name === "string"
              ? user.user_metadata.full_name.trim()
              : "";
          const ts = nowIso();
          const nextSettings = fresh.AppSetting.map((s) => {
            if (s.key === "onboarding_completed") return { ...s, value: "false", updated_at: ts };
            if (s.key === "display_name" && fullName) return { ...s, value: fullName, updated_at: ts };
            return s;
          });
          if (fullName && !nextSettings.some((s) => s.key === "display_name")) {
            nextSettings.push({ id: "set_display_name", key: "display_name", value: fullName, created_at: ts, updated_at: ts });
          }
          await replaceAllData({ ...fresh, AppSetting: nextSettings }, true);
          await refreshFromDb();
        }
        try {
          localStorage.setItem("biotrack_last_user_id", user.id);
        } catch {
          /* ignore */
        }
        readyToPushUserRef.current = user.id;
      } catch (err) {
        if (switchedAccount) {
          notify(err instanceof Error ? err.message : "Could not reach cloud — using local workspace.", "info");
        }
        readyToPushUserRef.current = user.id;
      }
    })();
  }, [user, loading, onboardingCompleted, restoreBackup, refreshFromDb, notify]);

  // Debounced background push ONLY after initial pull/isolation check AND onboarding completes
  useEffect(() => {
    if (!user || loading || !onboardingCompleted) return;
    if (readyToPushUserRef.current !== user.id) return;
    if (!lastSavedAt) return;
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => {
      void pushAllToSupabase(data).catch((err) => {
        console.warn("BioTrack background sync deferred:", err);
      });
    }, 2500);
    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [user, lastSavedAt, data, loading, onboardingCompleted]);

  return null;
}

function RouterView() {
  const auth = useAuth();
  const { data, route, loading, error, refreshFromDb, onboardingCompleted, wizardOpen, setWizardOpen } = useBioTrack();
  const [incomingPreset, setIncomingPreset] = useState<ShareablePreset | null>(() => readPresetFromLocation());
  const [viewingBlueprint, setViewingBlueprint] = useState<boolean>(() => isBlueprintHashRoute());

  useEffect(() => {
    const syncPreset = () => {
      const next = readPresetFromLocation();
      if (next) {
        setIncomingPreset(next);
        setViewingBlueprint(isBlueprintHashRoute());
      }
    };
    window.addEventListener("popstate", syncPreset);
    window.addEventListener("hashchange", syncPreset);
    return () => {
      window.removeEventListener("popstate", syncPreset);
      window.removeEventListener("hashchange", syncPreset);
    };
  }, []);

  if (auth.loading || loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="font-mono text-xs uppercase tracking-[0.16em]">Loading BioTrack…</p>
      </div>
    );
  }

  // When Supabase Auth is configured on Vercel/.env.local, require Sign Up / Sign In (persistent session!)
  // or explicit guest local-only bypass before showing the dashboard/onboarding.
  if (auth.configured && !auth.user && !auth.guestMode && !viewingBlueprint) {
    return <AuthGate />;
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="panel max-w-md space-y-3 p-6 text-center">
          <h1 className="text-lg font-semibold text-foreground">Local Database Error</h1>
          <p className="text-sm text-muted-foreground">{error}</p>
          <button className="btn-primary" onClick={() => void refreshFromDb()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Dedicated read-only Blueprint URL-hash view (#/blueprint/<payload>)
  if (incomingPreset && viewingBlueprint) {
    const hasExistingData = onboardingCompleted && (data.Subject.length > 0 || data.RoadmapTask.length > 0);
    return (
      <Suspense fallback={<PageLoader />}>
        <BlueprintView
          preset={incomingPreset}
          hasExistingData={hasExistingData}
          onClose={() => {
            setIncomingPreset(null);
            setViewingBlueprint(false);
          }}
        />
      </Suspense>
    );
  }

  if (!onboardingCompleted || wizardOpen) {
    return (
      <Suspense fallback={<PageLoader />}>
        <OnboardingWizard
          initialPreset={incomingPreset}
          allowCancel={onboardingCompleted && wizardOpen}
          onComplete={() => {
            setIncomingPreset(null);
            setWizardOpen(false);
          }}
        />
      </Suspense>
    );
  }

  let page: React.ReactNode;
  switch (route) {
    case "academics":
      page = <AcademicsPage />;
      break;
    case "roadmap":
      page = <RoadmapPage />;
      break;
    case "skills":
      page = <SkillsPage />;
      break;
    case "projects":
      page = <ProjectsPage />;
      break;
    case "research":
      page = <ResearchPage />;
      break;
    case "papers":
      page = <PapersPage />;
      break;
    case "discover":
      page = <DiscoverPage />;
      break;
    case "tools":
      page = <BioToolsPage />;
      break;
    case "study-abroad":
      page = <StudyAbroadPage />;
      break;
    case "scholarships":
      page = <ScholarshipsPage />;
      break;
    case "ielts":
      page = <IeltsPage />;
      break;
    case "planner":
      page = <PlannerPage />;
      break;
    case "documents":
      page = <VaultPage />;
      break;
    case "final-year":
      page = <FinalYearPage />;
      break;
    case "settings":
      page = <SettingsPage />;
      break;
    case "dashboard":
    default:
      page = <DashboardPage />;
      break;
  }

  return (
    <AppShell>
      {/* Non-destructive shareable preset banner: NEVER overwrites existing user data automatically */}
      {incomingPreset && (
        <div
          role="region"
          aria-label="Shared preset link detected"
          className="mb-4 flex flex-col gap-3 rounded-xl border border-primary/40 bg-secondary p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-xs">
            <Share2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-foreground">
                Shared preset ready: {incomingPreset.degree || incomingPreset.track} ({incomingPreset.startYear}–{incomingPreset.graduationYear})
              </p>
              <p className="mt-0.5 text-muted-foreground">
                Your existing workspace data is untouched. Preview it in the Setup Wizard or dismiss to keep your current tracker.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" className="btn-primary text-xs min-h-[40px]" onClick={() => setWizardOpen(true)}>
              Preview preset
            </button>
            <button
              type="button"
              className="btn-icon"
              aria-label="Dismiss shared preset"
              onClick={() => {
                clearPresetFromLocation();
                setIncomingPreset(null);
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      <Suspense fallback={<PageLoader />}>{page}</Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BioTrackProvider>
          <CloudSyncBridge />
          <RouterView />
        </BioTrackProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
