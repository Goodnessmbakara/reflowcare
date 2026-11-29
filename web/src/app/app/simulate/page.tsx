import { redirect } from "next/navigation";

export default function SimulateRedirect() {
  redirect("/app/moves");
}
