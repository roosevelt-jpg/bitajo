import { redirect } from "next/navigation";

export default function LegalIndexRedirect() {
  redirect("/legal/terms");
}
