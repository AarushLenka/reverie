import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/owner/sign-in-form";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { getOwner } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Owner sign in · Reverie",
  robots: { index: false, follow: false },
};

export default async function OwnerSignInPage() {
  if (await getOwner()) redirect("/owner");

  return (
    <div className="rev-page owner-shell owner-signin-shell">
      <div className="rev-float-tools">
        <Link className="dcf-btn is-outline rev-float-btn" href="/">
          ← Back
        </Link>
        <ThemeToggle />
      </div>

      <main className="owner-signin-content" aria-labelledby="owner-signin-title">
        <div className="owner-signin-card">
          <span className="rev-kicker">A key for Aarush</span>
          <h1 id="owner-signin-title">Come back to your book.</h1>
          <p className="owner-signin-copy">Sign in to read, search, export, or manage the pages left in Reverie.</p>
          <SignInForm />
        </div>
      </main>
    </div>
  );
}
