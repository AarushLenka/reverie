"use client";

import { Fragment, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import Link from "next/link";
import { PageFlipBook, type BookLeaf } from "@/components/tds/page-flip-book/PageFlipBook";
import { DoodleArrowMark, DoodleIcon, MascotMedallion, PaperClipMark, type DoodleKind } from "@/components/doodle/doodle-marks";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  DEFAULT_WELCOME,
  emptyGuestEntry,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  questions,
  questionPages,
  type AnswerKey,
  type GuestEntry as GuestEntryData,
  type Question,
} from "@/lib/questions";

const TOTAL_SPREADS = 8;
const BINDER_HOLE_COUNT = 12;
const TARGET_COMPRESSED_BYTES = Math.floor(MAX_IMAGE_BYTES * 0.94);

type PaperStyle = "dots" | "grid" | "ruled" | "kraft" | "cover";

type EdgeTabSpec = {
  label: string;
  topPercent: number;
  rotateDeg: number;
  color: "marigold" | "orange" | "cream" | "sage" | "rose";
  targetSpread: number;
};

const EDGE_TABS: EdgeTabSpec[] = [
  { label: "YOU", topPercent: 12, rotateDeg: -2, color: "marigold", targetSpread: 1 },
  { label: "MET", topPercent: 24, rotateDeg: 2.2, color: "orange", targetSpread: 2 },
  { label: "MEM", topPercent: 36, rotateDeg: -1.5, color: "cream", targetSpread: 3 },
  { label: "KEEP", topPercent: 48, rotateDeg: 2, color: "sage", targetSpread: 4 },
  { label: "SNAP", topPercent: 60, rotateDeg: -2.2, color: "rose", targetSpread: 5 },
  { label: "AGAIN", topPercent: 72, rotateDeg: 1.5, color: "orange", targetSpread: 6 },
  { label: "SEAL", topPercent: 84, rotateDeg: -1.5, color: "marigold", targetSpread: 7 },
];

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

function questionValue(entry: GuestEntryData, key: Question["key"]) {
  return key === "name" ? entry.name : entry.answers[key];
}

function questionPageForSpread(spread: number) {
  if (spread >= 1 && spread <= 4) return spread - 1;
  if (spread === 6) return 4;
  return null;
}

function spreadForQuestion(question: Question) {
  return question.page < 4 ? question.page + 1 : question.page + 2;
}

function questionError(question: Question, value: string) {
  if (question.required && !value.trim()) return question.requiredMessage;
  if (value.length > question.maxLength) return `Use ${question.maxLength.toLocaleString()} characters or fewer.`;
  return "";
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function decodeImageSource(file: File): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement below if createImageBitmap rejects this container.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("This image could not be opened. Try another photo."));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

async function compressPhoto(file: File): Promise<File> {
  const looksLikeImage =
    !file.type ||
    file.type.startsWith("image/") ||
    /\.(jpe?g|png|webp|gif|avif|bmp|heic|heif|tiff?)$/i.test(file.name);

  if (!looksLikeImage) {
    throw new Error("Choose an image file to attach.");
  }

  const decoded = await decodeImageSource(file);
  try {
    const largestSide = Math.max(decoded.width, decoded.height);
    if (!largestSide) throw new Error("This image appears empty. Try another photo.");

    const maxSides = [2000, 1600, 1280, 960, 720, 480];
    const qualities = [0.84, 0.72, 0.58, 0.44, 0.3];
    const formats: Array<{ mime: "image/webp" | "image/jpeg"; ext: string }> = [
      { mime: "image/webp", ext: "webp" },
      { mime: "image/jpeg", ext: "jpg" },
    ];

    for (const sideLimit of maxSides) {
      const scale = Math.min(1, sideLimit / largestSide);
      const width = Math.max(1, Math.round(decoded.width * scale));
      const height = Math.max(1, Math.round(decoded.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Photo editing is not available in this browser.");
      decoded.draw(context, width, height);

      for (const fmt of formats) {
        if (fmt.mime === "image/jpeg") {
          context.globalCompositeOperation = "destination-over";
          context.fillStyle = "#fffdf8";
          context.fillRect(0, 0, width, height);
          context.globalCompositeOperation = "source-over";
        }
        for (const quality of qualities) {
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, fmt.mime, quality));
          if (!blob) continue;
          if (blob.size <= TARGET_COMPRESSED_BYTES && (IMAGE_TYPES as readonly string[]).includes(blob.type)) {
            return new File([blob], `reverie-photo.${fmt.ext}`, { type: blob.type, lastModified: Date.now() });
          }
        }
      }
    }

    throw new Error("This photo is too large to add. Try a smaller photo.");
  } finally {
    decoded.cleanup();
  }
}

function errorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string") {
    return payload.error;
  }
  return fallback;
}

function BinderHoles({ side }: { side: "left" | "right" }) {
  return (
    <div className={`tds-bk__holes tds-bk__holes--${side}`} aria-hidden="true">
      {Array.from({ length: BINDER_HOLE_COUNT }, (_, idx) => (
        <span key={idx} className="tds-bk__hole" />
      ))}
    </div>
  );
}

function ScrapFace({
  paper = "dots",
  holesSide,
  tab,
  tabSide = "right",
  onTabClick,
  cover,
  children,
}: {
  paper?: PaperStyle;
  holesSide: "left" | "right";
  tab?: EdgeTabSpec;
  tabSide?: "left" | "right";
  onTabClick?: (target: number) => void;
  cover?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <div className="tds-bk__paper" data-paper={paper}>
        <BinderHoles side={holesSide} />
      </div>
      {tab && onTabClick ? (
        <button
          type="button"
          data-no-flip
          onClick={() => onTabClick(tab.targetSpread)}
          className={`scrap-tab scrap-tab--${tabSide}${tab.color !== "marigold" ? ` scrap-tab--${tab.color}` : ""}`}
          style={{
            top: `${tab.topPercent}%`,
            transform: `rotate(${tab.rotateDeg}deg)`,
          }}
        >
          {tab.label}
        </button>
      ) : null}
      <div className={`tds-bkp${cover ? " tds-bkp--cover" : ""}`}>{children}</div>
    </>
  );
}

function LeftDoodleNote({
  doodle,
  heading,
  hint,
  paper,
  cardRotate,
  badge,
  tab,
  onTabClick,
  onPrev,
}: {
  doodle: DoodleKind;
  heading: string;
  hint: string;
  paper: PaperStyle;
  cardRotate: number;
  badge?: string;
  tab?: EdgeTabSpec;
  onTabClick?: (target: number) => void;
  onPrev: () => void;
}) {
  return (
    <ScrapFace paper={paper} holesSide="right" tab={tab} tabSide="left" onTabClick={onTabClick}>
      <div className="tds-bkp__aside">
        <div
          className="scrap-card scrap-card--torn"
          style={{ transform: `rotate(${cardRotate}deg)` }}
        >
          <span className="scrap-tape scrap-tape--tl scrap-tape--orange" aria-hidden="true" />
          <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "8px" }}>
            <div className="tds-bkp__sticker" aria-hidden="true">
              <DoodleIcon kind={doodle} size={32} />
            </div>
            {badge ? <span className="scrap-note-corner" style={{ marginRight: 0 }}>{badge}</span> : null}
          </div>
          <h3 className="tds-bkp__h tds-bkp__h--sm">{heading}</h3>
          <p className="tds-bkp__p" style={{ marginTop: "6px" }}>
            {hint}
          </p>
        </div>

        <DoodleArrowMark className="tds-bkp__arrow-doodle" />

        <div className="tds-bkp__ruled" aria-hidden="true">
          <span />
          <span />
        </div>
        <div className="tds-bkp__page-nav" data-no-flip>
          <button type="button" className="tds-bkp__mini-btn" onClick={onPrev}>
            ← Back
          </button>
        </div>
      </div>
    </ScrapFace>
  );
}

