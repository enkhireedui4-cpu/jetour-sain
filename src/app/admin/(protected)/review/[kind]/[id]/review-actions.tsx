"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ContentKind } from "@/lib/admin-content-fields";

type Revision = { id: string; date: string; actor: string; title: string; action: string };

export default function ReviewActions({ kind, id, version, stale, revisions, publishVisible, canPublish }: {
  kind: ContentKind; id: string; version?: string; stale: boolean; revisions: Revision[]; publishVisible: boolean; canPublish: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function act(action: "publish" | "discard" | "restore", revisionId?: string) {
    if (action === "discard" && !window.confirm("Энэ нооргийг цуцлах уу?")) return;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/content/${kind}/${id}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, version, revisionId }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Үйлдэл амжилтгүй боллоо.");
      if (action === "discard" && !revisions.length) router.push(`/admin/${kind}`);
      setNotice({
        publish: publishVisible ? "Сайтад нийтэллээ." : "Сайтаас нуух өөрчлөлтийг хэрэгжүүллээ.",
        discard: "Нооргийг цуцаллаа.",
        restore: "Өмнөх хувилбарыг ноорогт сэргээв.",
      }[action]);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Үйлдэл амжилтгүй боллоо.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {notice && <p role="status" className="workspace-notice">{notice}</p>}
      {error && <p role="alert" className="workspace-error">{error}</p>}
      {version && (
        <div className="workspace-toolbar">
          {canPublish && <button type="button" className="workspace-button workspace-primary" disabled={pending || stale}
            onClick={() => void act("publish")}>{publishVisible ? "Сайтад нийтлэх" : "Сайтаас нуух"}</button>}
          <button type="button" className="workspace-button" disabled={pending} onClick={() => void act("discard")}>Ноорог цуцлах</button>
        </div>
      )}
      <section className="workspace-panel">
        <h2>Өмнөх хувилбарууд</h2>
        {revisions.length === 0 ? <p className="workspace-muted">Хадгалсан хувилбар хараахан байхгүй.</p> :
          <ul className="workspace-history">
            {revisions.map((revision) => (
              <li key={revision.id}>
                <div>
                  <strong>{revision.title}</strong>
                  <p className="workspace-muted">{revision.date} · {revision.actor} · {revision.action === "before" ? "Өмнөх төлөв" : "Хэрэгжүүлсэн"}</p>
                </div>
                <button type="button" className="workspace-button" disabled={pending || Boolean(version)}
                  onClick={() => void act("restore", revision.id)}>Ноорогт сэргээх</button>
              </li>
            ))}
          </ul>}
      </section>
    </>
  );
}
