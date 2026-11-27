import type { Metadata } from "next";
import { OwnerDashboard } from "@/components/owner/owner-dashboard";
import { requireOwnerPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Your private book · Reverie",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OwnerPage() {
  const owner = await requireOwnerPage();
  return <OwnerDashboard email={owner.email} />;
}
