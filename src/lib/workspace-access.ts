import { z } from "zod";

export const workspaceSite = z.enum(["jetour", "chery", "sain"]);
export type WorkspaceSite = z.infer<typeof workspaceSite>;

export const siteLabels: Record<WorkspaceSite, string> = { jetour: "Jetour", chery: "Chery", sain: "Sain Motors" };
