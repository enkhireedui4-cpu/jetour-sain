"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

export function useIsHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}
