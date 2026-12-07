"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ContentKind } from "@/lib/admin-content-fields";
import type { DraftState } from "@/lib/admin-editor";

export function useSaveDraft(kind: ContentKind, state?: DraftState) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(id: string, payload: object) {
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/content/${kind}/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save", payload, baseUpdatedAt: state?.baseUpdatedAt ?? null, version: state?.version ?? null,
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Ноорог хадгалж чадсангүй.");
      router.push(`/admin/review/${kind}/${encodeURIComponent(id)}`);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Ноорог хадгалж чадсангүй.");
    } finally {
      setSaving(false);
    }
  }

  return { error, setError, saving, save };
}

export function ReviewLink({ kind, id }: { kind: ContentKind; id?: string }) {
  return id ? <Link className="workspace-button" href={`/admin/review/${kind}/${id}`}>Ноорог ба хувилбарууд</Link> : null;
}
