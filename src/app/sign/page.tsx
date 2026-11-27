import type { Metadata } from "next";
import { GuestEntry } from "@/components/forms/guest-entry";

export const metadata: Metadata = {
  title: "Sign the slam book · Reverie",
  description: "Open Reverie and leave a private page for the owner.",
  robots: { index: false, follow: false },
};

export default function SignPage() {
  return <GuestEntry />;
}
