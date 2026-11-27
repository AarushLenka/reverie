import { BookShell } from "@/components/book/book-shell";
import Link from "next/link";

function DoodleMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 224 156" fill="none" aria-hidden="true">
      <path d="M111 34c-8-13-28-10-30 6-2 15 20 31 31 39 10-8 31-23 29-39-2-16-22-20-30-6Z" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m112 14 1-9m-34 11-6-7m70 7 7-7M65 49l-10-3m114 3 10-3M85 96l-5 9m61-9 6 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M35 106c11-13 22 10 32-1 6-7 10-1 13 5m75 6c8-12 18-13 29-4m-126 22h17m83-13h28" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="m39 28 2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Zm143 54 2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" fill="currentColor" />
    </svg>
  );
}

function FlowerDoodle() {
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <path d="M40 27c-10-19-22-6-12 5-19-4-21 13-3 15-14 13 0 25 12 10 4 20 21 16 16-2 17 8 25-7 7-14 12-17-3-25-12-7 1-20-16-21-8-7Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="40" cy="40" r="6" fill="currentColor" />
      <path d="M43 59c-1 8-7 12-14 14m14-8c7-1 12 1 15 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function SamplePage({ title, copy, accent }: { title: string; copy: string; accent: string }) {
  return (
    <div className="sample-page-content">
      <p className="book-right-leaf__eyebrow">{accent}</p>
      <h2 className="book-right-leaf__heading">{title}</h2>
      <p className="book-right-leaf__copy">{copy}</p>
      <div className="book-right-leaf__ruled-lines" aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      <p className="book-right-leaf__note">
        <FlowerDoodle />
        <span>A little space for a story of your own.</span>
      </p>
    </div>
  );
}

export function BookExperience() {
  return (
    <main className="site-shell">
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Reverie home">
          <span className="wordmark__spark" aria-hidden="true">✳</span>
          <span>Reverie</span>
        </a>
        <p className="header-note">A little book between friends</p>
      </header>

      <section className="home-content" id="home" aria-labelledby="home-title">
        <div className="intro-copy">
          <p className="eyebrow">A book to keep close</p>
          <h1 id="home-title">Stories from<br className="desktop-break" /> your favourite people.</h1>
          <p className="intro-description">A personal slam book, passed between you and your friends.</p>
        </div>

        <BookShell coverArt={<DoodleMark className="cover-panel__doodle" />}>
          <SamplePage
            title="A page for a friend."
            accent="A little room for you"
            copy="Your words will make this book yours. For now, this page is just a peek inside."
          />
          <SamplePage
            title="Take your time."
            accent="No rush here"
            copy="The pages turn when you are ready. You can always go back and change a thought."
          />
          <SamplePage
            title="Made to remember."
            accent="Kept close"
            copy="A place for the small stories, old jokes, and days you still talk about."
          />
        </BookShell>

        <nav className="home-actions" aria-label="Reverie links">
          <Link className="button button--ink" href="/sign">Leave a page</Link>
          <Link className="owner-link" href="/owner/sign-in">Owner sign in</Link>
        </nav>
        <p className="page-hint">Open the cover and turn through a few sample pages.</p>
      </section>

      <footer className="site-footer">
        <span>REVERIE</span>
        <span>Made for stories that stay.</span>
        <span className="site-footer__doodle" aria-hidden="true">♡</span>
      </footer>
    </main>
  );
}
