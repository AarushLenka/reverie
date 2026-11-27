"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import Link from "next/link";
import { PageFlipBook, type BookLeaf } from "@/components/tds/page-flip-book/PageFlipBook";
import { DoodleIcon, MascotMedallion, type DoodleKind } from "@/components/doodle/doodle-marks";
import {
  DEFAULT_WELCOME,
  emptyGuestEntry,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  questions,
  type AnswerKey,
  type GuestEntry as GuestEntryData,
  type Question,
} from "@/lib/questions";

const MAX_SOURCE_IMAGE_BYTES = 15 * 1024 * 1024;
const TOTAL_SPREADS = 7;

type PublicSettings = {
  available: boolean;
  submissions_open: boolean;
  welcome_text: string;
};

type SubmissionAttempt = {
  requestId: string;
  attemptToken: string;
  photoId?: string;
};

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

function BookPage({
  kicker,
  no,
  children,
}: {
  kicker: [string, string];
  no: string;
  children: ReactNode;
}) {
  return (
    <div className="tds-bkp">
      <div className="tds-bkp__kicker">
        <span>{kicker[0]}</span>
        <span>{kicker[1]}</span>
      </div>
      {children}
      <span className="tds-bkp__no" aria-hidden="true">
        {no}
      </span>
    </div>
  );
}

function LeftContextPage({
  chapter,
  no,
  doodle,
  heading,
  hint,
  onPrev,
}: {
  chapter: string;
  no: string;
  doodle: DoodleKind;
  heading: string;
  hint: string;
  onPrev: () => void;
}) {
  return (
    <BookPage kicker={[chapter, `Page ${no}`]} no={no}>
      <div className="tds-bkp__aside">
        <div className="tds-bkp__sticker" aria-hidden="true">
          <DoodleIcon kind={doodle} size={36} />
        </div>
        <h3 className="tds-bkp__h tds-bkp__h--sm">{heading}</h3>
        <p className="tds-bkp__p">{hint}</p>
        <div className="tds-bkp__ruled" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="tds-bkp__page-nav" data-no-flip>
          <button type="button" className="tds-bkp__mini-btn" onClick={onPrev}>
            ← Previous
          </button>
        </div>
      </div>
    </BookPage>
  );
}

