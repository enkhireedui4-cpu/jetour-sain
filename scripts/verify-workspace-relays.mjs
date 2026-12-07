import { randomUUID } from "node:crypto";
const pair = [
  ["Chery", "https://chery.mn/api/workspace/leads", process.env.CHERY_WORKSPACE_TOKEN],
  ["Sain", "https://uzffaelpmhwffcuiqgjq.supabase.co/functions/v1/workspace-leads", process.env.SAIN_WORKSPACE_TOKEN],
];
let failed = false;
for (const [label, endpoint, token] of pair) {
  try {
    const url = endpoint + "?ids=" + randomUUID() + "&limit=1";
    const missing = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(12000) });
    const verified = await fetch(url, { redirect: "manual", headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(12000) });
    const data = verified.ok ? await verified.json() : {};
    const safe = missing.status === 401 && verified.status === 200 && data.total === 0 && Array.isArray(data.rows) && data.rows.length === 0;
    console.info("Workspace relay check", label, missing.status, verified.status, safe);
    failed ||= !safe;
  } catch { console.info("Workspace relay check", label, "UNAVAILABLE"); failed = true; }
}
try {
  const checked = await fetch("https://uzffaelpmhwffcuiqgjq.supabase.co/auth/v1/settings", { headers: { apikey: process.env.WORKSPACE_SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(10000) });
  const data = await checked.json();
  console.info("Workspace Auth settings", checked.status, data.mailer_autoconfirm === false);
} catch { console.info("Workspace Auth settings unavailable"); }
if (failed) process.exitCode = 1;
