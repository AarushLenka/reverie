"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MascotMedallion } from "@/components/doodle/doodle-marks";

type EntrySummary = {
  id: string;
  name: string;
  questionnaireVersion: number;
  createdAt: string;
  hasPhoto: boolean;
};

type EntryDetail = Omit<EntrySummary, "hasPhoto"> & {
  answers: Record<string, unknown>;
  photo: { mime: string; size: number } | null;
};

type Settings = { submissions_open: boolean; welcome_text: string };
type EntryList = { entries: EntrySummary[]; totalEntries: number; totalPhotos: number };

async function payload<T>(response: Response): Promise<T> {
  const value = await response.json().catch(() => null);
  if (!response.ok) throw new Error(value?.error || "Reverie could not finish that just now.");
  return value as T;
}

function answerText(answers: Record<string, unknown>, key: string) {
  const value = answers[key];
  return typeof value === "string" && value.trim() ? value : "No answer left on this page.";
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

export function OwnerDashboard({ email }: { email: string | null }) {
  const [entries, setEntries] = useState<EntrySummary[]>([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [totalPhotos, setTotalPhotos] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const [selected, setSelected] = useState<EntryDetail | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const listRequest = useRef(0);

  const loadEntries = useCallback(async (search: string) => {
    const requestNumber = ++listRequest.current;
    try {
      const response = await fetch("/api/owner/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ query: search }),
      });
      const result = await payload<EntryList>(response);
      if (requestNumber !== listRequest.current) return;
      setEntries(result.entries);
      setTotalEntries(result.totalEntries);
      setTotalPhotos(result.totalPhotos);
      setSelectedId((current) => (result.entries.some((entry) => entry.id === current) ? current : ""));
      setError("");
    } catch (caught) {
      if (requestNumber !== listRequest.current) return;
      setError(caught instanceof Error ? caught.message : "The book could not be opened.");
    } finally {
      if (requestNumber === listRequest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/owner/settings", { cache: "no-store" })
      .then(payload<Settings>)
      .then((value) => {
        if (active) setSettings(value);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "The book could not be opened.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadEntries(query);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, loadEntries]);

  useEffect(() => {
    if (!selectedId) {
      setSelected(null);
      return;
    }
    let active = true;
    fetch(`/api/owner/entries/${selectedId}`, { cache: "no-store" })
      .then(payload<{ entry: EntryDetail }>)
      .then((result) => {
        if (active) setSelected(result.entry);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : "That page could not be opened.");
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const photoCount = totalPhotos;

  async function toggleSubmissions() {
    if (!settings || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/owner/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ submissions_open: !settings.submissions_open }),
      });
      await payload(response);
      setSettings({ ...settings, submissions_open: !settings.submissions_open });
      setMessage(!settings.submissions_open ? "New pages are open." : "New pages are paused.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That setting could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteSelected() {
    if (!selected || busy || !window.confirm(`Delete ${selected.name}’s page and its photo? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/owner/entries?id=${encodeURIComponent(selected.id)}`, { method: "DELETE", cache: "no-store" });
      await payload(response);
      setSelected(null);
      setSelectedId("");
      setMessage("The page and its photo have been deleted.");
      await loadEntries(query);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That page could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      const response = await fetch("/api/owner/logout", { method: "POST", cache: "no-store" });
      await payload(response);
      window.location.assign("/");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-out could not be completed.");
      setBusy(false);
    }
  }

  async function copyInviteLink() {
    const invite = new URL("/sign", window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(invite);
      setMessage("Your invite link is ready to share.");
      setError("");
    } catch {
      setMessage(invite);
    }
  }

  return (
    <div className="rev-page owner-shell">
      <header className="rev-nav">
        <div className="rev-nav__inner">
          <Link className="rev-brand" href="/" aria-label="Reverie home">
            <span className="rev-brand__medallion">
              <MascotMedallion size={28} />
            </span>
            <span className="rev-brand__name">Reverie</span>
          </Link>
          <div className="owner-header__actions">
            <span className="owner-email-pill">{email || "Book keeper"}</span>
            <Button variant="outline" onClick={signOut} disabled={busy}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="owner-content" aria-labelledby="owner-title">
        <div className="owner-heading-row">
          <div>
            <span className="rev-kicker">Your private shelf</span>
            <h1 id="owner-title">The pages they left.</h1>
            <p className="owner-lede">A quiet place for the stories and keepsakes your friends wrote for you.</p>
          </div>
          <div className="owner-heading-actions">
            <Button variant="outline" onClick={copyInviteLink}>
              Copy invite link
            </Button>
            <a className="button button--outline owner-export" href="/api/owner/export">
              Download backup
            </a>
          </div>
        </div>

        <div className="owner-summary" aria-label="Book summary">
          <div>
            <strong>{totalEntries}</strong>
            <span>{totalEntries === 1 ? "page in your book" : "pages in your book"}</span>
          </div>
          <div>
            <strong>{photoCount}</strong>
            <span>{photoCount === 1 ? "keepsake photo" : "keepsake photos"}</span>
          </div>
          <div className="owner-availability">
            <div>
              <strong>{settings ? (settings.submissions_open ? "Open" : "Paused") : "Loading"}</strong>
              <span>new pages</span>
            </div>
            <Button
              variant={settings?.submissions_open ? "outline" : "ink"}
              onClick={toggleSubmissions}
              disabled={!settings || busy}
              aria-pressed={settings?.submissions_open ?? false}
            >
              {settings ? (settings.submissions_open ? "Pause submissions" : "Open submissions") : "Checking settings"}
            </Button>
          </div>
        </div>

        <div className="owner-flash" aria-live="polite">
          {error ? (
            <p className="notice notice--error" role="alert">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="notice notice--success" role="status">
              {message}
            </p>
          ) : null}
        </div>

        <div className="owner-workspace">
          <section className="entry-list-panel" aria-labelledby="entry-list-title">
            <div className="entry-list-heading">
              <div>
                <p className="owner-panel-kicker">Kept close</p>
                <h2 id="entry-list-title">Your book</h2>
              </div>
              <label className="sr-only" htmlFor="entry-search">
                Search names and answers
              </label>
              <input
                id="entry-search"
                className="guest-field owner-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder="Search pages"
              />
            </div>

            {loading ? <p className="owner-empty">Opening the book…</p> : null}
            {!loading && entries.length === 0 ? (
              <div className="owner-empty">
                <span className="owner-empty__doodle" aria-hidden="true">
                  ♡
                </span>
                <h3>{query ? "No pages found." : "Your first page is waiting."}</h3>
                <p>{query ? "Try another name or phrase." : "Share your private invite link when you’re ready."}</p>
              </div>
            ) : null}
            <ul className="entry-list">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <button
                    className={`entry-row${selectedId === entry.id ? " is-selected" : ""}`}
                    type="button"
                    onClick={() => {
                      setSelectedId(entry.id);
                      setMessage("");
                    }}
                    aria-current={selectedId === entry.id ? "true" : undefined}
                  >
                    <span className="entry-row__mark" aria-hidden="true">
                      {entry.name.trim().slice(0, 1).toUpperCase() || "♡"}
                    </span>
                    <span className="entry-row__copy">
                      <strong>{entry.name}</strong>
                      <span>{dateLabel(entry.createdAt)}</span>
                    </span>
                    {entry.hasPhoto ? (
                      <span className="entry-row__photo" aria-label="Has photo">
                        ✿
                      </span>
                    ) : null}
                    <span className="entry-row__arrow" aria-hidden="true">
                      ↗
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="entry-detail-panel" aria-live="polite" aria-label="Selected page">
            {!selectedId ? (
              <div className="owner-detail-empty">
                <span aria-hidden="true">✳</span>
                <p>Choose a page to read it here.</p>
              </div>
            ) : !selected ? (
              <p className="owner-detail-empty">Opening this page…</p>
            ) : (
              <>
                <div className="entry-detail-heading">
                  <div>
                    <p className="owner-panel-kicker">
                      A page from {dateLabel(selected.createdAt)} · question set {selected.questionnaireVersion}
                    </p>
                    <h2 id="entry-detail-title">{selected.name}</h2>
                  </div>
                  <Button variant="outline" onClick={deleteSelected} disabled={busy}>
                    Delete page
                  </Button>
                </div>
                <dl className="entry-answers">
                  <div>
                    <dt>How did our paths cross?</dt>
                    <dd>{answerText(selected.answers, "how_we_met")}</dd>
                  </div>
                  <div>
                    <dt>What’s a favourite memory we share?</dt>
                    <dd>{answerText(selected.answers, "favourite_memory")}</dd>
                  </div>
                  {typeof selected.answers.unsaid_note === "string" && selected.answers.unsaid_note.trim() ? (
                    <div>
                      <dt>Anything left unsaid?</dt>
                      <dd>{selected.answers.unsaid_note}</dd>
                    </div>
                  ) : null}
                </dl>
                {selected.photo ? (
                  <figure className="entry-photo">
                    <img src={`/api/owner/media/${selected.id}`} alt={`Photo added by ${selected.name}`} referrerPolicy="no-referrer" />
                    <figcaption>One photo · {Math.ceil(selected.photo.size / 1024)} KB</figcaption>
                  </figure>
                ) : null}
              </>
            )}
          </section>
        </div>
      </main>

      <footer className="rev-footer">
        <div className="rev-footer__inner">
          <Link href="/" className="dcf-link">
            <span>Back to Reverie</span>
          </Link>
          <span className="owner-footer-note">Only you can read these pages.</span>
        </div>
      </footer>
    </div>
  );
}
