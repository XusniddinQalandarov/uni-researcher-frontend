// app/[locale]/dashboard/inbox/page.tsx
import { redirect } from "next/navigation";

export default function InboxPage() {
  redirect("/dashboard/inbox/conversations");
}
