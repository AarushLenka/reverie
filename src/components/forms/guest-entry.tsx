"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { BookShell } from "@/components/book/book-shell";
import { Button } from "@/components/ui/button";
import {
  emptyGuestEntry,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  questions,
  type AnswerKey,
  type GuestEntry,
  type Question,
} from "@/lib/questions";

const MAX_SOURCE_IMAGE_BYTES = 15 * 1024 * 1024;

type PublicSettings = {
  available: boolean;
  submissions_open: boolean;
  welcome_text: string;
};

type PageProps = {
  question: Question;
  value: string;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

type SubmissionAttempt = {
  requestId: string;
  attemptToken: string;
  photoId?: string;
};

function TextPrompt({ question, value, error, disabled, onChange }: PageProps) {
  const id = `answer-${question.key}`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy = error ? `${descriptionId} ${errorId}` : descriptionId;

  return (
    <div className="guest-prompt">
      <p className="guest-prompt__eyebrow">{question.required ? "A little answer, please" : "Only if you feel like it"}</p>
      <h2 className="guest-prompt__heading">{question.label}</h2>
      <p id={descriptionId} className="guest-prompt__description">{question.description}</p>
      <label className="guest-prompt__label" htmlFor={id}>
        {question.key === "name" ? "Your name" : "Your answer"}
        {question.required && <span>Required</span>}
      </label>
      {question.kind === "short" ? (
        <input
          id={id}
          name={question.key}
          className="guest-field"
          type="text"
          autoComplete="name"
          maxLength={100}
          required={question.required}
          disabled={disabled}
          value={value}
          placeholder={question.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      ) : (
        <textarea
          id={id}
          name={question.key}
          className="guest-field guest-field--story"
          rows={5}
          maxLength={2000}
          required={question.required}
          disabled={disabled}
          value={value}
          placeholder={question.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )}
      {error ? <p id={errorId} className="field-error" role="alert">{error}</p> : null}
      <p className="character-count">{value.length} / {question.kind === "short" ? 100 : 2000}</p>
    </div>
  );
}

function PageIntro({ kicker, title, copy }: { kicker: string; title: string; copy: string }) {
  return (
    <div className="guest-page-intro">
      <p className="book-right-leaf__eyebrow">{kicker}</p>
      <h2 className="book-right-leaf__heading">{title}</h2>
      <p className="book-right-leaf__copy">{copy}</p>
    </div>
  );
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function compressPhoto(file: File): Promise<File> {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error("Choose an image smaller than 15 MB.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image could not be opened. Try a JPEG, PNG, or WebP photo.");
  }

  try {
    const largestSide = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(1, 2000 / largestSide);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Photo editing is not available in this browser.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.84, 0.76, 0.68]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
      if (!blob) continue;
      if (blob.size <= MAX_IMAGE_BYTES && (IMAGE_TYPES as readonly string[]).includes(blob.type)) {
        return new File([blob], "reverie-photo.webp", { type: blob.type, lastModified: Date.now() });
      }
    }
    throw new Error("This photo is still over 2 MB after resizing. Try a smaller image.");
  } finally {
    bitmap.close();
  }
}

function errorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string") {
    return payload.error;
  }
  return fallback;
}

