import type { ReactNode } from "react";

/** Reusable error, empty and skeleton states (PRD "error states, empty states and skeleton loaders"). */

export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel = "Try again",
  action,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
}) {
  return (
    <div role="alert" className="tef-card flex flex-col gap-3 border-err/25 bg-err-soft p-5">
      <p className="font-extrabold text-err">{title}</p>
      <p className="text-ink-2">{message}</p>
      {(onRetry || action) && (
        <div className="flex flex-wrap gap-3 pt-1">
          {onRetry && (
            <button type="button" onClick={onRetry} className="tef-btn tef-btn-primary min-h-11 px-4">
              {retryLabel}
            </button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}

export function WarningState({ title, message, children }: { title: string; message: string; children?: ReactNode }) {
  return (
    <div role="status" className="tef-card flex flex-col gap-2 border-warn/30 bg-warn-soft p-5">
      <p className="font-extrabold text-warn">{title}</p>
      <p className="text-ink-2">{message}</p>
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
  icon,
}: {
  title: string;
  message: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[1.25rem] border border-dashed border-line px-6 py-10 text-center">
      {icon && <div className="text-tef" aria-hidden>{icon}</div>}
      <p className="text-lg font-extrabold">{title}</p>
      <p className="max-w-sm text-ink-2">{message}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`tef-skeleton ${className}`} aria-hidden />;
}

/** Shown while on-device storage loads. Matches the shape of a question page. */
export function PageSkeleton({ label = "Loading your answers" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="tef-container flex flex-col gap-6 py-10">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-2 w-full rounded-full" />
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-10 w-4/5" />
      <Skeleton className="h-4 w-3/5" />
      <Skeleton className="h-36 w-full rounded-3xl" />
    </div>
  );
}
