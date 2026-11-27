"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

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

export function BookExperience() {
  const [isOpen, setIsOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const hasOpened = useRef(false);

  useEffect(() => {
    if (isOpen) {
      closeButtonRef.current?.focus({ preventScroll: true });
      hasOpened.current = true;
    } else if (hasOpened.current) {
      openButtonRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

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
          <p className="eyebrow"><span aria-hidden="true">✳</span> A book to keep close</p>
          <h1 id="home-title">Stories from<br className="desktop-break" /> your favourite people.</h1>
          <p className="intro-description">A personal slam book, passed between you and your friends.</p>
        </div>

        <div className={`book-spread${isOpen ? " is-open" : ""}`}>
          <section className="cover-panel" aria-label="Reverie book cover">
            <span className="cover-panel__edition">A book made of us</span>
            <div className="cover-panel__art">
              <span className="cover-panel__star cover-panel__star--one" aria-hidden="true">✳</span>
              <span className="cover-panel__star cover-panel__star--two" aria-hidden="true">✴</span>
              <DoodleMark className="cover-panel__doodle" />
              <span className="cover-panel__orbit" aria-hidden="true" />
            </div>
            <div className="cover-panel__title-wrap">
              <h2 className="cover-panel__title">Reverie</h2>
              <p className="cover-panel__subtitle">Little things worth remembering</p>
            </div>
            <div className="cover-panel__footer">
              <span>PERSONAL BOOK</span>
              {!isOpen && (
                <Button ref={openButtonRef} className="cover-panel__open" onClick={() => setIsOpen(true)} aria-expanded={false} aria-controls="sample-page">
                  Open the book <span aria-hidden="true">→</span>
                </Button>
              )}
              {isOpen && <span className="cover-panel__inside-note">Made with care, kept with love</span>}
            </div>
            <span className="cover-panel__spine" aria-hidden="true" />
          </section>

          <section className="sample-page" id="sample-page" aria-label="Sample interior page" hidden={!isOpen}>
            <div className="sample-page__topline">
              <span>INSIDE THE BOOK</span>
              <span>PAGE 01</span>
            </div>
            <div className="sample-page__heading">
              <div>
                <p className="sample-page__eyebrow">A little room for you</p>
                <h2>A page for a friend.</h2>
              </div>
              <FlowerDoodle />
            </div>
            <p className="sample-page__copy">Your words will make this book yours. For now, this page is just a peek inside.</p>
            <div className="writing-lines" aria-hidden="true">
              <span /><span /><span /><span />
            </div>
            <div className="sample-page__note">
              <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path d="M16 26S4 19 4 11a6 6 0 0 1 11-3 6 6 0 0 1 12 3c0 8-11 15-11 15Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Some things are better kept between friends.</span>
            </div>
            <div className="sample-page__bottomline">
              <span>REVERIE · PERSONAL BOOK</span>
              <Button ref={closeButtonRef} variant="outline" onClick={() => setIsOpen(false)} aria-expanded={true} aria-controls="sample-page">
                Back to the cover <span aria-hidden="true">←</span>
              </Button>
            </div>
            <span className="sample-page__page-number" aria-hidden="true">01</span>
          </section>
        </div>

        <p className="page-hint" aria-live="polite">
          {isOpen ? "A sample page from inside Reverie." : "Open the cover to see a sample page."}
        </p>
      </section>

      <footer className="site-footer">
        <span>REVERIE</span>
        <span>Made for stories that stay.</span>
        <span className="site-footer__doodle" aria-hidden="true">♡</span>
      </footer>
    </main>
  );
}
