import Image from "next/image";
import { redirect } from "next/navigation";
import { getWorkspaceSession } from "@/lib/workspace-session";
import WorkspaceLoginForm from "./workspace-login";

export default async function WorkspaceLogin() {
  if (await getWorkspaceSession()) redirect("/workspace");
  return (
    <main id="main-content" className="staff-login">
      <figure className="staff-login-photo">
        <Image src="/showroom/showroom-1.webp" alt="Sain Motors-ийн Jetour шоурумын дотор тал"
          fill sizes="(max-width: 720px) 100vw, 58vw" priority />
        <figcaption>Jetour шоурум, Улаанбаатар</figcaption>
      </figure>
      <div className="staff-login-pane">
        <div className="staff-login-card">
          <Image className="staff-brand" src="/logos/sain-motors-black.png" alt="Sain Motors" width={760} height={199} />
          <div className="staff-login-heading">
            <h1>Админ нэвтрэх</h1>
            <p>Jetour, Chery, Sain Motors-ийн нэгдсэн самбар</p>
          </div>
          <WorkspaceLoginForm />
        </div>
      </div>
    </main>
  );
}