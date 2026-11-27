import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/owner/sign-in-form";
import { MascotMedallion } from "@/components/doodle/doodle-marks";
import { getOwner } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Owner sign in · Reverie",
  robots: { index: false, follow: false },
};

export default async function OwnerSignInPage() {
  if (await getOwner()) redirect("/owner");

  return (
    <div className="rev-page owner-shell owner-signin-shell">
      <header className="rev-nav">
        <div className="rev-nav__inner">
          <Link className="rev-brand" href="/" aria-label="Reverie home">
            <span className="rev-brand__medallion">
              <MascotMedallion size={28} />
            </span>
            <span className="rev-brand__name">Reverie</span>
          </Link>
          <Link className="dcf-btn is-outline rev-nav__back" href="/">
            ← Back to home
          </Link>
        </div>
      </header>

      <main className="owner-signin-content" aria-labelledby="owner-signin-title">
        <div className="owner-signin-card">
          <span className="rev-kicker">A key for the keeper</span>
          <h1 id="owner-signin-title">Come back to your book.</h1>
          <p className="owner-signin-copy">Sign in to read, search, export, or manage the pages your friends have left.</p>
          <SignInForm />
        </div>
      </main>

      <footer className="rev-footer">
        <div className="rev-footer__inner">
          <Link href="/" className="dcf-link">
            <span>Back to Reverie</span>
          </Link>
          <span className="owner-footer-note">Only the owner can read entries.</span>
        </div>
      </footer>
    </div>
  );
}
