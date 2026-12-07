"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";

export default function WorkspaceLoginForm() {
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/workspace/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "password", username: form.get("username"), password: form.get("password") }),
      });

      if (response.ok) {
        window.location.replace("/workspace");
        return;
      }
      const result = await response.json().catch(() => null);
      setError(result?.error || "Нэвтэрч чадсангүй. Дахин оролдоно уу.");
    } catch {
      setError("Холболт тасарлаа. Дахин оролдоно уу.");
    }
    setPending(false);
  }

  const ToggleIcon = visible ? EyeOff : Eye;

  return (
    <form method="post" action="/api/workspace/auth" onSubmit={submit} className="staff-form staff-login-form" aria-busy={pending}>
      <label htmlFor="workspace-username">Нэвтрэх нэр</label>
      <input id="workspace-username" name="username" autoComplete="username" maxLength={64}
        defaultValue="admin" spellCheck={false} autoCapitalize="none" required />
      <label htmlFor="workspace-password">Нууц үг</label>
      <div className="staff-password-field">
        <input id="workspace-password" name="password" type={visible ? "text" : "password"}
          autoComplete="current-password" maxLength={72} aria-describedby={error ? "workspace-login-error" : undefined}
          aria-invalid={error ? true : undefined} required />
        <button className="staff-password-toggle" type="button" onClick={() => setVisible(!visible)}
          aria-controls="workspace-password" aria-label={visible ? "Нууц үг нуух" : "Нууц үг харах"}>
          <ToggleIcon size={19} aria-hidden="true" />
        </button>
      </div>
      {error && <p className="staff-alert staff-error" role="alert" id="workspace-login-error">{error}</p>}
      <button className="staff-button staff-primary" type="submit" disabled={pending}>
        {pending ? "Нэвтэрч байна…" : "Нэвтрэх"}
      </button>
    </form>
  );
}
