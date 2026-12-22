"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";

type Toast = { id: number; title: string; description?: string; variant?: "destructive" };

const VISIBLE_MS = 5000;

let current: Toast | null = null;
let lastId = 0;
const listeners = new Set<() => void>();

function show(next: Toast | null) {
  current = next;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export const currentToast = () => current;
export const dismissToast = () => show(null);
export const toast = (message: Omit<Toast, "id">) => show({ ...message, id: ++lastId });

function ToastCard({ title, description, variant }: Toast) {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) return;
    const timer = setTimeout(dismissToast, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [held]);

  return (
    <div
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      className={`pointer-events-auto relative rounded-md border p-4 pr-10 shadow-lg animate-in slide-in-from-top-full sm:slide-in-from-bottom-full ${
        variant === "destructive"
          ? "border-destructive bg-destructive text-destructive-foreground"
          : "bg-background text-foreground"
      }`}
    >
      <p className="text-sm font-semibold">{title}</p>
      {description && <p className="mt-1 text-xs opacity-90">{description}</p>}
      <button
        type="button"
        aria-label="Хаах"
        onClick={dismissToast}
        className="absolute right-1 top-1 rounded-md p-2 opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

export function Toaster() {
  const message = useSyncExternalStore(subscribe, currentToast, () => null);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed top-0 z-[100] w-full p-4 sm:bottom-0 sm:right-0 sm:top-auto md:max-w-[420px]"
    >
      {message && <ToastCard key={message.id} {...message} />}
    </div>
  );
}
