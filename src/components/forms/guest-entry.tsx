"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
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
  type AnswerKey,
  type GuestEntry as GuestEntryData,
  type Question,
} from "@/lib/questions";

const TOTAL_SPREADS = 7;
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
  { label: "YOU", topPercent: 14, rotateDeg: -2, color: "marigold", targetSpread: 1 },
  { label: "MET", topPercent: 27, rotateDeg: 2.2, color: "orange", targetSpread: 2 },
  { label: "VAULT", topPercent: 40, rotateDeg: -1.5, color: "cream", targetSpread: 3 },
  { label: "NOTE", topPercent: 53, rotateDeg: 2, color: "sage", targetSpread: 4 },
  { label: "SNAP", topPercent: 66, rotateDeg: -2.2, color: "rose", targetSpread: 5 },
  { label: "SEAL", topPercent: 79, rotateDeg: 1.5, color: "marigold", targetSpread: 6 },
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

    throw new Error("This image could not be compressed small enough. Try another photo.");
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
      <div className="scrap-prompt-banner">
        <span className="scrap-tape scrap-tape--tr scrap-tape--kraft" aria-hidden="true" />
        <h2 className="tds-bkp__h tds-bkp__h--sm">{question.label}</h2>
      </div>
      <p id={descriptionId} className="tds-bkp__p">
        {question.description}
      </p>

      <label className="tds-bkp__label" htmlFor={id}>
        <span>{question.key === "name" ? "Your name" : "Your answer"}</span>
        {!question.required ? <span>optional</span> : null}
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
          <span>Next →</span>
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
        ? "Tell Aarush your name."
        : "Leave a little answer here before flipping."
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
    const nextErrors: Record<string, string> = {};
    if (!entry.name.trim()) nextErrors.name = "Tell Aarush your name.";
    if (!entry.answers.how_we_met.trim()) nextErrors.how_we_met = "Leave a little answer here.";
    if (!entry.answers.favourite_memory.trim()) nextErrors.favourite_memory = "Leave a little answer here.";
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      setStatus("error");
      setStatusMessage("Fill in the blank pages before sealing yours.");
      const firstMissing = nextErrors.name ? 1 : nextErrors.how_we_met ? 2 : 3;
      setSpread(firstMissing);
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
    if (s === 7) return "Back cover";
    return `Spread ${s} of 6`;
  };

  const leaves: BookLeaf[] = [
    {
      front: (
        <ScrapFace paper="cover" holesSide="left" cover>
          <span className="scrap-tape scrap-tape--tr scrap-tape--orange" aria-hidden="true" />
          <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
          <span className="tds-bkp__cover-top">Aarush&apos;s slam book</span>

          <div className="tds-bkp__cover-title-box">
            <span className="scrap-tape scrap-tape--tl" aria-hidden="true" />
            <h2 className="tds-bkp__cover-title">REVERIE</h2>
            <p className="tds-bkp__cover-sub">doodles, stories &amp; keepsakes</p>
          </div>

          <div className="tds-bkp__cover-doodles">
            <span className="tds-bkp__cover-sticker" aria-hidden="true">
              <DoodleIcon kind="bolt" size={24} />
            </span>
            <span className="tds-bkp__emblem" aria-hidden="true">
              <MascotMedallion size={56} />
            </span>
            <span className="tds-bkp__cover-sticker tds-bkp__cover-sticker--alt" aria-hidden="true">
              <DoodleIcon kind="heart" size={22} />
            </span>
          </div>

          <span className="scrap-note-corner">no logins · just write!</span>

          <div className="tds-bkp__cover-foot">
            <span>Tap or drag page</span>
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
          <PromptPageContent
            question={questions[0]}
            value={entry.name}
            error={errors.name}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={(value) => updateEntry("name", value)}
            onNext={() => nextFrom(1)}
          />
        </ScrapFace>
      ),
      back: (
        <LeftDoodleNote
          doodle="plane"
          heading="Where it all started."
          hint="Five years ago, last week, or by pure accident. Write the origin story."
          paper="grid"
          cardRotate={-1.6}
          badge="origin!"
          tab={EDGE_TABS[0]}
          onTabClick={setSpread}
          onPrev={() => prevFrom(2)}
        />
      ),
    },
    {
      front: (
        <ScrapFace paper="dots" holesSide="left" tab={EDGE_TABS[1]} tabSide="right" onTabClick={setSpread}>
          <PromptPageContent
            question={questions[1]}
            value={entry.answers.how_we_met}
            error={errors.how_we_met}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={(value) => updateEntry("how_we_met", value)}
            onNext={() => nextFrom(2)}
          />
        </ScrapFace>
      ),
      back: (
        <LeftDoodleNote
          doodle="star"
          heading="One for the vault."
          hint="Late-night snacks, chaotic trips, inside jokes. The small details age best."
          paper="ruled"
          cardRotate={1.5}
          badge="core mem"
          tab={EDGE_TABS[1]}
          onTabClick={setSpread}
          onPrev={() => prevFrom(3)}
        />
      ),
    },
    {
      front: (
        <ScrapFace paper="grid" holesSide="left" tab={EDGE_TABS[2]} tabSide="right" onTabClick={setSpread}>
          <PromptPageContent
            question={questions[2]}
            value={entry.answers.favourite_memory}
            error={errors.favourite_memory}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={(value) => updateEntry("favourite_memory", value)}
            onNext={() => nextFrom(3)}
          />
        </ScrapFace>
      ),
      back: (
        <LeftDoodleNote
          doodle="sparkle"
          heading="Margin doodles."
          hint="Zero pressure on this one. Leave a note, a roast, or flip straight ahead."
          paper="kraft"
          cardRotate={-1.8}
          badge="no rush"
          tab={EDGE_TABS[2]}
          onTabClick={setSpread}
          onPrev={() => prevFrom(4)}
        />
      ),
    },
    {
      front: (
        <ScrapFace paper="ruled" holesSide="left" tab={EDGE_TABS[3]} tabSide="right" onTabClick={setSpread}>
          <PromptPageContent
            question={questions[3]}
            value={entry.answers.unsaid_note}
            error={errors.unsaid_note}
            disabled={status === "submitting" || status === "success"}
            idPrefix="desk"
            onChange={(value) => updateEntry("unsaid_note", value)}
            onNext={() => nextFrom(4)}
          />
        </ScrapFace>
      ),
      back: (
        <ScrapFace paper="dots" holesSide="right" tab={EDGE_TABS[3]} tabSide="left" onTabClick={setSpread}>
          <div className="tds-bkp__aside">
            <div className={`tds-bkp__polaroid${photoPreview ? " has-photo" : ""}`}>
              <span className="scrap-tape scrap-tape--tl scrap-tape--orange" aria-hidden="true" />
              <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
              <span className="tds-bkp__tape" aria-hidden="true" />
              {photoPreview ? (
                <img src={photoPreview} alt="Preview of your selected photo" />
              ) : (
                <div className="tds-bkp__polaroid-empty">
                  <DoodleIcon kind="heart" size={28} />
                  <span>Tape a photo here</span>
                </div>
              )}
              <p>{photo ? `${Math.ceil(photo.size / 1024)} KB · ready` : "optional Polaroid"}</p>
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
            <p className="tds-bkp__p">Pick any photo — it&apos;s compressed automatically under 2 MB to save space.</p>

            <label className="tds-bkp__label" htmlFor="desk-entry-photo">
              <span>Pick an image</span>
              <span>optional</span>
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
              <p className="tds-bkp__notice">Compressing photo to fit neatly in the book…</p>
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
                <span>{photoBusy ? "Compressing…" : "Review page →"}</span>
              </button>
            </div>
          </div>
        </ScrapFace>
      ),
      back: (
        <ScrapFace paper="grid" holesSide="right" tab={EDGE_TABS[4]} tabSide="left" onTabClick={setSpread}>
          <div className="tds-bkp__form-zone tds-bkp__review-wrap" data-no-flip>
            <div className="scrap-clip-card" style={{ marginTop: "calc(4 * var(--u))", transform: "rotate(1.1deg)" }}>
              <PaperClipMark className="scrap-clip-svg" />
              <h3 className="tds-bkp__h tds-bkp__h--sm">Your page, as kept.</h3>
            </div>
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
                <dd>{photo ? `✓ Photo attached (${Math.ceil(photo.size / 1024)} KB)` : "No photo added"}</dd>
              </div>
            </dl>
            <div className="tds-bkp__page-nav">
              <button type="button" className="tds-bkp__mini-btn" onClick={() => prevFrom(6)}>
                ← Back
              </button>
            </div>
          </div>
        </ScrapFace>
      ),
    },
    {
      front: (
        <ScrapFace paper="dots" holesSide="left" tab={EDGE_TABS[5]} tabSide="right" onTabClick={setSpread}>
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
                  <button type="button" className="tds-bkp__next-btn" onClick={() => setSpread(7)}>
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
                    A couple of pages are still blank. Click Edit on the left page to finish them.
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
        </ScrapFace>
      ),
    },
  ];

  const renderMobileSpiral = () => (
    <div className="mob-book__spiral" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="mob-book__coil" />
      ))}
    </div>
  );

  const renderMobilePage = () => {
    if (spread === 0) {
      return (
        <div className="mob-book__cover">
          {renderMobileSpiral()}
          <span className="scrap-tape scrap-tape--tr scrap-tape--orange" aria-hidden="true" />
          <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
          <span className="tds-bkp__cover-top">Aarush&apos;s slam book</span>
          <div className="tds-bkp__cover-title-box">
            <h2 className="mob-book__cover-title">REVERIE</h2>
            <p className="tds-bkp__cover-sub">doodles, stories &amp; keepsakes</p>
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
          {renderMobileSpiral()}
          <span className="scrap-tape scrap-tape--tr scrap-tape--orange" aria-hidden="true" />
          <span className="scrap-tape scrap-tape--br" aria-hidden="true" />
          <span className="mob-book__tab">{EDGE_TABS[spread - 1].label}</span>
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
          {renderMobileSpiral()}
          <span className="scrap-tape scrap-tape--tr" aria-hidden="true" />
          <span className="mob-book__tab">{EDGE_TABS[4].label}</span>
          <div className="scrap-prompt-banner">
            <h2 className="mob-book__h">Add one photo together.</h2>
          </div>
          <p className="mob-book__p">Optional. Pick any photo — compressed automatically under 2 MB.</p>
          <label className="tds-bkp__label" htmlFor="mob-entry-photo">
            <span>Pick an image</span>
            <span>optional</span>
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
            <p className="tds-bkp__notice">Compressing photo to fit neatly in the book…</p>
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
              <span>{photoBusy ? "Compressing…" : "Review page →"}</span>
            </button>
          </div>
        </div>
      );
    }

    if (spread === 6) {
      return (
        <div className="mob-book__sheet">
          {renderMobileSpiral()}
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
              <dl className="tds-bkp__review">
                <div>
                  <dt>
                    Name <button type="button" onClick={() => setSpread(1)}>Edit</button>
                  </dt>
                  <dd>{entry.name || "Not filled in yet"}</dd>
                </div>
                <div>
                  <dt>
                    How you met <button type="button" onClick={() => setSpread(2)}>Edit</button>
                  </dt>
                  <dd>{entry.answers.how_we_met || "Not filled in yet"}</dd>
                </div>
                <div>
                  <dt>
                    Favourite memory <button type="button" onClick={() => setSpread(3)}>Edit</button>
                  </dt>
                  <dd>{entry.answers.favourite_memory || "Not filled in yet"}</dd>
                </div>
                {entry.answers.unsaid_note.trim() ? (
                  <div>
                    <dt>
                      Anything left unsaid <button type="button" onClick={() => setSpread(4)}>Edit</button>
                    </dt>
                    <dd>{entry.answers.unsaid_note}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>
                    Photo <button type="button" onClick={() => setSpread(5)}>Edit</button>
                  </dt>
                  <dd>{photo ? `✓ Photo attached (${Math.ceil(photo.size / 1024)} KB)` : "No photo added"}</dd>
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
        {renderMobileSpiral()}
        <span className="tds-bkp__cover-top">Reverie</span>
        <div className="tds-bkp__cover-title-box">
          <h2 className="mob-book__cover-title">Until next time.</h2>
          <p className="tds-bkp__cover-sub">Aarush&apos;s slam book</p>
        </div>
        <button type="button" className="dcf-btn rev-btn-sunny" onClick={() => setSpread(6)}>
          ← Open again
        </button>
      </div>
    );
  };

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
            <div className="mob-book">{renderMobilePage()}</div>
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
