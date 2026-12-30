import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { BaseRecord, BioTrackData, EntityName } from "@/types/biotrack";
import { buildSeedData, createEmptyData } from "@/lib/seed";

export const DB_NAME = "biotrack-2026-2029";
export const DB_VERSION = 2;

export const ENTITY_NAMES: EntityName[] = [
  "AppSetting",
  "Subject",
  "Deadline",
  "RoadmapTask",
  "Skill",
  "Course",
  "Project",
  "ProjectTask",
  "Internship",
  "ResearchContact",
  "ResearchLog",
  "Paper",
  "University",
  "Scholarship",
  "IeltsRecord",
  "StudySession",
  "Habit",
  "Document",
];

interface MetaEntry {
  key: string;
  value: string;
}

interface BlobEntry {
  docId: string;
  blob: Blob;
  fileName: string;
  mimeType: string;
  storedAt: string;
}

interface BioTrackSchema extends DBSchema {
  meta: {
    key: string;
    value: MetaEntry;
  };
  documentBlobs: {
    key: string;
    value: BlobEntry;
  };
  AppSetting: { key: string; value: BioTrackData["AppSetting"][number] };
  Subject: { key: string; value: BioTrackData["Subject"][number] };
  Deadline: { key: string; value: BioTrackData["Deadline"][number] };
  RoadmapTask: { key: string; value: BioTrackData["RoadmapTask"][number] };
  Skill: { key: string; value: BioTrackData["Skill"][number] };
  Course: { key: string; value: BioTrackData["Course"][number] };
  Project: { key: string; value: BioTrackData["Project"][number] };
  ProjectTask: { key: string; value: BioTrackData["ProjectTask"][number] };
  Internship: { key: string; value: BioTrackData["Internship"][number] };
  ResearchContact: { key: string; value: BioTrackData["ResearchContact"][number] };
  ResearchLog: { key: string; value: BioTrackData["ResearchLog"][number] };
  Paper: { key: string; value: BioTrackData["Paper"][number] };
  University: { key: string; value: BioTrackData["University"][number] };
  Scholarship: { key: string; value: BioTrackData["Scholarship"][number] };
  IeltsRecord: { key: string; value: BioTrackData["IeltsRecord"][number] };
  StudySession: { key: string; value: BioTrackData["StudySession"][number] };
  Habit: { key: string; value: BioTrackData["Habit"][number] };
  Document: { key: string; value: BioTrackData["Document"][number] };
}

let dbPromise: Promise<IDBPDatabase<BioTrackSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<BioTrackSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<BioTrackSchema>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains("documentBlobs")) {
          db.createObjectStore("documentBlobs", { keyPath: "docId" });
        }
        for (const name of ENTITY_NAMES) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: "id" });
          }
        }
        // Record migration history safely without deleting existing stores
        if (oldVersion < 2 && db.objectStoreNames.contains("meta")) {
          // Schema v2 adds full private document blob storage & version tracking
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAllData(): Promise<BioTrackData> {
  const db = await getDb();
  const initialized = await db.get("meta", "initialized");

  if (!initialized) {
    const seeded = buildSeedData();
    const tx = db.transaction([...ENTITY_NAMES, "meta"], "readwrite");
    for (const name of ENTITY_NAMES) {
      const store = tx.objectStore(name);
      for (const rec of seeded[name]) {
        await store.put(rec as never);
      }
    }
    await tx.objectStore("meta").put({ key: "initialized", value: "true" });
    await tx.objectStore("meta").put({ key: "schema_version", value: String(DB_VERSION) });
    await tx.done;
    return seeded;
  }

  const data = createEmptyData();
  const tx = db.transaction(ENTITY_NAMES, "readonly");
  await Promise.all(
    ENTITY_NAMES.map(async (name) => {
      const records = await tx.objectStore(name).getAll();
      (data[name] as unknown[]) = records;
    }),
  );
  await tx.done;
  return data;
}

export async function putRecord<K extends EntityName>(
  entity: K,
  record: BioTrackData[K][number],
): Promise<void> {
  const db = await getDb();
  await db.put(entity, record as never);
}

export async function deleteRecordFromDb(entity: EntityName, id: string): Promise<void> {
  const db = await getDb();
  await db.delete(entity, id);
  if (entity === "Document") {
    await db.delete("documentBlobs", id);
  }
}

export async function replaceAllData(data: BioTrackData, clearBlobs = false): Promise<void> {
  const db = await getDb();
  const stores: Array<EntityName | "documentBlobs" | "meta"> = clearBlobs
    ? [...ENTITY_NAMES, "documentBlobs", "meta"]
    : [...ENTITY_NAMES, "meta"];
  const tx = db.transaction(stores, "readwrite");
  for (const name of ENTITY_NAMES) {
    const store = tx.objectStore(name);
    await store.clear();
    const records = Array.isArray(data[name]) ? data[name] : [];
    for (const rec of records) {
      await store.put(rec as never);
    }
  }
  if (clearBlobs) {
    await tx.objectStore("documentBlobs").clear();
  }
  await tx.objectStore("meta").put({ key: "initialized", value: "true" });
  await tx.objectStore("meta").put({ key: "schema_version", value: String(DB_VERSION) });
  await tx.done;
}

export async function mergeData(incoming: Partial<BioTrackData>): Promise<{ added: number; updated: number; skipped: number }> {
  const db = await getDb();
  let added = 0;
  let updated = 0;
  let skipped = 0;

  const tx = db.transaction(ENTITY_NAMES, "readwrite");
  for (const name of ENTITY_NAMES) {
    const records = incoming[name];
    if (!Array.isArray(records)) continue;
    const store = tx.objectStore(name);
    for (const rec of records as BaseRecord[]) {
      if (!rec || !rec.id) continue;
      const existing = (await store.get(rec.id)) as BaseRecord | undefined;
      if (!existing) {
        await store.put(rec as never);
        added += 1;
      } else {
        const incomingTime = new Date(rec.updated_at || 0).getTime();
        const existingTime = new Date(existing.updated_at || 0).getTime();
        if (incomingTime > existingTime) {
          await store.put(rec as never);
          updated += 1;
        } else {
          skipped += 1;
        }
      }
    }
  }
  await tx.done;
  return { added, updated, skipped };
}

export async function saveDocumentBlob(docId: string, file: File): Promise<void> {
  const db = await getDb();
  await db.put("documentBlobs", {
    docId,
    blob: file,
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
    storedAt: new Date().toISOString(),
  });
}

export async function getDocumentBlob(docId: string): Promise<BlobEntry | undefined> {
  const db = await getDb();
  return db.get("documentBlobs", docId);
}

export async function deleteDocumentBlob(docId: string): Promise<void> {
  const db = await getDb();
  await db.delete("documentBlobs", docId);
}

export async function resetToFreshSeed(): Promise<BioTrackData> {
  const db = await getDb();
  const seeded = buildSeedData();
  const tx = db.transaction([...ENTITY_NAMES, "documentBlobs", "meta"], "readwrite");
  for (const name of ENTITY_NAMES) {
    const store = tx.objectStore(name);
    await store.clear();
    for (const rec of seeded[name]) {
      await store.put(rec as never);
    }
  }
  await tx.objectStore("documentBlobs").clear();
  await tx.objectStore("meta").put({ key: "initialized", value: "true" });
  await tx.objectStore("meta").put({ key: "schema_version", value: String(DB_VERSION) });
  await tx.done;
  return seeded;
}
