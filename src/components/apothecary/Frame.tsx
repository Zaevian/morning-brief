"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { rarityClass } from "./format";
import { CornerFiligree } from "./icons";

export function Frame({
  tier,
  tilt = false,
  compact = false,
  className,
  children,
}: {
  tier: string | null;
  tilt?: boolean;
  compact?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function canTilt(event: PointerEvent<HTMLDivElement>): boolean {
    if (!tilt || event.pointerType !== "mouse") return false;
    return window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  }

  function onMove(event: PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || !canTilt(event)) return;
    const box = el.getBoundingClientRect();
    const px = (event.clientX - box.left) / box.width;
    const py = (event.clientY - box.top) / box.height;
    el.style.setProperty("--apo-rx", `${(0.5 - py) * 7}deg`);
    el.style.setProperty("--apo-ry", `${(px - 0.5) * 8}deg`);
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--apo-rx", "0deg");
    el.style.setProperty("--apo-ry", "0deg");
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerCancel={onLeave}
      className={`apo-frame ${rarityClass(tier)} ${tilt ? "apo-tilt" : ""} ${compact ? "apo-frame-compact" : ""} ${className ?? ""}`}
    >
      <div className="apo-frame-sheen" aria-hidden="true" />
      {(["tl", "tr", "bl", "br"] as const).map((corner) => (
        <span key={corner} className={`apo-filigree apo-filigree-${corner}`} aria-hidden="true">
          <CornerFiligree />
        </span>
      ))}
      <div className="apo-parchment">{children}</div>
    </div>
  );
}
