"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function WorkspaceLoginForm() {
  const router = useRouter();
  const [stage, setStage] = useState<"password" | "start" | "register" | "verify">("password");
  const [enrollment, setEnrollment] = useState<{ qrCode: string; secret: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/workspace/auth", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form), action: stage }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Нэвтрэхэд алдаа гарлаа.");
      if (stage === "start") {
        setEnrollment(result.enrollment ?? null);
        setStage("verify");
      } else if (stage === "register") {
        setNotice("Эрх олгосон хаягт ирсэн баталгаажуулах холбоосыг нээгээд нэвтэрнэ үү.");
        setStage("start");
      } else {
        router.replace("/workspace");
        router.refresh();
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Үйлдэл амжилтгүй боллоо.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="staff-login-card">
    <p className="staff-wordmark">SAIN MOTORS</p>
    <h1>{stage === "verify" ? "Нэвтрэлт баталгаажуулах" : stage === "register" ? "Ажлын бүртгэл үүсгэх" : "Ажлын самбарт нэвтрэх"}</h1>
    <form onSubmit={(event) => void submit(event)} key={stage} className="staff-form">
      {stage === "verify" ? <>
        {enrollment && <div className="staff-enrollment">
          <p>Authenticator апп дээр QR кодыг уншуулах эсвэл түлхүүрийг гараар оруулна уу.</p>
          <img src={enrollment.qrCode} alt="Authenticator тохируулах QR код" width={152} height={152} />
          <code>{enrollment.secret}</code>
        </div>}
        <label>Authenticator код<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required /></label>
      </> : <>
        {stage === "password"
          ? <label>Нэвтрэх нэр<input name="username" type="text" autoComplete="username" maxLength={64} defaultValue="admin" required /></label>
          : <label>Ажлын имэйл<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>}
        <label>Нууц үг<input name="password" type="password" autoComplete={stage === "register" ? "new-password" : "current-password"}
          minLength={stage === "register" ? 12 : 1} maxLength={stage === "password" ? 72 : 128} required /></label>
      </>}
      {notice && <p role="status" className="staff-alert">{notice}</p>}
      {error && <p role="alert" className="staff-alert staff-error">{error}</p>}
      <button type="submit" className="staff-button staff-primary" disabled={busy}>{busy ? "Түр хүлээнэ үү…" : stage === "verify" ? "Баталгаажуулах" : stage === "register" ? "Бүртгүүлэх" : stage === "password" ? "Нэвтрэх" : "Үргэлжлүүлэх"}</button>
    </form>
    <div className="staff-row">
      <button type="button" className="staff-text-button" disabled={busy} onClick={() => {
        setError(""); setNotice(""); setEnrollment(null); setStage(stage === "password" ? "start" : "password");
      }}>{stage === "password" ? "Ажлын имэйлээр нэвтрэх" : "Админ нэрээр нэвтрэх"}</button>
      {stage === "start" && <button type="button" className="staff-text-button" disabled={busy}
        onClick={() => { setError(""); setNotice(""); setStage("register"); }}>Ажлын бүртгэл үүсгэх</button>}
    </div>
  </div>;
}
