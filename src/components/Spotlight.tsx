"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

/**
 * Spotlight card (React Bits pattern in TEF colours). A soft red glow follows
 * the pointer. Disabled on touch and for reduced motion via CSS.
 */
export function Spotlight({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--sx", `${e.clientX - rect.left}px`);
    ref.current.style.setProperty("--sy", `${e.clientY - rect.top}px`);
  }

  return (
    <div ref={ref} onPointerMove={onMove} className={`tef-card tef-spotlight ${className}`}>
      {children}
    </div>
  );
}
