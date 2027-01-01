"use client";

import { useCallback, useSyncExternalStore } from "react";
import { openDB, type IDBPDatabase } from "idb";
import { EMPTY_STATE, type AppState } from "./types";

/**
 * On-device storage (PRD section 11). Answers, facts, drafts and the current
 * page live in the founder's browser (IndexedDB). Nothing is sent to a server
 * except the text needed for one model call.
 *
 * Safety rules:
 *  - Nothing is written until the saved state has been read. Changes made
 *    before that are queued and applied on top of the saved state.
 *  - If the saved state cannot be read, the app keeps working in memory but
 *    never writes, so the saved answers cannot be overwritten with empty data.
 *  - Only clearAllState() deletes data, and only when the founder asks.
 */

const DB_NAME = "tef-application-helper";
const STORE = "kv";
const STATE_KEY = "state";

type Listener = () => void;
type Mutator = (s: AppState) => AppState;

let dbPromise: Promise<IDBPDatabase> | null = null;
/** null until the saved state has been read (successfully or not). */
let current: AppState | null = null;
/** True only when the saved state was read, so writes are safe. */
let storageOk = false;
let loadError: string | null = null;
let loading: Promise<void> | null = null;
let writeChain: Promise<void> = Promise.resolve();
let saveError: string | null = null;
/** Changes made before the saved state was read. Applied after loading. */
let queued: Mutator[] = [];
const listeners = new Set<Listener>();

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore(STORE);
      },
    }).catch((err) => {
      // Do not cache a failed open, so a later attempt can succeed.
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

interface View {
  state: AppState | null;
  storageError: string | null;
}

/** A new object on every change, so React sees the update. */
let view: View = { state: null, storageError: null };

function emit() {
  view = { state: current, storageError: saveError ?? loadError };
  listeners.forEach((l) => l());
}

/** Merge stored data with defaults so older saves keep working. */
function normalise(raw: unknown): AppState {
  if (!raw || typeof raw !== "object") return { ...EMPTY_STATE };
  const incoming = raw as Partial<AppState>;
  return {
    ...EMPTY_STATE,
    ...incoming,
    checks: { ...EMPTY_STATE.checks, ...(incoming.checks ?? {}) },
  };
}

async function readSaved(): Promise<AppState> {
  const db = await getDb();
  const raw = await db.get(STORE, STATE_KEY);
  return normalise(raw);
}

async function load(): Promise<void> {
  let base: AppState;
  try {
    base = await readSaved();
    storageOk = true;
    loadError = null;
  } catch {
    // Retry once before giving up. A transient failure should not lose anything.
    try {
      base = await readSaved();
      storageOk = true;
      loadError = null;
    } catch {
      base = { ...EMPTY_STATE };
      storageOk = false;
      loadError =
        "Your browser is blocking on-device storage, so your answers cannot be saved. Do not close this tab. Download a copy before you leave.";
    }
  }

  let next = base;
  for (const m of queued) {
    next = { ...m(next), updatedAt: new Date().toISOString() };
  }
  queued = [];
  current = next;
  if (storageOk) persist(next);
  emit();
}

export function ensureLoaded(): Promise<void> {
  if (current) return Promise.resolve();
  if (!loading) loading = load().finally(() => (loading = null));
  return loading;
}

function persist(snapshot: AppState) {
  if (!storageOk) return;
  writeChain = writeChain
    .then(async () => {
      const db = await getDb();
      await db.put(STORE, snapshot, STATE_KEY);
      saveError = null;
    })
    .catch(() => {
      saveError =
        "We could not save your last change. Keep this tab open, then try again.";
      emit();
    });
}

export function updateState(mutator: Mutator): void {
  if (!current) {
    // Not loaded yet: queue it so nothing is written over the saved state.
    queued.push(mutator);
    void ensureLoaded();
    return;
  }
  const next = { ...mutator(current), updatedAt: new Date().toISOString() };
  current = next;
  persist(next);
  emit();
}

/** Synchronous read for non-React code (drafting runs outside components). */
export function getState(): AppState | null {
  return current;
}

/** Clear My Answers: the only thing that deletes saved data. */
export async function clearAllState(): Promise<void> {
  queued = [];
  current = { ...EMPTY_STATE, updatedAt: new Date().toISOString() };
  try {
    const db = await getDb();
    await db.delete(STORE, STATE_KEY);
    saveError = null;
  } catch {
    saveError = "We could not clear storage. Close other tabs and try again.";
  }
  emit();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  void ensureLoaded();
  return () => {
    listeners.delete(listener);
  };
}

/** Subscribe to any store change (used by hooks that derive their own values). */
export function subscribeStore(listener: Listener): () => void {
  return subscribe(listener);
}

function getSnapshot(): View {
  return view;
}

const SERVER_VIEW: View = { state: null, storageError: null };
function getServerSnapshot(): View {
  return SERVER_VIEW;
}

export interface AppStateHook {
  state: AppState | null;
  ready: boolean;
  /** Set when storage is blocked or a save failed. Show as a warning. */
  storageError: string | null;
  update: (mutator: Mutator) => void;
  clearAll: () => Promise<void>;
}

export function useAppState(): AppStateHook {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const update = useCallback((m: Mutator) => updateState(m), []);
  const clearAll = useCallback(() => clearAllState(), []);
  return {
    state: snap.state,
    ready: snap.state !== null,
    storageError: snap.storageError,
    update,
    clearAll,
  };
}
