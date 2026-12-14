import { permanentRedirect } from "next/navigation";

export default function WarrantyRedirect() {
  permanentRedirect("/owners");
}
