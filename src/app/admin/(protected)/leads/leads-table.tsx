"use client";

import { Archive, Phone, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminLead } from "@/lib/admin-leads";

const dates = new Intl.DateTimeFormat("mn-MN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
const statuses = { new: "Шинэ", contacted: "Холбогдсон", closed: "Хаагдсан" } as const;

function LeadRow({ lead, archived }: { lead: AdminLead; archived: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [assignedTo, setAssignedTo] = useState(lead.assignedTo ?? "");
  const [adminNote, setAdminNote] = useState(lead.adminNote ?? "");
  const [expected, setExpected] = useState({ assignedTo: lead.assignedTo, adminNote: lead.adminNote });

  async function update(body: { action: string } & Record<string, unknown>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Хүсэлтийг шинэчилж чадсангүй.");
      if (body.action === "details") {
        const { assignedTo, adminNote } = data.lead;
        setExpected({ assignedTo, adminNote });
        setAssignedTo(assignedTo ?? "");
        setAdminNote(adminNote ?? "");
      }
      setNotice("Хадгаллаа.");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Хүсэлтийг шинэчилж чадсангүй.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="workspace-lead">
      <div className="workspace-lead-summary">
        <div>
          <h2>{lead.name || "Нэр оруулаагүй"}</h2>
          <p className="workspace-muted">{dates.format(lead.createdAt)}</p>
        </div>
        <div>
          <strong>{lead.modelName || lead.modelId || "Загвар сонгоогүй"}</strong>
          {lead.branch && <p className="workspace-muted">{lead.branch}</p>}
          {lead.assignedTo && <p className="workspace-muted">{lead.assignedTo}</p>}
        </div>
        <div className="workspace-toolbar workspace-lead-actions">
          {archived ? <span className="workspace-count">Архивласан</span> : (
            <select className="input" aria-label={`${lead.name || "Хүсэлт"} төлөв`} value={lead.status} disabled={busy}
              onChange={(event) => void update({ action: "status", status: event.target.value })}>
              {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              {!(lead.status in statuses) && <option value={lead.status}>{lead.status}</option>}
            </select>
          )}
          <button type="button" className="workspace-button" disabled={busy}
            onClick={() => void update({ action: archived ? "restore" : "archive" })}>
            {archived ? <RotateCcw size={16} /> : <Archive size={16} />} {archived ? "Сэргээх" : "Архивлах"}
          </button>
        </div>
      </div>
      {lead.phone && <a className="workspace-phone" href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`}><Phone size={15} /> {lead.phone}</a>}
      <details className="workspace-lead-details">
        <summary>Дэлгэрэнгүй</summary>
        {lead.email && <p>{lead.email}</p>}
        {lead.source && <p className="workspace-muted">Эх үүсвэр · {lead.source}</p>}
        {lead.message && <p className="workspace-preview-text">{lead.message}</p>}
        <form className="workspace-lead-notes" onSubmit={(event) => {
          event.preventDefault();
          void update({ action: "details", assignedTo, adminNote, expected });
        }}>
          <label>Хариуцсан ажилтан<input className="input" value={assignedTo} disabled={busy || archived} maxLength={120}
            onChange={(event) => setAssignedTo(event.target.value)} /></label>
          <label>Дотоод тэмдэглэл<textarea className="input" value={adminNote} disabled={busy || archived}
            rows={2} maxLength={2000} onChange={(event) => setAdminNote(event.target.value)} /></label>
          {!archived && <button type="submit" className="workspace-button justify-self-start" disabled={busy}>Хадгалах</button>}
        </form>
      </details>
      {notice && <p role="status" className="workspace-muted">{notice}</p>}
      {error && <p role="alert" className="workspace-error">{error}</p>}
    </article>
  );
}

export default function LeadsTable({ leads, archived }: { leads: AdminLead[]; archived: boolean }) {
  if (leads.length === 0) return <div className="workspace-panel workspace-muted">Энэ шүүлтэд тохирох хүсэлт алга.</div>;
  return (
    <div className="workspace-lead-list">
      {leads.map((lead) => <LeadRow key={lead.id} lead={lead} archived={archived} />)}
    </div>
  );
}
