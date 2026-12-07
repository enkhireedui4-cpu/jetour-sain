"use client";

import { siteLabels, workspaceSite, type Grants } from "@/lib/workspace-access";
import { formValues, MutationNotice, useWorkspaceMutation } from "./workspace-actions";

export default function StaffForm({ record }: { record?: { email: string; enabled: boolean; grants: Grants } }) {
  const mutation = useWorkspaceMutation();
  return <form className="staff-form staff-panel" onSubmit={(event) => {
    const values = formValues(event);
    void mutation.request("/api/workspace/staff", {
      email: values.email, enabled: values.enabled === "true",
      grants: Object.fromEntries(workspaceSite.options.map((site) => [site, values[site]])),
    });
  }}>
    <h2>{record ? record.email : "Ажилтанд эрх олгох"}</h2>
    <div className="staff-grid">
      <label>Ажлын имэйл<input name="email" type="email" defaultValue={record?.email} readOnly={Boolean(record)} required /></label>
      {workspaceSite.options.map((site) => <label key={site}>{siteLabels[site]}
        <select name={site} defaultValue={record?.grants[site] ?? ""}>
          <option value="">Эрхгүй</option><option value="sales">Борлуулалт</option>
          <option value="editor">Редактор</option><option value="admin">Сайтын админ</option>
        </select>
      </label>)}
      <label>Төлөв<select name="enabled" defaultValue={String(record?.enabled ?? true)}>
        <option value="true">Идэвхтэй</option><option value="false">Хаасан</option>
      </select></label>
    </div>
    <MutationNotice message={mutation.message} failed={mutation.failed} />
    <button className="staff-button staff-primary justify-self-start" disabled={mutation.pending}>Эрх хадгалах</button>
  </form>;
}
