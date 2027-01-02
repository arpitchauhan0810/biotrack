import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { BioTrackData, EntityName } from "@/types/biotrack";
import { ENTITY_NAMES } from "@/lib/db";

// Optional Supabase adapter.
// Security note: Never stores Supabase keys or secrets in localStorage.
// Provide VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to enable cloud sync.

let client: SupabaseClient | null = null;

export function getEnvSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getEnvSupabaseConfig() !== null;
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getEnvSupabaseConfig();
  if (!cfg) return null;
  if (!client) {
    client = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

const TABLE_MAP: Record<EntityName, string> = {
  AppSetting: "app_settings",
  Subject: "subjects",
  Deadline: "deadlines",
  RoadmapTask: "roadmap_tasks",
  Skill: "skills",
  Course: "courses",
  Project: "projects",
  ProjectTask: "project_tasks",
  Internship: "internships",
  ResearchContact: "research_contacts",
  ResearchLog: "research_logs",
  Paper: "papers",
  University: "universities",
  Scholarship: "scholarships",
  IeltsRecord: "ielts_records",
  StudySession: "study_sessions",
  Habit: "habits",
  Document: "documents",
};

export async function pushAllToSupabase(data: BioTrackData): Promise<{ syncedTables: number; rows: number }> {
  const sb = getSupabaseClient();
  if (!sb) throw new Error("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.");
  const { data: userData, error: userError } = await sb.auth.getUser();
  if (userError || !userData.user) throw new Error("Sign in to Supabase first before syncing.");

  const userId = userData.user.id;
  let rows = 0;
  let syncedTables = 0;

  for (const entity of ENTITY_NAMES) {
    const records = data[entity];
    if (!records.length) continue;
    // Namespace the Postgres primary key with userId so deterministic preset IDs
    // (e.g. set_degree, rm_1, prj_1) never collide across different users.
    const payload = records.map((rec) => ({
      id: `${userId}::${rec.id}`,
      user_id: userId,
      data: rec,
      updated_at: rec.updated_at,
    }));
    const { error } = await sb.from(TABLE_MAP[entity]).upsert(payload, { onConflict: "id" });
    if (error) {
      throw new Error(`Sync failed on ${TABLE_MAP[entity]}: ${error.message}`);
    }
    rows += payload.length;
    syncedTables += 1;
  }

  return { syncedTables, rows };
}

export async function pullAllFromSupabase(): Promise<Partial<BioTrackData>> {
  const sb = getSupabaseClient();
  if (!sb) throw new Error("Supabase is not configured.");
  const { data: userData, error: userError } = await sb.auth.getUser();
  if (userError || !userData.user) throw new Error("Sign in to Supabase first before pulling.");

  const result: Partial<BioTrackData> = {};
  for (const entity of ENTITY_NAMES) {
    const { data, error } = await sb.from(TABLE_MAP[entity]).select("data").eq("user_id", userData.user.id);
    if (error) {
      throw new Error(`Pull failed on ${TABLE_MAP[entity]}: ${error.message}`);
    }
    if (data) {
      (result[entity] as unknown[]) = data.map((row) => row.data);
    }
  }
  return result;
}

export async function hasRemoteBioTrackData(): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const { data: userData, error: userError } = await sb.auth.getUser();
  if (userError || !userData.user) return false;
  const { count, error } = await sb
    .from("app_settings")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userData.user.id);
  if (error) return false;
  return (count ?? 0) > 0;
}
