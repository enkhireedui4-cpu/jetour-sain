"use client";

import { useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

export function useReducedMotion(): boolean {
  const [reduced] = useState(() => typeof window !== "undefined" && window.matchMedia(QUERY).matches);
  return reduced;
}
