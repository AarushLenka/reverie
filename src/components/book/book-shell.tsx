"use client";

import { Children, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type BookShellProps = {
  children: ReactNode[];
  coverArt: ReactNode;
  label?: string;
  onContinue?: (currentPage: number) => boolean;
  onFinalAction?: () => void | Promise<void>;
  finalActionLabel?: string;
  finalActionDisabled?: boolean;
  finalActionPendingLabel?: string;
  isFinalActionPending?: boolean;
  navigationDisabled?: boolean;
};

export function BookShell({
  children,
  coverArt,
  label = "Reverie book",
  onContinue,
  onFinalAction,
  finalActionLabel = "Close",
  finalActionDisabled = false,
  finalActionPendingLabel = "Saving…",
  isFinalActionPending = false,
  navigationDisabled = false,
}: BookShellProps) {
  const pages = Children.toArray(children);
  const [page, setPage] = useState<number | null>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const pageRef = useRef<HTMLElement>(null);
  const hasInteracted = useRef(false);

  useEffect(() => {
    if (!hasInteracted.current) return;
    if (page === null) {
      openButtonRef.current?.focus({ preventScroll: true });
    } else {
      pageRef.current?.focus({ preventScroll: true });
    }
  }, [page]);

  function goToPage(next: number | null) {
    hasInteracted.current = true;
    setPage(next);
  }

  function advance() {
    if (navigationDisabled) return;
    if (page === null) {
      goToPage(0);
    } else if (page === pages.length - 1) {
      if (onFinalAction) void onFinalAction();
      else goToPage(null);
    } else if (!onContinue || onContinue(page)) {
      goToPage(page + 1);
    }
  }

  function onBookKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (navigationDisabled) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, textarea, select, [contenteditable='true']")) return;

    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (!(page === pages.length - 1 && onFinalAction)) advance();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPage(page === null || page === 0 ? null : page - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goToPage(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goToPage(pages.length - 1);
    }
  }

  const isOpen = page !== null;

  return (
    <div
      className={`book-spread${isOpen ? " is-open" : ""}`}
      role="group"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onBookKeyDown}
    >
      {!isOpen ? (
        <section className="cover-panel" aria-label="Reverie book cover">
          <span className="cover-panel__edition">A book made of us</span>
          <div className="cover-panel__art">{coverArt}</div>
          <div className="cover-panel__title-wrap">
            <h2 className="cover-panel__title">Reverie</h2>
            <p className="cover-panel__subtitle">Little things worth remembering</p>
          </div>
          <div className="cover-panel__footer">
            <span>PERSONAL BOOK</span>
            <Button
              ref={openButtonRef}
              className="cover-panel__open"
              onClick={() => goToPage(0)}
              aria-expanded={false}
              aria-controls="book-page"
            >
              Open the book
            </Button>
          </div>
          <span className="cover-panel__spine" aria-hidden="true" />
        </section>
      ) : (
        <div className="book-open">
          <aside className="book-left-leaf" aria-label="Inside cover">
            <p className="book-left-leaf__kicker">A book made of us</p>
            <div className="book-left-leaf__art" aria-hidden="true">{coverArt}</div>
            <div className="book-left-leaf__note">
              <p>Stories from your favourite people.</p>
              <span>REVERIE · PERSONAL BOOK</span>
            </div>
            <span className="book-left-leaf__page-number" aria-hidden="true">✳</span>
          </aside>
          <section
            key={page}
            ref={pageRef}
            id="book-page"
            className="book-right-leaf"
            role="group"
            aria-label={`Page ${page + 1} of ${pages.length}`}
            tabIndex={-1}
          >
            <div className="book-right-leaf__topline">
              <span>INSIDE THE BOOK</span>
              <span>PAGE {String(page + 1).padStart(2, "0")}</span>
            </div>
            <div className="book-right-leaf__content">{pages[page]}</div>
            <span className="book-right-leaf__page-number" aria-hidden="true">{String(page + 1).padStart(2, "0")}</span>
          </section>
          <span className="book-open__spine" aria-hidden="true" />
        </div>
      )}

      {isOpen && (
        <nav className="book-controls" aria-label="Book pages">
          <Button
            variant="outline"
            className="book-controls__button"
            onClick={() => goToPage(page === 0 ? null : page - 1)}
            disabled={navigationDisabled}
            aria-label={page === 0 ? "Back to cover" : "Previous page"}
          >
            Back
          </Button>
          <div className="book-progress" aria-live="polite">
            <span className="book-progress__label">Page {page + 1} of {pages.length}</span>
            <progress value={page + 1} max={pages.length} aria-label="Book progress" />
          </div>
          <Button
            variant="ink"
            className="book-controls__button"
            onClick={advance}
            disabled={navigationDisabled || (page === pages.length - 1 && finalActionDisabled)}
            aria-label={page === pages.length - 1 ? finalActionLabel : "Next page"}
          >
            {page === pages.length - 1
              ? (isFinalActionPending ? finalActionPendingLabel : finalActionLabel)
              : "Continue"}
          </Button>
        </nav>
      )}
    </div>
  );
}
