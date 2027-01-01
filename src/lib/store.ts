"use client";

import { useCallback, useSyncExternalStore } from "react";
import { openDB, type IDBPDatabase } from "idb";
import { EMPTY_STATE, type AppState } from "./types";

/**
 * On-device storage (PRD section 11). Answers, facts, drafts and the current
 * page live in the founder's browser (IndexedDB). Nothing is sent to a server
 * except the text needed for one model call.
 *
 * Every change is saved at once, in order, so a dropped connection or a closed
 * tab loses nothing.
 */

const DB_NAME = "tef-application-helper";
const STORE = "kv";
const STATE_KEY = "state";

type Listener = () => void;

let dbPromise: Promise<IDBPDatabase> | null = null;
let current: AppState | null = null;
let loadError: string | null = null;
let loading: Promise<void> | null = null;
let writeChain: Promise<void> = Promise.resolve();
let saveError: string | null = null;
const listeners = new Set<Listener>();

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore(STORE);
      },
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

async function load(): Promise<void> {
  try {
    const db = await getDb();
    const raw = await db.get(STORE, STATE_KEY);
    current = normalise(raw);
    loadError = null;
  } catch {
    // IndexedDB blocked (private mode, disabled storage). The app still works,
    // but answers last only for this tab. The UI shows a warning.
    current = { ...EMPTY_STATE };
    loadError =
      "Your browser is blocking on-device storage. Your answers will be lost if you close this tab. Download a copy before you leave.";
  }
  emit();
}

export function ensureLoaded(): Promise<void> {
  if (current) return Promise.resolve();
  if (!loading) loading = load();
  return loading;
}

function persist(snapshot: AppState) {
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

export function updateState(mutator: (s: AppState) => AppState): void {
  const base = current ?? { ...EMPTY_STATE };
  const next = { ...mutator(base), updatedAt: new Date().toISOString() };
  current = next;
  persist(next);
  emit();
}

/** Synchronous read for non-React code (drafting runs outside components). */
export function getState(): AppState | null {
  return current;
}

/** Clear My Answers: wipes everything on this device. */
export async function clearAllState(): Promise<void> {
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
  update: (mutator: (s: AppState) => AppState) => void;
  clearAll: () => Promise<void>;
}

export function useAppState(): AppStateHook {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const update = useCallback((m: (s: AppState) => AppState) => updateState(m), []);
  const clearAll = useCallback(() => clearAllState(), []);
  return {
    state: snap.state,
    ready: snap.state !== null,
    storageError: snap.storageError,
    update,
    clearAll,
  };
}
