"use client";

import { useAppState } from "@/lib/store";
import { WarningState } from "@/components/ui/states";

/** Shows storage problems (blocked storage, failed saves) above any page. */
export function StorageBanner() {
  const { storageError } = useAppState();
  if (!storageError) return null;
  return (
    <div className="tef-container pt-4">
      <WarningState title="Your answers may not be saved" message={storageError} />
    </div>
  );
}
