import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/owner/sign-in-form";
import { getOwner } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Owner sign in · Reverie",
  robots: { index: false, follow: false },
};

export default async function OwnerSignInPage() {
  if (await getOwner()) redirect("/owner");

  return (
    <main className="site-shell owner-shell owner-signin-shell">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Reverie home"><span className="wordmark__spark" aria-hidden="true">✳</span><span>Reverie</span></Link>
        <p className="header-note">Kept just for you</p>
      </header>
      <section className="owner-signin-content" aria-labelledby="owner-signin-title">
        <div className="owner-signin-card">
          <p className="eyebrow">A little key for the keeper</p>
          <h1 id="owner-signin-title">Come back to your book.</h1>
          <p className="owner-signin-copy">Sign in to read the pages your friends have left.</p>
          <SignInForm />
        </div>
      </section>
      <footer className="site-footer"><Link href="/" className="site-footer__home">Back to Reverie</Link><span>Only the owner can read entries.</span><span className="site-footer__doodle" aria-hidden="true">♡</span></footer>
    </main>
  );
}
