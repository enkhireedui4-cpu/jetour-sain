"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

export function useWorkspaceMutation() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  async function request(url: string, data: object, method = "POST") {
    setPending(true); setFailed(false); setMessage("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Үйлдэл амжилтгүй боллоо.");
      setMessage(result.message || "Хадгаллаа.");
      router.refresh();
      return result;
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "Үйлдэл амжилтгүй боллоо.");
      return null;
    } finally {
      setPending(false);
    }
  }
  return { request, pending, message, failed };
}

export function MutationNotice({ message, failed }: { message: ReactNode; failed: boolean }) {
  return message ? <p className={`staff-alert${failed ? " staff-error" : ""}`} role={failed ? "alert" : "status"}>{message}</p> : null;
}

export function WorkspaceLogout({ className }: { className?: string }) {
  const router = useRouter();
  const change = useWorkspaceMutation();
  return <button className={className ?? "staff-button"} type="button" disabled={change.pending} onClick={async () => {
    if (await change.request("/api/workspace/auth", { action: "logout" })) router.replace("/workspace/login");
  }}>Гарах</button>;
}

export function formValues(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}
