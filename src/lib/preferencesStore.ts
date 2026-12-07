import fs from "fs/promises";
import path from "path";
import { sanitizePreferences } from "./catalog";
import type { UserPreferences } from "./types";

const PRIMARY_DIR = path.join(process.cwd(), ".data");
const PRIMARY_FILE = path.join(PRIMARY_DIR, "user-preferences.json");
const FALLBACK_FILE = "/tmp/paddock-and-pitch-user-preferences.json";

type StoreMap = Record<string, UserPreferences>;

// In-memory cache keeps fast reads & survives within a warm server instance
let memoryCache: StoreMap | null = null;

async function readStoreFile(filePath: string): Promise<StoreMap | null> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as StoreMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return null;
  }
}

async function loadStore(): Promise<StoreMap> {
  if (memoryCache) return memoryCache;
  const primary = await readStoreFile(PRIMARY_FILE);
  if (primary) {
    memoryCache = primary;
    return memoryCache;
  }
  const fallback = await readStoreFile(FALLBACK_FILE);
  memoryCache = fallback || {};
  return memoryCache;
}

async function persistStore(store: StoreMap): Promise<void> {
  memoryCache = store;
  const serialized = JSON.stringify(store, null, 2);

  try {
    await fs.mkdir(PRIMARY_DIR, { recursive: true });
    await fs.writeFile(PRIMARY_FILE, serialized, "utf8");
    return;
  } catch {
    // Serverless environments may have read-only project root; fall back to /tmp
  }

  try {
    await fs.writeFile(FALLBACK_FILE, serialized, "utf8");
  } catch {
    // Keep in-memory cache if filesystem is unavailable
  }
}

export async function getUserPreferences(
  userId: string
): Promise<UserPreferences | null> {
  if (!userId) return null;
  const store = await loadStore();
  return store[userId] || null;
}

export async function saveUserPreferences(
  userId: string,
  input: Partial<UserPreferences>
): Promise<UserPreferences> {
  const store = await loadStore();
  const existing = store[userId];
  const merged = sanitizePreferences({
    ...existing,
    ...input,
  });
  store[userId] = merged;
  await persistStore(store);
  return merged;
}