export function GuestEntry() {
  const [entry, setEntry] = useState<GuestEntry>(emptyGuestEntry);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const attemptRef = useRef<SubmissionAttempt | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (active && response.ok) setSettings(payload as PublicSettings);
        else if (active) setSettings({ available: false, submissions_open: false, welcome_text: "" });
      })
      .catch(() => {
        if (active) setSettings({ available: false, submissions_open: false, welcome_text: "" });
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function updateEntry(field: "name" | AnswerKey, value: string) {
    attemptRef.current = null;
    setStatus("idle");
    setStatusMessage("");
    if (field === "name") setEntry((current) => ({ ...current, name: value }));
    else setEntry((current) => ({ ...current, answers: { ...current.answers, [field]: value } }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function validatePage(page: number) {
    const field = page === 0 ? "name" : page === 1 ? "how_we_met" : page === 2 ? "favourite_memory" : null;
    if (!field) return true;
    const raw = field === "name" ? entry.name : entry.answers[field];
    const max = field === "name" ? 100 : 2000;
    const message = !raw.trim()
      ? field === "name" ? "Tell me your name." : "A little answer here, please."
      : raw.length > max ? `Use ${max.toLocaleString()} characters or fewer.` : "";
    if (!message) {
      setErrors((current) => {
        const next = { ...current };
        delete next[field];
        return next;
      });
      return true;
    }
    setErrors((current) => ({ ...current, [field]: message }));
    window.requestAnimationFrame(() => document.getElementById(`answer-${field}`)?.focus());
    return false;
  }

  async function onPhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    setPhotoError("");
    if (!file) return;
    try {
      const resized = await compressPhoto(file);
      setPhoto(resized);
      attemptRef.current = null;
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Choose another image.");
    }
  }

  function clearPhoto() {
    setPhoto(null);
    setPhotoError("");
    attemptRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function startFresh() {
    if (!window.confirm("Clear this draft and start a new page?")) return;
    setEntry(emptyGuestEntry);
    setPhoto(null);
    setErrors({});
    setPhotoError("");
    setStatus("idle");
    setStatusMessage("");
    attemptRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function submitEntry() {
    if (status === "submitting" || status === "success") return;
    const nextErrors: Record<string, string> = {};
    if (!entry.name.trim()) nextErrors.name = "Tell me your name.";
    if (!entry.answers.how_we_met.trim()) nextErrors.how_we_met = "A little answer here, please.";
    if (!entry.answers.favourite_memory.trim()) nextErrors.favourite_memory = "A little answer here, please.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setStatus("error");
      setStatusMessage("Use Back to complete the required answers before sending.");
      window.requestAnimationFrame(() => document.getElementById("review-validation")?.focus());
      return;
    }
    if (!settings?.available || !settings.submissions_open) {
      setStatus("error");
      setStatusMessage(settings?.available ? "The book is taking a little pause from new pages." : "Reverie is not connected to its private book yet. Your page is still in this tab.");
      return;
    }

    setStatus("submitting");
    setStatusMessage("");
    try {
      if (!attemptRef.current) {
        const secret = new Uint8Array(32);
        crypto.getRandomValues(secret);
        attemptRef.current = {
          requestId: crypto.randomUUID(),
          attemptToken: bytesToHex(secret),
          ...(photo && { photoId: crypto.randomUUID() }),
        };
      }

      const attempt = attemptRef.current;
      if (photo && attempt.photoId) {
        const prepare = await fetch("/api/uploads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            requestId: attempt.requestId,
            attemptToken: attempt.attemptToken,
            photo: { id: attempt.photoId, size: photo.size, mime: photo.type },
          }),
        });
        const uploadState = await prepare.json().catch(() => null);
        if (!prepare.ok) throw new Error(errorMessage(uploadState, "The photo could not be prepared. Try again."));
        if (!uploadState?.uploaded) {
          const upload = await fetch(`/api/uploads/${attempt.photoId}?requestId=${encodeURIComponent(attempt.requestId)}`, {
            method: "PUT",
            headers: { "Content-Type": photo.type, "X-Submission-Token": attempt.attemptToken },
            cache: "no-store",
            body: photo,
          });
          const uploadResult = await upload.json().catch(() => null);
          if (!upload.ok) throw new Error(errorMessage(uploadResult, "The photo could not be uploaded. Try again."));
        }
      }

      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          requestId: attempt.requestId,
          attemptToken: attempt.attemptToken,
          entry,
          photoId: photo ? attempt.photoId : null,
        }),
      });
      const receipt = await response.json().catch(() => null);
      if (!response.ok || receipt?.submitted !== true) {
        throw new Error(errorMessage(receipt, "Your page could not be saved. Your answers are still here."));
      }

      setStatus("success");
      setStatusMessage("Your page has been saved privately for the owner.");
      attemptRef.current = null;
      setPhoto(null);
    } catch (error) {
      setStatus("error");
      setStatusMessage(error instanceof Error ? error.message : "Your page could not be saved. Your answers are still here.");
    }
  }

  const canSubmit = status !== "submitting" && status !== "success" && Boolean(settings?.available && settings.submissions_open);
  const selectedCount = Object.values(entry.answers).filter((answer) => answer.trim()).length + (entry.name.trim() ? 1 : 0);

  return (
    <main className="site-shell guest-shell">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Reverie home">
          <span className="wordmark__spark" aria-hidden="true">✳</span>
          <span>Reverie</span>
        </Link>
        <p className="header-note">A page from a friend</p>
      </header>

      <section className="guest-content" aria-labelledby="guest-title">
        <div className="guest-intro">
          <p className="eyebrow">For the pages we keep</p>
          <h1 id="guest-title">Leave a little story.</h1>
          <p>{settings?.welcome_text || "A few questions, one photo if you like, and a page for the book."}</p>
        </div>

        <div className="guest-status" aria-live="polite">
          {!settings?.available ? <p className="notice notice--quiet">Reverie is not connected to its private book yet. You can keep writing while this page stays open.</p> : null}
          {settings?.available && !settings.submissions_open ? <p className="notice notice--quiet">The book is taking a little pause from new pages.</p> : null}
          {statusMessage ? <p className={`notice${status === "error" ? " notice--error" : " notice--success"}`} role={status === "error" ? "alert" : "status"}>{statusMessage}</p> : null}
        </div>

        {selectedCount > 0 && status !== "success" ? (
        <button className="draft-reset" type="button" onClick={startFresh} disabled={status === "submitting"}>Start a fresh page</button>
        ) : null}

        <BookShell
          coverArt={<span className="cover-mark" aria-hidden="true">♡</span>}
          label="Reverie guest entry book"
          onContinue={validatePage}
          onFinalAction={submitEntry}
          finalActionLabel={status === "success" ? "Saved" : "Send my page"}
          finalActionDisabled={!canSubmit}
          finalActionPendingLabel="Saving…"
          isFinalActionPending={status === "submitting"}
          navigationDisabled={status === "submitting"}
        >
          <div className="guest-page">
            <TextPrompt question={questions[0]} value={entry.name} error={errors.name} disabled={status === "submitting"} onChange={(value) => updateEntry("name", value)} />
          </div>
          <div className="guest-page">
            <TextPrompt question={questions[1]} value={entry.answers.how_we_met} error={errors.how_we_met} disabled={status === "submitting"} onChange={(value) => updateEntry("how_we_met", value)} />
          </div>
          <div className="guest-page">
            <TextPrompt question={questions[2]} value={entry.answers.favourite_memory} error={errors.favourite_memory} disabled={status === "submitting"} onChange={(value) => updateEntry("favourite_memory", value)} />
          </div>
          <div className="guest-page">
            <TextPrompt question={questions[3]} value={entry.answers.unsaid_note} error={errors.unsaid_note} disabled={status === "submitting"} onChange={(value) => updateEntry("unsaid_note", value)} />
          </div>
          <div className="guest-page guest-page--photo">
            <PageIntro kicker="A keepsake, if you like" title="Add one photo together." copy="A picture from a day you shared. This is optional." />
            <label className="guest-prompt__label" htmlFor="entry-photo">Choose a photo <span>Optional</span></label>
            <input
              ref={fileInputRef}
              id="entry-photo"
              className="guest-field guest-field--file"
              type="file"
              disabled={status === "submitting"}
              accept={IMAGE_TYPES.join(",")}
              aria-describedby={photoError ? "photo-help photo-error" : "photo-help"}
              aria-invalid={Boolean(photoError)}
              onChange={onPhotoChange}
            />
            <p id="photo-help" className="guest-prompt__description">JPEG, PNG, or WebP. Reverie resizes the image before upload. Maximum stored size: 2 MB.</p>
            {photoError ? <p id="photo-error" className="field-error" role="alert">{photoError}</p> : null}
            {photoPreview ? (
              <div className="photo-preview">
                <img src={photoPreview} alt="Preview of your selected photo" />
                <div>
                  <p>{photo?.name}</p>
                  <span>{Math.ceil((photo?.size ?? 0) / 1024)} KB after resizing</span>
                  <Button variant="outline" onClick={clearPhoto} disabled={status === "submitting"}>Remove photo</Button>
                </div>
              </div>
            ) : (
              <p className="photo-empty">Your photo stays in this tab until you send your page.</p>
            )}
          </div>
          <div className="guest-page guest-page--review">
            {status === "success" ? (
              <>
                <PageIntro kicker="Kept in the book" title={`Thank you, ${entry.name.trim() || "friend"}.`} copy="Your page has been saved privately for the owner." />
                <div className="receipt-stamp" aria-hidden="true">SAVED<br />WITH CARE</div>
                <p className="privacy-note">Only the owner of Reverie can read your answers and photo.</p>
              </>
            ) : (
              <>
                <PageIntro kicker="One last look" title="Your page, as it will be kept." copy="You can go back to change anything before sending." />
                <dl className="review-list">
                  <div><dt>Name</dt><dd>{entry.name || "Not filled in yet"}</dd></div>
                  <div><dt>How you met</dt><dd>{entry.answers.how_we_met || "Not filled in yet"}</dd></div>
                  <div><dt>Favourite memory</dt><dd>{entry.answers.favourite_memory || "Not filled in yet"}</dd></div>
                  {entry.answers.unsaid_note.trim() ? <div><dt>Anything left unsaid</dt><dd>{entry.answers.unsaid_note}</dd></div> : null}
                  <div><dt>Photo</dt><dd>{photo ? "One photo selected" : "No photo added"}</dd></div>
                </dl>
            {Object.keys(errors).length ? <p id="review-validation" className="notice notice--error" role="alert" tabIndex={-1}>Use Back to complete the required answers before sending.</p> : null}
            <p className="privacy-note">Your submitted answers and optional photo are stored privately for the owner in Reverie’s cloud database.</p>
              </>
            )}
          </div>
        </BookShell>

        <p className="draft-note">Your unfinished answers stay in this tab until you send your page. The owner can read your answers and photo after they are saved.</p>
      </section>

      <footer className="site-footer">
        <Link href="/" className="site-footer__home">Back to Reverie</Link>
        <span>Only the owner can read entries.</span>
        <span className="site-footer__doodle" aria-hidden="true">♡</span>
      </footer>
    </main>
  );
}
