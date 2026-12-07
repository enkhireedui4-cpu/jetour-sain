"use client";

import { useState } from "react";
import { Archive, ArchiveRestore, Phone } from "lucide-react";
import { type WorkspaceSite } from "@/lib/workspace-access";
import { type WorkspaceLead } from "@/lib/workspace-leads";
import { formValues, MutationNotice, useWorkspaceMutation } from "./workspace-actions";

const labels = { new: "Шинэ", contacted: "Холбогдсон", closed: "Хаагдсан" } as const;

export function WorkspaceLeadPanel({ site, lead, date, archived }: {
  site: WorkspaceSite; lead: WorkspaceLead; date: string; archived: boolean;
}) {
  const mutation = useWorkspaceMutation();
  const [saved, setSaved] = useState(lead);
  const url = `/api/workspace/leads/${site}/${encodeURIComponent(lead.id)}`;
  const ArchiveIcon = archived ? ArchiveRestore : Archive;
  async function update(data: object) {
    const result = await mutation.request(url, data, "PATCH");
    if (result?.lead) setSaved(result.lead);
  }
  return <article className="staff-lead">
    <div className="staff-lead-top">
      <div>
        <h2>{lead.name || "Нэргүй хүсэлт"}</h2>
        <p className="staff-muted">{date}</p>
        {lead.phone && <a href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`}><Phone size={14} aria-hidden="true" />{lead.phone}</a>}
      </div>
      <p className="staff-lead-model">{lead.model || "Загвар сонгоогүй"}{lead.branch && <small className="staff-muted">{lead.branch}</small>}</p>
      <div className="staff-row">
        {!archived && <select className="staff-button" aria-label="Хүсэлтийн төлөв" value={saved.status}
          onChange={(event) => void update({ action: "status", status: event.target.value })} disabled={mutation.pending}>
          {Object.entries(labels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          {!(saved.status in labels) && <option value={saved.status}>{saved.status}</option>}
        </select>}
        <button type="button" className="staff-button" disabled={mutation.pending}
          onClick={() => void update({ action: archived ? "restore" : "archive" })}>
          <ArchiveIcon size={16} aria-hidden="true" />{archived ? "Сэргээх" : "Архивлах"}
        </button>
      </div>
    </div>
    <details>
      <summary>Дэлгэрэнгүй</summary>
      <div className="staff-stack">
        {lead.email && <p>{lead.email}</p>}
        {lead.source && <p className="staff-muted">{lead.source}</p>}
        {lead.message && <p className="staff-summary-text">{lead.message}</p>}
        <form className="staff-form" key={saved.revision ?? (saved.note || "")} onSubmit={(event) => {
          const values = formValues(event);
          void update({ action: "details", note: values.note,
            expected: { assignedTo: saved.assignedTo, note: saved.note, revision: saved.revision } });
        }}>
          <label>Дотоод тэмдэглэл<textarea name="note" rows={2} maxLength={2000} defaultValue={saved.note ?? ""} disabled={archived || mutation.pending} /></label>
          {!archived && <button type="submit" className="staff-button justify-self-start" disabled={mutation.pending}>Хадгалах</button>}
        </form>
      </div>
    </details>
    <MutationNotice message={mutation.message} failed={mutation.failed} />
  </article>;
}
