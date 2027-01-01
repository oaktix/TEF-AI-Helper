"use client";

import { useSyncExternalStore } from "react";
import { isDraftingRunning } from "./run-drafts";
import { subscribeStore } from "./store";

/** True while a drafting run is in progress. Re-renders when the run starts or ends. */
export function useDraftingRunning(): boolean {
  return useSyncExternalStore(subscribeStore, isDraftingRunning, () => false);
}