function QuestionPageContent({
  pageIndex,
  entry,
  error,
  disabled,
  idPrefix,
  onChange,
  onNext,
  onPrev,
}: {
  pageIndex: number;
  entry: GuestEntryData;
  error: Record<string, string>;
  disabled?: boolean;
  idPrefix: string;
  onChange: (key: Question["key"], value: string) => void;
  onNext: () => void;
  onPrev: () => void;
}) {
  const page = questionPages[pageIndex];
  if (!page) return null;

  return (
    <div className="tds-bkp__form-zone tds-bkp__question-page" data-no-flip>
      <div className="scrap-prompt-banner">
        <span className="scrap-tape scrap-tape--tr scrap-tape--kraft" aria-hidden="true" />
        <h2 className="tds-bkp__h tds-bkp__h--sm">{page.title}</h2>
      </div>
      <div className="tds-bkp__question-fields">
        {questions.filter((question) => question.page === pageIndex).map((question) => {
          const value = question.key === "name" ? entry.name : entry.answers[question.key];
          const fieldError = error[question.key];
          const id = `${idPrefix}-answer-${question.key}`;
          const descriptionId = `${id}-description`;
          const errorId = `${id}-error`;
          const describedBy = [question.description ? descriptionId : "", fieldError ? errorId : ""]
            .filter(Boolean)
            .join(" ");

          return (
            <div className={`tds-bkp__question-field tds-bkp__question-field--${question.kind}`} key={question.key}>
              <div className="tds-bkp__field-heading">
                <label htmlFor={id}>{question.label}</label>
              </div>
              {question.description ? (
                <p id={descriptionId} className="tds-bkp__field-description">{question.description}</p>
              ) : null}
              {question.kind === "short" ? (
                <input
                  id={id}
                  name={question.key}
                  className="tds-bkp__input"
                  type="text"
                  autoComplete={question.key === "name" ? "name" : "off"}
                  maxLength={question.maxLength}
                  required={question.required}
                  disabled={disabled}
                  value={value}
                  placeholder={question.placeholder}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={describedBy || undefined}
                  onChange={(event) => onChange(question.key, event.currentTarget.value)}
                />
              ) : (
                <textarea
                  id={id}
                  name={question.key}
                  className="tds-bkp__textarea"
                  rows={3}
                  maxLength={question.maxLength}
                  required={question.required}
                  disabled={disabled}
                  value={value}
                  placeholder={question.placeholder}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={describedBy || undefined}
                  onChange={(event) => onChange(question.key, event.currentTarget.value)}
                />
              )}
              <div className="tds-bkp__meta">
                {fieldError ? (
                  <p id={errorId} className="tds-bkp__err" role="alert">{fieldError}</p>
                ) : (
                  <span />
                )}
                <span className="tds-bkp__count">{value.length} / {question.maxLength}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="tds-bkp__actions">
        <button type="button" className="tds-bkp__mini-btn" onClick={onPrev} disabled={disabled}>← Back</button>
        <button type="button" className="tds-bkp__next-btn" onClick={onNext} disabled={disabled}>
          <span>Continue →</span>
        </button>
      </div>
    </div>
  );
}

function AnswerReview({
  entry,
  photo,
  onEditQuestion,
  onEditPhoto,
}: {
  entry: GuestEntryData;
  photo: File | null;
  onEditQuestion: (question: Question) => void;
  onEditPhoto: () => void;
}) {
  const photoReview = (
    <div key="photo">
      <dt>
        Photo <button type="button" onClick={onEditPhoto}>Edit</button>
      </dt>
      <dd>{photo ? `✓ Photo attached (${Math.ceil(photo.size / 1024)} KB)` : "No photo added"}</dd>
    </div>
  );

  return (
    <dl className="tds-bkp__review">
      {questions.map((question) => {
        const value = questionValue(entry, question.key);
        if (!question.required && !value.trim()) return null;
        return (
          <Fragment key={question.key}>
            {question.key === "reunion_message" ? photoReview : null}
            <div>
              <dt>
                {question.key === "name" ? "Name" : question.label}
                <button type="button" onClick={() => onEditQuestion(question)}>Edit</button>
              </dt>
              <dd>{value || "Not filled in yet"}</dd>
            </div>
          </Fragment>
        );
      })}
    </dl>
  );
}

export function GuestEntry() {
  const [entry, setEntry] = useState<GuestEntryData>(emptyGuestEntry);
  const [spread, setSpread] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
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
    const pageIndex = questionPageForSpread(targetSpread);
    if (pageIndex === null) return true;
    const pageQuestions = questions.filter((question) => question.page === pageIndex);
    const pageErrors = Object.fromEntries(
      pageQuestions
        .map((question) => [question.key, questionError(question, questionValue(entry, question.key))])
        .filter(([, message]) => Boolean(message)),
    ) as Record<string, string>;

    setErrors((current) => {
      const next = { ...current };
      for (const question of pageQuestions) delete next[question.key];
      return { ...next, ...pageErrors };
    });

    const firstInvalid = pageQuestions.find((question) => pageErrors[question.key]);
    if (!firstInvalid) return true;
    const prefix = isMobile ? "mob" : "desk";
    window.requestAnimationFrame(() => document.getElementById(`${prefix}-answer-${firstInvalid.key}`)?.focus());
    return false;
  }

  function nextFrom(currentSpread: number) {
    if (status === "submitting" || photoBusy) return;
    if (!validateSpread(currentSpread)) return;
    setSpread(Math.min(TOTAL_SPREADS, currentSpread + 1));
  }

  function prevFrom(currentSpread: number) {
    if (status === "submitting") return;
    setSpread(Math.max(0, currentSpread - 1));
  }

  async function onPhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const inputEl = event.currentTarget;
    const file = inputEl.files?.[0];
    setPhotoError("");
    if (!file) return;
    setPhotoBusy(true);
    try {
      const resized = await compressPhoto(file);
      setPhoto(resized);
      attemptRef.current = null;
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Choose another image.");
      inputEl.value = "";
    } finally {
      setPhotoBusy(false);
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
    if (status === "submitting" || status === "success" || photoBusy) return;
    const nextErrors = Object.fromEntries(
      questions
        .map((question) => [question.key, questionError(question, questionValue(entry, question.key))])
        .filter(([, message]) => Boolean(message)),
    ) as Record<string, string>;
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      setStatus("error");
      setStatusMessage("Check the required answers before sealing your page.");
      const firstInvalid = questions.find((question) => nextErrors[question.key]);
      if (firstInvalid) {
        const targetSpread = spreadForQuestion(firstInvalid);
        setSpread(targetSpread);
        const prefix = isMobile ? "mob" : "desk";
        window.requestAnimationFrame(() => document.getElementById(`${prefix}-answer-${firstInvalid.key}`)?.focus());
      }
      return;
    }
    if (!settings?.available || !settings.submissions_open) {
      setStatus("error");
      setStatusMessage(
        settings?.available
          ? "The slam book is paused for new pages right now."
          : "Reverie is not connected to its private cloud book yet. Your draft stays safe in this tab.",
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
      setStatusMessage("Your page has been sealed privately for Aarush.");
      attemptRef.current = null;
      setPhoto(null);
    } catch (error) {
      setStatus("error");
      setStatusMessage(error instanceof Error ? error.message : "Your page could not be saved. Your answers are still here.");
    }
  }

  const canSubmit = status !== "submitting" && status !== "success" && !photoBusy && Boolean(settings?.available && settings.submissions_open);
  const filledCount = Object.values(entry.answers).filter((answer) => answer.trim()).length + (entry.name.trim() ? 1 : 0);
  const welcomeCopy = settings?.welcome_text || DEFAULT_WELCOME;

  const formatBookStatus = (s: number) => {
    if (s === 0) return "Cover · Click or drag";
    if (s === 8) return "Back cover";
    return `Spread ${s} of 7`;
  };

  const formatMobileBookStatus = (s: number) => {
    if (s === 0) return "Cover · Tap or drag";
    if (s === TOTAL_SPREADS) return "Back cover";
    return `Page ${s} of ${TOTAL_SPREADS - 1}`;
  };

  const leaves: BookLeaf[] = [
    {
      front: (
        <ScrapFace paper="cover" holesSide="left" cover>
          <span className="tds-bkp__cover-top">Aarush&apos;s slam book</span>

          <div className="tds-bkp__cover-title-box">
            <span className="scrap-tape scrap-tape--tl scrap-tape--orange" aria-hidden="true" />
            <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
            <h2 className="tds-bkp__cover-title">REVERIE</h2>
            <p className="tds-bkp__cover-sub">doodles, stories &amp; keepsakes</p>
          </div>

          <span className="scrap-note-corner">no logins · just write!</span>

          <div className="tds-bkp__cover-foot">
            <span className="tds-bkp__cover-tap-hint">Tap or drag page</span>
            <button type="button" className="tds-bkp__cover-open" onClick={() => setSpread(1)}>
              Open me →
            </button>
          </div>
        </ScrapFace>
      ),
      back: (
        <ScrapFace paper="kraft" holesSide="right">
          <div className="tds-bkp__aside">
            <div className="scrap-clip-card">
              <PaperClipMark className="scrap-clip-svg" />
              <div className="tds-bkp__nameplate" style={{ marginTop: 0, border: 0, padding: 0, background: "transparent", transform: "none" }}>
                <span>Signing as</span>
                <strong>{entry.name.trim() || "Your name goes here"}</strong>
              </div>
            </div>

            <div className="scrap-card" style={{ transform: "rotate(1.4deg)" }}>
              <span className="scrap-tape scrap-tape--tl" aria-hidden="true" />
              <span className="scrap-tape scrap-tape--br scrap-tape--orange" aria-hidden="true" />
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
                <div className="tds-bkp__sticker" aria-hidden="true">
                  <MascotMedallion size={34} />
                </div>
                <h3 className="tds-bkp__h tds-bkp__h--sm">Hey there,</h3>
              </div>
              <p className="tds-bkp__p">{welcomeCopy}</p>
            </div>

            <div className="tds-bkp__page-nav" data-no-flip>
              <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(1)}>
                ← Cover
              </button>
            </div>
          </div>
        </ScrapFace>
      ),
    },
    {
      front: (
        <ScrapFace paper="ruled" holesSide="left" tab={EDGE_TABS[0]} tabSide="right" onTabClick={setSpread}>
          <QuestionPageContent
            pageIndex={0}
            entry={entry}
            error={errors}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={updateEntry}
            onNext={() => nextFrom(1)}
            onPrev={() => prevFrom(1)}
          />
        </ScrapFace>
      ),
      back: (
        <LeftDoodleNote
          doodle="plane"
          heading="The first hello."
          hint="Where did our story start? Leave a detail I can picture."
          paper="grid"
          cardRotate={-1.6}
          badge="chapter one"
          tab={EDGE_TABS[1]}
          onTabClick={setSpread}
          onPrev={() => prevFrom(2)}
        />
      ),
    },
    {
      front: (
        <ScrapFace paper="dots" holesSide="left" tab={EDGE_TABS[1]} tabSide="right" onTabClick={setSpread}>
          <QuestionPageContent
            pageIndex={1}
            entry={entry}
            error={errors}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={updateEntry}
            onNext={() => nextFrom(2)}
            onPrev={() => prevFrom(2)}
          />
        </ScrapFace>
      ),
      back: (
        <LeftDoodleNote
          doodle="star"
          heading="A small surprise."
          hint="Tell me what surprised you about me after we first met, then a memory that still makes you smile."
          paper="ruled"
          cardRotate={1.5}
          badge="little details"
          tab={EDGE_TABS[2]}
          onTabClick={setSpread}
          onPrev={() => prevFrom(3)}
        />
      ),
    },
    {
      front: (
        <ScrapFace paper="grid" holesSide="left" tab={EDGE_TABS[2]} tabSide="right" onTabClick={setSpread}>
          <QuestionPageContent
            pageIndex={2}
            entry={entry}
            error={errors}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={updateEntry}
            onNext={() => nextFrom(3)}
            onPrev={() => prevFrom(3)}
          />
        </ScrapFace>
      ),
      back: (
        <LeftDoodleNote
          doodle="sparkle"
          heading="Keep something close."
          hint="Leave me an anchor for our friendship, and a song to play when I miss you."
          paper="kraft"
          cardRotate={-1.8}
          badge="keep close"
          tab={EDGE_TABS[3]}
          onTabClick={setSpread}
          onPrev={() => prevFrom(4)}
        />
      ),
    },
    {
      front: (
        <ScrapFace paper="ruled" holesSide="left" tab={EDGE_TABS[3]} tabSide="right" onTabClick={setSpread}>
          <QuestionPageContent
            pageIndex={3}
            entry={entry}
            error={errors}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={updateEntry}
            onNext={() => nextFrom(4)}
            onPrev={() => prevFrom(4)}
          />
        </ScrapFace>
      ),
      back: (
        <ScrapFace paper="dots" holesSide="right" tab={EDGE_TABS[4]} tabSide="left" onTabClick={setSpread}>
          <div className="tds-bkp__aside">
            <div className={`tds-bkp__polaroid${photoPreview ? " has-photo" : ""}`}>
              <span className="scrap-tape scrap-tape--tl scrap-tape--orange" aria-hidden="true" />
              <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
              <span className="tds-bkp__tape" aria-hidden="true" />
              {photoPreview ? (
                <img src={photoPreview} alt="Your selected photo, pinned in the left Polaroid" />
              ) : photoBusy ? (
                <div className="tds-bkp__polaroid-empty">
                  <span>Preparing your photo…</span>
                </div>
              ) : (
                <div className="tds-bkp__polaroid-empty">
                  <DoodleIcon kind="heart" size={28} />
                  <span>Tape a photo here</span>
                </div>
              )}
              <p>{photo ? `${Math.ceil(photo.size / 1024)} KB · pinned on the left` : "A photo for this page"}</p>
            </div>
            <div className="tds-bkp__page-nav" data-no-flip>
              <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(5)}>
                ← Back
              </button>
            </div>
          </div>
        </ScrapFace>
      ),
    },
    {
      front: (
        <ScrapFace paper="kraft" holesSide="left" tab={EDGE_TABS[4]} tabSide="right" onTabClick={setSpread}>
          <div className="tds-bkp__form-zone" data-no-flip>
            <div className="scrap-prompt-banner">
              <span className="scrap-tape scrap-tape--tr" aria-hidden="true" />
              <h2 className="tds-bkp__h tds-bkp__h--sm">Add one photo together.</h2>
            </div>
            <label className="tds-bkp__label" htmlFor="desk-entry-photo">
              <span>Pick an image</span>
            </label>
            <input
              ref={desktopFileInputRef}
              id="desk-entry-photo"
              className="tds-bkp__file"
              type="file"
              disabled={status === "submitting" || status === "success" || photoBusy}
              accept="image/*"
              onChange={(event) => void onPhotoChange(event)}
            />
            {photoError ? (
              <p className="tds-bkp__err" role="alert">
                {photoError}
              </p>
            ) : null}
            {photoBusy ? (
              <p className="tds-bkp__notice">Adding your photo…</p>
            ) : photo ? (
              <div className="tds-bkp__photo-actions">
                <span>✓ Photo attached ({Math.ceil(photo.size / 1024)} KB)</span>
                <button type="button" className="tds-bkp__mini-btn" onClick={clearPhoto} disabled={status === "submitting" || status === "success"}>
                  Remove
                </button>
              </div>
            ) : (
              <p className="tds-bkp__p">Stays right in this tab until you seal your page.</p>
            )}

            <div className="tds-bkp__actions">
              <span />
              <button type="button" className="tds-bkp__next-btn" onClick={() => nextFrom(5)} disabled={status === "submitting" || photoBusy}>
                <span>{photoBusy ? "Please wait…" : "Continue →"}</span>
              </button>
            </div>
          </div>
        </ScrapFace>
      ),
      back: (
        <LeftDoodleNote
          doodle="heart"
          heading="A note for the future."
          hint="Leave me a little time capsule to open a few years from now."
          paper="grid"
          cardRotate={-1.2}
          badge="save for later"
          tab={EDGE_TABS[5]}
          onTabClick={setSpread}
          onPrev={() => prevFrom(6)}
        />
      ),
    },
    {
      front: (
        <ScrapFace paper="ruled" holesSide="left" tab={EDGE_TABS[5]} tabSide="right" onTabClick={setSpread}>
          <QuestionPageContent
            pageIndex={4}
            entry={entry}
            error={errors}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={updateEntry}
            onNext={() => nextFrom(6)}
            onPrev={() => prevFrom(6)}
          />
        </ScrapFace>
      ),
      back: (
        <ScrapFace paper="grid" holesSide="right" tab={EDGE_TABS[6]} tabSide="left" onTabClick={setSpread}>
          <div className="tds-bkp__form-zone tds-bkp__review-wrap" data-no-flip>
            <div className="scrap-clip-card" style={{ marginTop: "calc(4 * var(--u))", transform: "rotate(1.1deg)" }}>
              <PaperClipMark className="scrap-clip-svg" />
              <h3 className="tds-bkp__h tds-bkp__h--sm">Your page, as kept.</h3>
            </div>
            <AnswerReview
              entry={entry}
              photo={photo}
              onEditQuestion={(question) => setSpread(spreadForQuestion(question))}
              onEditPhoto={() => setSpread(5)}
            />
            <div className="tds-bkp__page-nav">
              <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(7)}>
                ← Back
              </button>
            </div>
          </div>
        </ScrapFace>
      ),
    },
    {
      front: (
        <ScrapFace paper="dots" holesSide="left" tab={EDGE_TABS[6]} tabSide="right" onTabClick={setSpread}>
          <div className="tds-bkp__form-zone tds-bkp__seal" data-no-flip>
            {status === "success" ? (
              <>
                <div className="scrap-prompt-banner">
                  <h2 className="tds-bkp__h tds-bkp__h--sm">Thank you, {entry.name.trim() || "friend"}.</h2>
                </div>
                <div className="receipt-stamp" aria-hidden="true">
                  SAVED
                  <br />
                  WITH CARE
                </div>
                <p className="tds-bkp__p">Your page and photo are tucked away safely. Only Aarush can open and read them.</p>
                <div className="tds-bkp__actions">
                  <Link className="tds-bkp__mini-btn" href="/">
                    Back home
                  </Link>
                  <button type="button" className="tds-bkp__next-btn" onClick={() => setSpread(8)}>
                    Close book →
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="scrap-prompt-banner">
                  <span className="scrap-tape scrap-tape--tr scrap-tape--orange" aria-hidden="true" />
                  <h2 className="tds-bkp__h tds-bkp__h--sm">Seal it for Aarush.</h2>
                </div>
                <p className="tds-bkp__p">Once sent, your page goes straight to Aarush&apos;s private shelf. Nothing is ever shown publicly.</p>
                {Object.keys(errors).length > 0 ? (
                  <p className="tds-bkp__err" role="alert">
                    Some answers need a second look before you seal the page.
                  </p>
                ) : null}
                {!settings?.available ? (
                  <p className="tds-bkp__notice">
                    Private cloud storage is not connected yet, so Send is paused. Your draft remains safe in this tab.
                  </p>
                ) : !settings.submissions_open ? (
                  <p className="tds-bkp__notice">New pages are paused for now.</p>
                ) : null}
                <div className="tds-bkp__actions">
                  <span />
                  <button type="button" className="tds-bkp__send-btn" onClick={() => void submitEntry()} disabled={!canSubmit}>
                    <DoodleIcon kind="heart" size={18} />
                    <span>{status === "submitting" ? "Saving page…" : "Send my page"}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </ScrapFace>
      ),
      back: (
        <ScrapFace paper="cover" holesSide="right" cover>
          <span className="scrap-tape scrap-tape--tl scrap-tape--orange" aria-hidden="true" />
          <span className="tds-bkp__cover-top">Reverie</span>
          <div className="tds-bkp__cover-title-box" style={{ transform: "rotate(-1.4deg)" }}>
            <h2 className="tds-bkp__cover-title">Until next time.</h2>
            <p className="tds-bkp__cover-sub">Aarush&apos;s slam book</p>
          </div>
          <div className="tds-bkp__cover-foot">
            <button type="button" className="tds-bkp__cover-open" onClick={() => setSpread(7)}>
              ← Open again
            </button>
            <Link className="tds-bkp__cover-link" href="/">
              Home
            </Link>
          </div>
        </ScrapFace>
      ),
    },
  ];

  const renderMobilePage = (mobileSpread: number) => {
    if (mobileSpread === 0) {
      return (
        <div className="mob-book__cover">
          <span className="tds-bkp__cover-top">Aarush&apos;s slam book</span>
          <div className="tds-bkp__cover-title-box">
            <span className="scrap-tape scrap-tape--tl scrap-tape--orange" aria-hidden="true" />
            <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
            <h2 className="mob-book__cover-title">REVERIE</h2>
            <p className="tds-bkp__cover-sub">doodles, stories &amp; keepsakes</p>
          </div>
          <span className="scrap-note-corner" style={{ marginRight: 0 }}>no logins · just write!</span>
          <button type="button" className="dcf-btn rev-btn-sunny" onClick={() => setSpread(1)}>
            <span>Open the slam book →</span>
          </button>
        </div>
      );
    }

    const pageIndex = questionPageForSpread(mobileSpread);
    if (pageIndex !== null) {
      const tabIndex = mobileSpread === 6 ? 5 : mobileSpread - 1;
      return (
        <div className="mob-book__sheet">
          <span className="scrap-tape scrap-tape--tr scrap-tape--orange" aria-hidden="true" />
          <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
          <span className="mob-book__tab">{EDGE_TABS[tabIndex].label}</span>
          {mobileSpread === 1 ? <p className="mob-book__welcome">{welcomeCopy}</p> : null}
          <QuestionPageContent
            pageIndex={pageIndex}
            entry={entry}
            error={errors}
            disabled={status === "submitting" || status === "success"}
            idPrefix="mob"
            onChange={updateEntry}
            onNext={() => nextFrom(mobileSpread)}
            onPrev={() => prevFrom(mobileSpread)}
          />
        </div>
      );
    }

    if (mobileSpread === 5) {
      return (
        <div className="mob-book__sheet">
          <span className="scrap-tape scrap-tape--tr" aria-hidden="true" />
          <span className="mob-book__tab">{EDGE_TABS[4].label}</span>
          <div className="scrap-prompt-banner">
            <h2 className="mob-book__h">Add one photo together.</h2>
          </div>
          <label className="tds-bkp__label" htmlFor="mob-entry-photo">
            <span>Pick an image</span>
          </label>
          <input
            ref={mobileFileInputRef}
            id="mob-entry-photo"
            className="tds-bkp__file"
            type="file"
            disabled={status === "submitting" || status === "success" || photoBusy}
            accept="image/*"
            onChange={(event) => void onPhotoChange(event)}
          />
          {photoError ? (
            <p className="tds-bkp__err" role="alert">
              {photoError}
            </p>
          ) : null}
          {photoBusy ? (
            <p className="tds-bkp__notice">Adding your photo…</p>
          ) : photoPreview ? (
            <div className="mob-book__photo">
              <img src={photoPreview} alt="Preview of your selected photo" />
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                <span>✓ Photo attached ({Math.ceil((photo?.size ?? 0) / 1024)} KB)</span>
                <button type="button" className="tds-bkp__mini-btn" onClick={clearPhoto} disabled={status === "submitting" || status === "success"}>
                  Remove
                </button>
              </div>
            </div>
          ) : null}
          <div className="tds-bkp__actions">
            <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(5)}>
              ← Back
            </button>
            <button type="button" className="tds-bkp__next-btn" onClick={() => nextFrom(5)} disabled={photoBusy}>
              <span>{photoBusy ? "Please wait…" : "Continue →"}</span>
            </button>
          </div>
        </div>
      );
    }

    if (mobileSpread === 7) {
      return (
        <div className="mob-book__sheet">
          <span className="scrap-tape scrap-tape--tr scrap-tape--orange" aria-hidden="true" />
          <span className="mob-book__tab">{EDGE_TABS[5].label}</span>
          {status === "success" ? (
            <div className="mob-book__done">
              <h2 className="mob-book__h">Thank you, {entry.name.trim() || "friend"}.</h2>
              <div className="receipt-stamp" aria-hidden="true">
                SAVED
                <br />
                WITH CARE
              </div>
              <p className="mob-book__p">Your page is tucked safely away for Aarush.</p>
              <Link className="dcf-btn is-solid" href="/">
                Back home
              </Link>
            </div>
          ) : (
            <>
              <div className="scrap-prompt-banner">
                <h2 className="mob-book__h">Review &amp; seal your page.</h2>
              </div>
              <AnswerReview
                entry={entry}
                photo={photo}
                onEditQuestion={(question) => setSpread(spreadForQuestion(question))}
                onEditPhoto={() => setSpread(5)}
              />
              <div className="tds-bkp__actions">
                <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(7)}>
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
        <div className="tds-bkp__cover-title-box">
          <h2 className="mob-book__cover-title">Until next time.</h2>
          <p className="tds-bkp__cover-sub">Aarush&apos;s slam book</p>
        </div>
        <button type="button" className="dcf-btn rev-btn-sunny" onClick={() => setSpread(7)}>
          ← Open again
        </button>
      </div>
    );
  };

  const mobileLeaves: BookLeaf[] = Array.from({ length: TOTAL_SPREADS }, (_, pageIndex) => ({
    front: renderMobilePage(pageIndex),
    back:
      pageIndex === TOTAL_SPREADS - 1 ? (
        renderMobilePage(TOTAL_SPREADS)
      ) : (
        <div className="mob-book__turnback" aria-hidden="true" />
      ),
  }));

  return (
    <div className="rev-page rev-sign-page">
      <div className="rev-float-tools">
        <Link className="dcf-btn is-outline rev-float-btn" href="/">
          ← Back
        </Link>
        <div className="rev-float-right">
          {filledCount > 0 && status !== "success" ? (
            <button type="button" className="draft-reset" onClick={startFresh} disabled={status === "submitting"}>
              Start fresh
            </button>
          ) : null}
          <ThemeToggle />
        </div>
      </div>

      <main className="rev-sign-main">
        <h1 className="sr-only">Sign Aarush&apos;s slam book</h1>

        <div className="guest-status" aria-live="polite">
          {settings && !settings.available ? (
            <p className="notice notice--quiet">
              Reverie is not connected to its private cloud book yet. You can flip through and test writing while this tab stays open.
            </p>
          ) : null}
          {settings?.available && !settings.submissions_open ? (
            <p className="notice notice--quiet">New pages are paused for now.</p>
          ) : null}
          {statusMessage ? (
            <p className={`notice${status === "error" ? " notice--error" : " notice--success"}`} role={status === "error" ? "alert" : "status"}>
              {statusMessage}
            </p>
          ) : null}
        </div>

        <section className="rev-book-desk" aria-label="Interactive grunge slam book">
          {isMobile ? (
            <div className="mob-book">
              <PageFlipBook
                leaves={mobileLeaves}
                label="Reverie mobile slam book"
                spread={spread}
                onSpreadChange={setSpread}
                formatStatus={formatMobileBookStatus}
                binding="spiral"
                singlePage
              />
            </div>
          ) : (
            <PageFlipBook
              leaves={leaves}
              label="Reverie grunge slam book"
              spread={spread}
              onSpreadChange={setSpread}
              formatStatus={formatBookStatus}
              binding="spiral"
            />
          )}
        </section>

        <p className="draft-note">
          Unfinished answers stay only in this browser tab until you send.
        </p>
      </main>
    </div>
  );
}
