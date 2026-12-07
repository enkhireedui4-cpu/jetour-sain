const url = "https://uzffaelpmhwffcuiqgjq.supabase.co/functions/v1/submit-r8-lead";
const origin = "https://sainmotors.mn";
const preflight = await fetch(url, {
  method: "OPTIONS",
  headers: { origin, "access-control-request-method": "POST", "access-control-request-headers": "content-type" },
  signal: AbortSignal.timeout(10000),
});
const invalid = await fetch(url, {
  method: "POST", headers: { origin, "content-type": "application/json" },
  body: "{}", signal: AbortSignal.timeout(10000),
});
console.info("R8 verification: CORS", preflight.status, "empty payload", invalid.status);
if (preflight.status !== 204 || preflight.headers.get("access-control-allow-origin") !== origin || invalid.status !== 400) process.exit(1);
