export async function submitLead(payload: Record<string, unknown>): Promise<{ duplicate: boolean }> {
  const response = await fetch("/api/lead", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {
    throw new Error("Интернэт холболт тасарлаа. Холболтоо шалгаад дахин илгээнэ үү.");
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok || !data.saved) {
    throw new Error(data?.error || "Хүсэлт илгээхэд алдаа гарлаа. Дахин оролдоно уу.");
  }
  return { duplicate: Boolean(data.duplicate) };
}
