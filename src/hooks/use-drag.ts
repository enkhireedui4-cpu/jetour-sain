"use client";

import { useRef } from "react";

const VELOCITY = 0.35; // px/ms — хурдан шударсныг босгонд хүрээгүй ч тооно

type SwipeOpts = {
  onNext: () => void;
  onPrev: () => void;
  threshold?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onMove?: (dx: number) => void;
};

export function useDragSwipe({
  onNext,
  onPrev,
  threshold = 48,
  onStart,
  onEnd,
  onMove,
}: SwipeOpts) {
  const st = useRef<{
    x: number;
    y: number;
    t: number;
    active: boolean;
    axis: "x" | "y" | null;
  }>({ x: 0, y: 0, t: 0, active: false, axis: null });

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    st.current = {
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      active: true,
      axis: e.pointerType === "mouse" ? "x" : null,
    };
    onStart?.();
  };

  const move = (e: React.PointerEvent) => {
    if (!st.current.active || !onMove) return;
    const dx = e.clientX - st.current.x;
    const dy = e.clientY - st.current.y;
    if (st.current.axis === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      st.current.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (st.current.axis !== "x") return; // босоо — хуудас чөлөөтэй гүйнэ
    onMove(dx);
  };

  const up = (e: React.PointerEvent) => {
    if (!st.current.active) return;
    st.current.active = false;
    onEnd?.();
    onMove?.(0); // байрандаа буцаана — шийдвэрийг доор гаргана
    const dx = e.clientX - st.current.x;
    const dy = e.clientY - st.current.y;
    if (Math.abs(dx) <= Math.abs(dy)) return;
    const v = Math.abs(dx) / Math.max(1, performance.now() - st.current.t);
    if (Math.abs(dx) < threshold && v < VELOCITY) return;
    if (dx < 0) onNext();
    else onPrev();
  };

  const cancel = () => {
    if (!st.current.active) return;
    st.current.active = false;
    onMove?.(0);
    onEnd?.();
  };

  return {
    handlers: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: cancel,
      onDragStart: (e: React.DragEvent) => e.preventDefault(),
    },
    style: { touchAction: "pan-y" as const },
    className: "cursor-grab active:cursor-grabbing select-none",
  };
}

export function useDragScroll<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  opts?: { reduce?: boolean; step?: () => number }
) {
  const drag = useRef({ x: 0, left: 0, active: false });

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    const el = ref.current;
    if (!el) return;
    drag.current = { x: e.clientX, left: el.scrollLeft, active: true };
    el.style.scrollSnapType = "none";
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
  };

  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !drag.current.active) return;
    el.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
  };

  const up = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !drag.current.active) return;
    drag.current.active = false;
    try {
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    } catch {}
    const step = opts?.step?.() ?? 0;
    if (step > 0) {
      el.scrollTo({
        left: Math.round(el.scrollLeft / step) * step,
        behavior: opts?.reduce ? "auto" : "smooth",
      });
    }
    window.setTimeout(
      () => {
        el.style.scrollSnapType = "";
      },
      opts?.reduce ? 0 : 420
    );
  };

  return {
    handlers: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: up,
      onDragStart: (e: React.DragEvent) => e.preventDefault(),
    },
    className: "cursor-grab active:cursor-grabbing select-none",
  };
}
