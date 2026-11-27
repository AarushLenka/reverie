"use client";

import Link from "next/link";
import { DoodleCrewHero } from "@/components/doodle/doodle-crew-hero";
import { DoodleIcon, MascotMedallion, SealedBookDoodle } from "@/components/doodle/doodle-marks";
import { questions } from "@/lib/questions";

function SquiggleLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  const isHash = href.startsWith("#");
  const content = (
    <>
      <span>{label}</span>
      <svg className="dcf-squiggle" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength={1} d="M1 5 C10 1 16 7 25 4 S40 1 50 4 S66 7 75 4 S90 1 99 4" />
      </svg>
    </>
  );

  if (isHash) {
    return (
      <a className={`dcf-link ${className}`.trim()} href={href}>
        {content}
      </a>
    );
  }

  return (
    <Link className={`dcf-link ${className}`.trim()} href={href}>
      {content}
    </Link>
  );
}

const PROMPT_NOTES = [
  {
    step: "01",
    tag: "Required",
    title: questions[0].label,
    detail: questions[0].description,
    tilt: "-1.1deg",
    doodle: "star" as const,
  },
  {
    step: "02",
    tag: "Required",
    title: questions[1].label,
    detail: questions[1].description,
    tilt: "0.9deg",
    doodle: "plane" as const,
  },
  {
    step: "03",
    tag: "Required",
    title: questions[2].label,
    detail: questions[2].description,
    tilt: "-0.7deg",
    doodle: "heart" as const,
  },
  {
    step: "04",
    tag: "Optional",
    title: questions[3].label,
    detail: questions[3].description,
    tilt: "1.2deg",
    doodle: "sparkle" as const,
  },
  {
    step: "05",
    tag: "Optional Polaroid",
    title: "Add one photo together.",
    detail: "Resized neatly in your browser before saving privately alongside your page.",
    tilt: "-0.8deg",
    doodle: "sandwich" as const,
  },
];

export function LandingExperience() {
  const scrollToTop = () => {
    const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className="rev-page">
      <header className="rev-nav">
        <div className="rev-nav__inner">
          <Link className="rev-brand" href="/" aria-label="Reverie home">
            <span className="rev-brand__medallion">
              <MascotMedallion size={28} />
            </span>
            <span className="rev-brand__name">Reverie</span>
          </Link>

          <nav className="rev-nav__links" aria-label="Primary">
            <SquiggleLink href="#prompts" label="Inside the book" />
            <SquiggleLink href="#privacy" label="Privacy" />
            <SquiggleLink href="/owner/sign-in" label="Owner shelf" />
            <Link className="dcf-btn is-solid rev-nav__cta" href="/sign">
              <DoodleIcon kind="heart" size={16} />
              <span>Sign the book</span>
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <DoodleCrewHero />

        <section id="prompts" className="rev-prompts" aria-labelledby="prompts-title">
          <div className="rev-prompts__grid">
            <div className="rev-prompts__intro">
              <span className="rev-kicker">Inside the pages</span>
              <h2 id="prompts-title" className="rev-h2">
                Five minutes to write. Years to re-read.
              </h2>
              <p className="rev-prose">
                The slam book opens only when you are ready to leave a page. Inside, each spread gives you space for one honest prompt, with ruled notebook paper, zero timers, and no friend account required.
              </p>

              <div className="rev-callouts">
                <div className="rev-callout">
                  <DoodleIcon kind="bolt" size={20} />
                  <div>
                    <strong>Drafts stay in your tab</strong>
                    <span>Nothing is uploaded or stored until you reach the last spread and press Send.</span>
                  </div>
                </div>
                <div className="rev-callout">
                  <DoodleIcon kind="plane" size={20} />
                  <div>
                    <strong>Flip like real paper</strong>
                    <span>Drag a page edge, click the margins, or use arrow keys to turn through every leaf.</span>
                  </div>
                </div>
              </div>

              <div className="rev-prompts__action">
                <Link className="dcf-btn is-solid" href="/sign">
                  <DoodleIcon kind="flame" />
                  <span>Fill in my page</span>
                </Link>
              </div>
            </div>

            <ol className="rev-notes" aria-label="Slam book prompt preview">
              {PROMPT_NOTES.map((note) => (
                <li
                  key={note.step}
                  className={`rev-note${note.tag.startsWith("Optional") ? " is-optional" : ""}`}
                  style={{ "--tilt": note.tilt } as React.CSSProperties}
                >
                  <span className="rev-note__tape" aria-hidden="true" />
                  <div className="rev-note__top">
                    <span className="rev-note__step">Page {note.step}</span>
                    <span className="rev-note__tag">{note.tag}</span>
                  </div>
                  <div className="rev-note__body">
                    <h3>{note.title}</h3>
                    <p>{note.detail}</p>
                  </div>
                  <span className="rev-note__doodle" aria-hidden="true">
                    <DoodleIcon kind={note.doodle} size={20} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="privacy" className="rev-privacy" aria-labelledby="privacy-title">
          <div className="rev-privacy__inner">
            <div className="rev-privacy__lead">
              <div className="rev-privacy__art">
                <SealedBookDoodle className="rev-privacy__svg" />
              </div>
              <div>
                <span className="rev-kicker rev-kicker--light">Built for one keeper</span>
                <h2 id="privacy-title" className="rev-h2 rev-h2--light">
                  Sealed between you and the owner. Never a public feed.
                </h2>
                <p className="rev-prose rev-prose--light">
                  Reverie is a private keepsake book. There is no gallery wall, no search index of entries, and no social profile to maintain.
                </p>
              </div>
            </div>

            <div className="rev-privacy__rules">
              <article className="rev-rule">
                <span className="rev-rule__badge">01</span>
                <h3>Shareable link, no sign-up</h3>
                <p>Friends open the invite page, turn through the book, and seal their entry without creating an account.</p>
              </article>
              <article className="rev-rule">
                <span className="rev-rule__badge">02</span>
                <h3>Private cloud shelf</h3>
                <p>Saved answers and optional photos live in a restricted database accessible only after owner sign-in.</p>
              </article>
              <article className="rev-rule">
                <span className="rev-rule__badge">03</span>
                <h3>Pause, export, or delete</h3>
                <p>The owner can pause new entries anytime, download a full JSON backup with photos, or permanently erase any page.</p>
              </article>
            </div>

            <div className="rev-privacy__foot">
              <Link className="dcf-btn rev-btn-sunny" href="/sign">
                <DoodleIcon kind="star" />
                <span>Open the slam book now</span>
              </Link>
              <Link className="rev-ink-link" href="/owner/sign-in">
                Owner sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="rev-footer">
        <div className="rev-footer__inner">
          <div className="rev-footer__brand">
            <span className="rev-brand__medallion">
              <MascotMedallion size={26} />
            </span>
            <div>
              <strong>Reverie</strong>
              <span>Made for stories that stay.</span>
            </div>
          </div>

          <nav className="rev-footer__links" aria-label="Footer">
            <SquiggleLink href="/sign" label="Sign the book" />
            <SquiggleLink href="#prompts" label="Prompts" />
            <SquiggleLink href="#privacy" label="Privacy" />
            <SquiggleLink href="/owner/sign-in" label="Owner sign in" />
          </nav>

          <button type="button" className="dcf-totop" onClick={scrollToTop}>
            <span>Back to top</span>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M12 20 C11 14 12.5 9 12 4 M6 10 C8 8 10 6 12 4 C14 6 16 8 18.5 9.5" />
            </svg>
          </button>
        </div>
      </footer>
    </div>
  );
}
