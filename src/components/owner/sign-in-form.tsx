"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

export function SignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/owner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error || "Those details could not open this book.");
      window.location.assign("/owner");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in could not be completed.");
      setPending(false);
    }
  }

  return (
    <form className="owner-signin-form" onSubmit={submit}>
      <label className="guest-prompt__label" htmlFor="owner-email">
        Email
      </label>
      <input
        className="guest-field"
        id="owner-email"
        name="email"
        type="email"
        autoComplete="username"
        required
        maxLength={320}
        value={email}
        onChange={(event) => setEmail(event.currentTarget.value)}
      />
      <label className="guest-prompt__label" htmlFor="owner-password">
        Password
      </label>
      <input
        className="guest-field"
        id="owner-password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        maxLength={1024}
        value={password}
        onChange={(event) => setPassword(event.currentTarget.value)}
      />
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
      <Button className="owner-signin-submit" disabled={pending} type="submit">
        {pending ? "Opening…" : "Open my book"}
      </Button>
      <p className="privacy-note">This sign-in is only for the owner. Friends do not need an account.</p>
    </form>
  );
}
