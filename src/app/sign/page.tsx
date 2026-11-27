import type { Metadata } from "next";
import { GuestEntry } from "@/components/forms/guest-entry";

export const metadata: Metadata = {
  title: "Leave a page · Reverie",
  description: "Add a private page to Reverie’s personal book.",
  robots: { index: false, follow: false },
};

export default function SignPage() {
  return <GuestEntry />;
}