function PromptPageContent({
  question,
  value,
  error,
  disabled,
  idPrefix,
  onChange,
  onNext,
  onPrev,
  showPrev,
}: {
  question: Question;
  value: string;
  error?: string;
  disabled?: boolean;
  idPrefix: string;
  onChange: (value: string) => void;
  onNext: () => void;
  onPrev?: () => void;
  showPrev?: boolean;
}) {
  const id = `${idPrefix}-answer-${question.key}`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy = error ? `${descriptionId} ${errorId}` : descriptionId;

  return (
    <div className="tds-bkp__form-zone" data-no-flip>
      <p className="tds-bkp__prompt-tag">{question.required ? "Required prompt" : "Optional note"}</p>
      <h2 className="tds-bkp__h tds-bkp__h--sm">{question.label}</h2>
      <p id={descriptionId} className="tds-bkp__p">
        {question.description}
      </p>

      <label className="tds-bkp__label" htmlFor={id}>
        <span>{question.key === "name" ? "Your name" : "Your answer"}</span>
        <span>{question.required ? "Required" : "Optional"}</span>
      </label>

      {question.kind === "short" ? (
        <input
          id={id}
          name={question.key}
          className="tds-bkp__input"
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
          className="tds-bkp__textarea"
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

      <div className="tds-bkp__meta">
        {error ? (
          <p id={errorId} className="tds-bkp__err" role="alert">
            {error}
          </p>
        ) : (
          <span />
        )}
        <span className="tds-bkp__count">
          {value.length} / {question.kind === "short" ? 100 : 2000}
        </span>
      </div>

      <div className="tds-bkp__actions">
        {showPrev && onPrev ? (
          <button type="button" className="tds-bkp__mini-btn" onClick={onPrev} disabled={disabled}>
            ← Back
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="tds-bkp__next-btn" onClick={onNext} disabled={disabled}>
          <span>Continue</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}

export function GuestEntry() {
  const [entry, setEntry] = useState<GuestEntryData>(emptyGuestEntry);
  const [spread, setSpread] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const attemptRef = useRef<SubmissionAttempt | null>(null);
  const desktopFileInputRef = useRef<HTMLInputElement>(null);
  const mobileFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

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

    return () => {
      active = false;
    };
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

  function validateSpread(targetSpread: number): boolean {
    const field =
      targetSpread === 1
        ? "name"
        : targetSpread === 2
          ? "how_we_met"
          : targetSpread === 3
            ? "favourite_memory"
            : null;
    if (!field) return true;
    const raw = field === "name" ? entry.name : entry.answers[field];
    const max = field === "name" ? 100 : 2000;
    const message = !raw.trim()
      ? field === "name"
        ? "Tell me your name."
        : "A little answer here, please."
      : raw.length > max
        ? `Use ${max.toLocaleString()} characters or fewer.`
        : "";
    if (!message) {
      setErrors((current) => {
        const next = { ...current };
        delete next[field];
        return next;
      });
      return true;
    }
    setErrors((current) => ({ ...current, [field]: message }));
    const prefix = isMobile ? "mob" : "desk";
    window.requestAnimationFrame(() => document.getElementById(`${prefix}-answer-${field}`)?.focus());
    return false;
  }

  function nextFrom(currentSpread: number) {
    if (status === "submitting") return;
    if (!validateSpread(currentSpread)) return;
    setSpread(Math.min(TOTAL_SPREADS, currentSpread + 1));
  }

  function prevFrom(currentSpread: number) {
    if (status === "submitting") return;
    setSpread(Math.max(0, currentSpread - 1));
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
    if (desktopFileInputRef.current) desktopFileInputRef.current.value = "";
    if (mobileFileInputRef.current) mobileFileInputRef.current.value = "";
  }

  function startFresh() {
    if (!window.confirm("Clear this draft and start a new page?")) return;
    setEntry(emptyGuestEntry);
    setPhoto(null);
    setErrors({});
    setPhotoError("");
    setStatus("idle");
    setStatusMessage("");
    setSpread(0);
    attemptRef.current = null;
    if (desktopFileInputRef.current) desktopFileInputRef.current.value = "";
    if (mobileFileInputRef.current) mobileFileInputRef.current.value = "";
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
      setStatusMessage("Complete the required prompts before sealing your page.");
      const firstMissing = nextErrors.name ? 1 : nextErrors.how_we_met ? 2 : 3;
      setSpread(firstMissing);
      return;
    }
    if (!settings?.available || !settings.submissions_open) {
      setStatus("error");
      setStatusMessage(
        settings?.available
          ? "The book is taking a little pause from new pages."
          : "Reverie is not connected to its private book yet. Your answers stay safe in this tab.",
      );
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
  const filledCount = Object.values(entry.answers).filter((answer) => answer.trim()).length + (entry.name.trim() ? 1 : 0);
  const welcomeCopy = settings?.welcome_text || DEFAULT_WELCOME;

  const formatBookStatus = (s: number) => {
    if (s === 0) return "Cover · Click or drag to open";
    if (s === 1) return "Spread 1 of 6 · Your name";
    if (s === 2) return "Spread 2 of 6 · How we met";
    if (s === 3) return "Spread 3 of 6 · Favourite memory";
    if (s === 4) return "Spread 4 of 6 · Unsaid note";
    if (s === 5) return "Spread 5 of 6 · Keepsake photo";
    if (s === 6) return "Spread 6 of 6 · Review & seal";
    return "Back cover";
  };

  const leaves: BookLeaf[] = [
    {
      front: (
        <div className="tds-bkp tds-bkp--cover">
          <span className="tds-bkp__cover-top">A book made of us</span>
          <div>
            <h2 className="tds-bkp__cover-title">Reverie</h2>
            <p className="tds-bkp__cover-sub">Little things worth remembering</p>
          </div>
          <span className="tds-bkp__emblem" aria-hidden="true">
            <MascotMedallion size={56} />
          </span>
          <div className="tds-bkp__cover-foot">
            <span>Personal slam book</span>
            <button type="button" className="tds-bkp__cover-open" onClick={() => setSpread(1)}>
              Open the book →
            </button>
          </div>
        </div>
      ),
      back: (
        <BookPage kicker={["Inside cover", "Welcome"]} no="01">
          <div className="tds-bkp__aside">
            <div className="tds-bkp__sticker" aria-hidden="true">
              <MascotMedallion size={34} />
            </div>
            <h3 className="tds-bkp__h tds-bkp__h--sm">A page just for you.</h3>
            <p className="tds-bkp__p">{welcomeCopy}</p>
            <div className="tds-bkp__nameplate">
              <span>Writing as</span>
              <strong>{entry.name.trim() || "A close friend"}</strong>
            </div>
            <div className="tds-bkp__page-nav" data-no-flip>
              <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(1)}>
                ← Cover
              </button>
            </div>
          </div>
        </BookPage>
      ),
    },
    {
      front: (
        <BookPage kicker={["Prompt 01", "About you"]} no="02">
          <PromptPageContent
            question={questions[0]}
            value={entry.name}
            error={errors.name}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={(value) => updateEntry("name", value)}
            onNext={() => nextFrom(1)}
          />
        </BookPage>
      ),
      back: (
        <LeftContextPage
          chapter="Prompt 02"
          no="03"
          doodle="plane"
          heading="Where it began."
          hint="First day of school, a late train, a mutual friend. Put down the origin story."
          onPrev={() => prevFrom(2)}
        />
      ),
    },
    {
      front: (
        <BookPage kicker={["Prompt 02", "Origin story"]} no="04">
          <PromptPageContent
            question={questions[1]}
            value={entry.answers.how_we_met}
            error={errors.how_we_met}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={(value) => updateEntry("how_we_met", value)}
            onNext={() => nextFrom(2)}
          />
        </BookPage>
      ),
      back: (
        <LeftContextPage
          chapter="Prompt 03"
          no="05"
          doodle="star"
          heading="One to keep."
          hint="A road trip, an inside joke, or an ordinary afternoon that somehow stuck."
          onPrev={() => prevFrom(3)}
        />
      ),
    },
    {
      front: (
        <BookPage kicker={["Prompt 03", "Memory"]} no="06">
          <PromptPageContent
            question={questions[2]}
            value={entry.answers.favourite_memory}
            error={errors.favourite_memory}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={(value) => updateEntry("favourite_memory", value)}
            onNext={() => nextFrom(3)}
          />
        </BookPage>
      ),
      back: (
        <LeftContextPage
          chapter="Prompt 04"
          no="07"
          doodle="sparkle"
          heading="Margin notes."
          hint="This one is completely optional. Leave a wish, a roast, or flip right on."
          onPrev={() => prevFrom(4)}
        />
      ),
    },
    {
      front: (
        <BookPage kicker={["Prompt 04", "Optional"]} no="08">
          <PromptPageContent
            question={questions[3]}
            value={entry.answers.unsaid_note}
            error={errors.unsaid_note}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={(value) => updateEntry("unsaid_note", value)}
            onNext={() => nextFrom(4)}
          />
        </BookPage>
      ),
      back: (
        <BookPage kicker={["Keepsake", "Polaroid"]} no="09">
          <div className="tds-bkp__aside">
            <div className={`tds-bkp__polaroid${photoPreview ? " has-photo" : ""}`}>
              <span className="tds-bkp__tape" aria-hidden="true" />
              {photoPreview ? (
                <img src={photoPreview} alt="Preview of your selected photo" />
              ) : (
                <div className="tds-bkp__polaroid-empty">
                  <DoodleIcon kind="heart" size={28} />
                  <span>One photo lands here</span>
                </div>
              )}
              <p>{photo ? `${Math.ceil(photo.size / 1024)} KB · ready` : "Optional keepsake"}</p>
            </div>
            <div className="tds-bkp__page-nav" data-no-flip>
              <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(5)}>
                ← Previous
              </button>
            </div>
          </div>
        </BookPage>
      ),
    },
    {
      front: (
        <BookPage kicker={["Keepsake", "Optional photo"]} no="10">
          <div className="tds-bkp__form-zone" data-no-flip>
            <p className="tds-bkp__prompt-tag">Optional</p>
            <h2 className="tds-bkp__h tds-bkp__h--sm">Add one photo together.</h2>
            <p className="tds-bkp__p">JPEG, PNG, or WebP. Reverie resizes it neatly in your tab before upload (2 MB max).</p>

            <label className="tds-bkp__label" htmlFor="desk-entry-photo">
              <span>Choose a photo</span>
              <span>Optional</span>
            </label>
            <input
              ref={desktopFileInputRef}
              id="desk-entry-photo"
              className="tds-bkp__file"
              type="file"
              disabled={status === "submitting" || status === "success"}
              accept={IMAGE_TYPES.join(",")}
              onChange={onPhotoChange}
            />
            {photoError ? (
              <p className="tds-bkp__err" role="alert">
                {photoError}
              </p>
            ) : null}
            {photo ? (
              <div className="tds-bkp__photo-actions">
                <span>{photo.name}</span>
                <button type="button" className="tds-bkp__mini-btn" onClick={clearPhoto} disabled={status === "submitting" || status === "success"}>
                  Remove photo
                </button>
              </div>
            ) : (
              <p className="tds-bkp__p">Your photo stays only in this browser tab until you seal your page.</p>
            )}

            <div className="tds-bkp__actions">
              <span />
              <button type="button" className="tds-bkp__next-btn" onClick={() => nextFrom(5)} disabled={status === "submitting"}>
                <span>Review page</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </BookPage>
      ),
      back: (
        <BookPage kicker={["One last look", "Summary"]} no="11">
          <div className="tds-bkp__form-zone tds-bkp__review-wrap" data-no-flip>
            <h3 className="tds-bkp__h tds-bkp__h--sm">Your page, as kept.</h3>
            <dl className="tds-bkp__review">
              <div>
                <dt>
                  Name{" "}
                  <button type="button" onClick={() => setSpread(1)}>
                    Edit
                  </button>
                </dt>
                <dd>{entry.name || "Not filled in yet"}</dd>
              </div>
              <div>
                <dt>
                  How you met{" "}
                  <button type="button" onClick={() => setSpread(2)}>
                    Edit
                  </button>
                </dt>
                <dd>{entry.answers.how_we_met || "Not filled in yet"}</dd>
              </div>
              <div>
                <dt>
                  Favourite memory{" "}
                  <button type="button" onClick={() => setSpread(3)}>
                    Edit
                  </button>
                </dt>
                <dd>{entry.answers.favourite_memory || "Not filled in yet"}</dd>
              </div>
              {entry.answers.unsaid_note.trim() ? (
                <div>
                  <dt>
                    Anything left unsaid{" "}
                    <button type="button" onClick={() => setSpread(4)}>
                      Edit
                    </button>
                  </dt>
                  <dd>{entry.answers.unsaid_note}</dd>
                </div>
              ) : null}
              <div>
                <dt>
                  Photo{" "}
                  <button type="button" onClick={() => setSpread(5)}>
                    Edit
                  </button>
                </dt>
                <dd>{photo ? "One photo selected" : "No photo added"}</dd>
              </div>
            </dl>
            <div className="tds-bkp__page-nav">
              <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(6)}>
                ← Back
              </button>
            </div>
          </div>
        </BookPage>
      ),
    },
    {
      front: (
        <BookPage kicker={["Seal & send", "Final page"]} no="12">
          <div className="tds-bkp__form-zone tds-bkp__seal" data-no-flip>
            {status === "success" ? (
              <>
                <p className="tds-bkp__prompt-tag">Kept in the book</p>
                <h2 className="tds-bkp__h tds-bkp__h--sm">Thank you, {entry.name.trim() || "friend"}.</h2>
                <div className="receipt-stamp" aria-hidden="true">
                  SAVED
                  <br />
                  WITH CARE
                </div>
                <p className="tds-bkp__p">Your page and photo are tucked safely away. Only the owner of Reverie can read them.</p>
                <div className="tds-bkp__actions">
                  <Link className="tds-bkp__mini-btn" href="/">
                    Back to Reverie
                  </Link>
                  <button type="button" className="tds-bkp__next-btn" onClick={() => setSpread(7)}>
                    Close book →
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="tds-bkp__prompt-tag">Ready to send</p>
                <h2 className="tds-bkp__h tds-bkp__h--sm">Seal this page for the keeper.</h2>
                <p className="tds-bkp__p">
                  Once sent, your page goes straight to the owner’s private shelf. Nothing is ever shown publicly.
                </p>
                {Object.keys(errors).length > 0 ? (
                  <p className="tds-bkp__err" role="alert">
                    A required prompt still needs an answer. Click Edit on the left page to fill it in.
                  </p>
                ) : null}
                {!settings?.available ? (
                  <p className="tds-bkp__notice">
                    Private cloud storage is not connected yet, so Send is paused. Your draft remains safe in this tab.
                  </p>
                ) : !settings.submissions_open ? (
                  <p className="tds-bkp__notice">The owner has paused new pages for now.</p>
                ) : null}
                <div className="tds-bkp__actions">
                  <span />
                  <button
                    type="button"
                    className="tds-bkp__send-btn"
                    onClick={() => void submitEntry()}
                    disabled={!canSubmit}
                  >
                    <DoodleIcon kind="heart" size={18} />
                    <span>{status === "submitting" ? "Saving page…" : "Send my page"}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </BookPage>
      ),
      back: (
        <div className="tds-bkp tds-bkp--cover">
          <span className="tds-bkp__cover-top">Reverie</span>
          <div>
            <h2 className="tds-bkp__cover-title">Until next time.</h2>
            <p className="tds-bkp__cover-sub">Made for stories that stay.</p>
          </div>
          <span className="tds-bkp__emblem" aria-hidden="true">
            <MascotMedallion size={52} />
          </span>
          <div className="tds-bkp__cover-foot">
            <button type="button" className="tds-bkp__cover-open" onClick={() => setSpread(6)}>
              ← Open again
            </button>
            <Link className="tds-bkp__cover-link" href="/">
              Home
            </Link>
          </div>
        </div>
      ),
    },
  ];

  const renderMobilePage = () => {
    if (spread === 0) {
      return (
        <div className="mob-book__cover">
          <span className="tds-bkp__cover-top">A book made of us</span>
          <div>
            <h2 className="mob-book__cover-title">Reverie</h2>
            <p className="tds-bkp__cover-sub">Little things worth remembering</p>
          </div>
          <span className="mob-book__emblem" aria-hidden="true">
            <MascotMedallion size={52} />
          </span>
          <button type="button" className="dcf-btn rev-btn-sunny" onClick={() => setSpread(1)}>
            <span>Open the slam book →</span>
          </button>
        </div>
      );
    }

    if (spread >= 1 && spread <= 4) {
      const q = questions[spread - 1];
      const val = spread === 1 ? entry.name : entry.answers[q.key as AnswerKey];
      return (
        <div className="mob-book__sheet">
          <div className="mob-book__head">
            <span>Prompt 0{spread}</span>
            <span>Page 0{spread} of 06</span>
          </div>
          {spread === 1 ? <p className="mob-book__welcome">{welcomeCopy}</p> : null}
          <PromptPageContent
            question={q}
            value={val}
            error={errors[q.key]}
            disabled={status === "submitting" || status === "success"}
            idPrefix="mob"
            onChange={(value) => updateEntry(q.key, value)}
            onNext={() => nextFrom(spread)}
            onPrev={() => prevFrom(spread)}
            showPrev
          />
        </div>
      );
    }

    if (spread === 5) {
      return (
        <div className="mob-book__sheet">
          <div className="mob-book__head">
            <span>Keepsake</span>
            <span>Page 05 of 06</span>
          </div>
          <h2 className="mob-book__h">Add one photo together.</h2>
          <p className="mob-book__p">Optional. JPEG, PNG, or WebP resized in your browser to 2 MB max.</p>
          <label className="tds-bkp__label" htmlFor="mob-entry-photo">
            <span>Choose a photo</span>
            <span>Optional</span>
          </label>
          <input
            ref={mobileFileInputRef}
            id="mob-entry-photo"
            className="tds-bkp__file"
            type="file"
            disabled={status === "submitting" || status === "success"}
            accept={IMAGE_TYPES.join(",")}
            onChange={onPhotoChange}
          />
          {photoError ? <p className="tds-bkp__err" role="alert">{photoError}</p> : null}
          {photoPreview ? (
            <div className="mob-book__photo">
              <img src={photoPreview} alt="Preview of your selected photo" />
              <div>
                <span>{photo?.name} ({Math.ceil((photo?.size ?? 0) / 1024)} KB)</span>
                <button type="button" className="tds-bkp__mini-btn" onClick={clearPhoto} disabled={status === "submitting" || status === "success"}>
                  Remove photo
                </button>
              </div>
            </div>
          ) : null}
          <div className="tds-bkp__actions">
            <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(5)}>
              ← Back
            </button>
            <button type="button" className="tds-bkp__next-btn" onClick={() => nextFrom(5)}>
              <span>Review page →</span>
            </button>
          </div>
        </div>
      );
    }

    if (spread === 6) {
      return (
        <div className="mob-book__sheet">
          <div className="mob-book__head">
            <span>Final page</span>
            <span>Page 06 of 06</span>
          </div>
          {status === "success" ? (
            <div className="mob-book__done">
              <h2 className="mob-book__h">Thank you, {entry.name.trim() || "friend"}.</h2>
              <div className="receipt-stamp" aria-hidden="true">
                SAVED
                <br />
                WITH CARE
              </div>
              <p className="mob-book__p">Your page is tucked safely away for the owner.</p>
              <Link className="dcf-btn is-solid" href="/">
                Back to Reverie
              </Link>
            </div>
          ) : (
            <>
              <h2 className="mob-book__h">Review &amp; seal your page.</h2>
              <dl className="tds-bkp__review">
                <div>
                  <dt>Name <button type="button" onClick={() => setSpread(1)}>Edit</button></dt>
                  <dd>{entry.name || "Not filled in yet"}</dd>
                </div>
                <div>
                  <dt>How you met <button type="button" onClick={() => setSpread(2)}>Edit</button></dt>
                  <dd>{entry.answers.how_we_met || "Not filled in yet"}</dd>
                </div>
                <div>
                  <dt>Favourite memory <button type="button" onClick={() => setSpread(3)}>Edit</button></dt>
                  <dd>{entry.answers.favourite_memory || "Not filled in yet"}</dd>
                </div>
                {entry.answers.unsaid_note.trim() ? (
                  <div>
                    <dt>Anything left unsaid <button type="button" onClick={() => setSpread(4)}>Edit</button></dt>
                    <dd>{entry.answers.unsaid_note}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>Photo <button type="button" onClick={() => setSpread(5)}>Edit</button></dt>
                  <dd>{photo ? "One photo selected" : "No photo added"}</dd>
                </div>
              </dl>
              <div className="tds-bkp__actions">
                <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(6)}>
                  ← Back
                </button>
                <button type="button" className="tds-bkp__send-btn" onClick={() => void submitEntry()} disabled={!canSubmit}>
                  <DoodleIcon kind="heart" size={18} />
                  <span>{status === "submitting" ? "Saving…" : "Send my page"}</span>
                </button>
              </div>
            </>
          )}
        </div>
      );
    }

    return (
      <div className="mob-book__cover">
        <span className="tds-bkp__cover-top">Reverie</span>
        <h2 className="mob-book__cover-title">Until next time.</h2>
        <button type="button" className="dcf-btn rev-btn-sunny" onClick={() => setSpread(6)}>
          ← Open again
        </button>
      </div>
    );
  };

  return (
    <div className="rev-page rev-sign-page">
      <header className="rev-nav">
        <div className="rev-nav__inner">
          <Link className="rev-brand" href="/" aria-label="Reverie home">
            <span className="rev-brand__medallion">
              <MascotMedallion size={28} />
            </span>
            <span className="rev-brand__name">Reverie</span>
          </Link>

          <div className="rev-sign-nav-right">
            {filledCount > 0 && status !== "success" ? (
              <button type="button" className="draft-reset" onClick={startFresh} disabled={status === "submitting"}>
                Start a fresh page
              </button>
            ) : null}
            <Link className="dcf-btn is-outline rev-nav__back" href="/">
              ← Back to home
            </Link>
          </div>
        </div>
      </header>

      <main className="rev-sign-main">
        <div className="rev-sign-intro">
          <span className="rev-kicker">Your slam book page</span>
          <h1 className="rev-sign-title">Open the cover &amp; leave a story.</h1>
          <p className="rev-sign-sub">{welcomeCopy}</p>
        </div>

        <div className="guest-status" aria-live="polite">
          {settings && !settings.available ? (
            <p className="notice notice--quiet">
              Reverie is not connected to its private cloud book yet. You can flip through and test writing while this tab stays open.
            </p>
          ) : null}
          {settings?.available && !settings.submissions_open ? (
            <p className="notice notice--quiet">The owner has paused new submissions for now.</p>
          ) : null}
          {statusMessage ? (
            <p className={`notice${status === "error" ? " notice--error" : " notice--success"}`} role={status === "error" ? "alert" : "status"}>
              {statusMessage}
            </p>
          ) : null}
        </div>

        <section className="rev-book-desk" aria-label="Interactive 3D slam book">
          {isMobile ? (
            <div className="mob-book">{renderMobilePage()}</div>
          ) : (
            <PageFlipBook
              leaves={leaves}
              label="Reverie interactive slam book"
              spread={spread}
              onSpreadChange={setSpread}
              formatStatus={formatBookStatus}
            />
          )}
        </section>

        <p className="draft-note">
          Unfinished answers stay only in this browser tab until you send. Drag a page edge, click the margins, or use arrow keys to turn leaves.
        </p>
      </main>
    </div>
  );
}
