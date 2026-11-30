"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import "./page-flip-book.css";

export type BookLeaf = { front: ReactNode; back: ReactNode };

export type PageFlipBookProps = {
  /** Leaf 0's front is the front cover; the last leaf's back is the back cover. */
  leaves: BookLeaf[];
  /** Accessible name for the book. */
  label?: string;
  /** Optional: drive the book from outside. 0 = shut at the front, leaves.length = shut at the back. */
  spread?: number;
  onSpreadChange?: (spread: number) => void;
  /** Optional custom status text for the current spread. */
  formatStatus?: (spread: number, totalLeaves: number) => string;
  /** Optional spine binding style. */
  binding?: "spiral" | "none";
  /** Show one page at a time while keeping the same leaf-turn interaction. */
  singlePage?: boolean;
  className?: string;
};

const TURN_MS = 950;
const STAGGER_MS = 110;
const SPIRAL_COIL_COUNT = 12;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Tween = { from: number; to: number; t0: number; ms: number };
type Drag = { id: number; x0: number; side: 1 | -1; leaf: number; half: number; moved: boolean };

export function PageFlipBook({
  leaves,
  label = "Booklet",
  spread: wanted,
  onSpreadChange,
  formatStatus,
  binding = "spiral",
  singlePage = false,
  className = "",
}: PageFlipBookProps) {
  const n = leaves.length;
  const initialSpread = wanted !== undefined ? clamp(Math.round(wanted), 0, n) : 0;
  const [spread, setSpread] = useState(initialSpread);
  const stage = useRef<HTMLDivElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const leafEls = useRef<(HTMLDivElement | null)[]>([]);
  const frontFaceEls = useRef<(HTMLDivElement | null)[]>([]);
  const backFaceEls = useRef<(HTMLDivElement | null)[]>([]);
  const prog = useRef<number[]>([]); // per leaf: 0 = flat on the right, 1 = flat on the left
  const tweens = useRef<(Tween | null)[]>([]);
  const raf = useRef(0);
  const at = useRef(initialSpread); // the spread we are heading for
  const drag = useRef<Drag | null>(null);
  const still = useRef(false); // reduce motion
  const onChange = useRef(onSpreadChange);
  const loop = useRef<(now: number) => void>(() => {});

  useEffect(() => {
    onChange.current = onSpreadChange;
  });

  const paint = useCallback(() => {
    const P = prog.current;
    for (let i = 0; i < n; i++) {
      const el = leafEls.current[i];
      if (!el) continue;
      const v = P[i] ?? 0;
      const s = Math.sin(Math.PI * v);
      const z = (v < 0.5 ? n - i : i) * 0.8 + (still.current ? 0 : s * 28);
      el.style.transform = `translateZ(${z.toFixed(2)}px) rotateY(${(-180 * v).toFixed(2)}deg)`;
      el.style.setProperty("--tds-bk-s", s.toFixed(3));

      // Explicitly hide whichever side faces away from the viewer so nested
      // 3D-transformed cutouts/tape/stickers never bleed through backwards.
      const showFront = v < 0.5;
      const frontEl = frontFaceEls.current[i];
      const backEl = backFaceEls.current[i];
      if (frontEl) frontEl.style.visibility = showFront ? "visible" : "hidden";
      if (backEl) backEl.style.visibility = showFront ? "hidden" : "visible";
    }
    // A shut book keeps its one visible page centred.
    const first = P[0] ?? 0;
    const last = P[n - 1] ?? 0;
    const x = singlePage
      ? -50 + 50 * last
      : -25 * (1 - ease(clamp(first / 0.55))) + 25 * ease(clamp((last - 0.45) / 0.55));
    if (book.current) book.current.style.transform = `translateX(${x.toFixed(2)}%) rotateX(6deg)`;
  }, [n, singlePage]);

  const tick = useCallback(
    (now: number) => {
      let live = false;
      tweens.current.forEach((tw, i) => {
        if (!tw) return;
        const k = (now - tw.t0) / tw.ms;
        if (k >= 1) {
          prog.current[i] = tw.to;
          tweens.current[i] = null;
          return;
        }
        live = true;
        if (k > 0) prog.current[i] = tw.from + (tw.to - tw.from) * ease(k);
      });
      paint();
      raf.current = live ? requestAnimationFrame(loop.current) : 0;
    },
    [paint],
  );

  useEffect(() => {
    loop.current = tick;
  }, [tick]);

  const goTo = useCallback(
    (to: number) => {
      const target = clamp(Math.round(to), 0, n);
      const from = at.current;
      at.current = target;
      setSpread(target);
      if (target !== from) onChange.current?.(target);
      const now = performance.now();
      const keys = [...Array(n).keys()];
      let k = 0;
      for (const i of target > from ? keys : keys.reverse()) {
        const goal = i < target ? 1 : 0;
        const cur = prog.current[i] ?? 0;
        if (cur === goal && !tweens.current[i]) continue;
        if (still.current) {
          prog.current[i] = goal;
          tweens.current[i] = null;
          continue;
        }
        tweens.current[i] = { from: cur, to: goal, t0: now + k * STAGGER_MS, ms: TURN_MS * Math.max(0.4, Math.abs(goal - cur)) };
        k++;
      }
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(tick);
    },
    [n, tick],
  );

  useEffect(() => {
    still.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    prog.current = Array.from({ length: n }, (_, i) => (i < at.current ? 1 : 0));
    tweens.current = [];
    paint();
    return () => cancelAnimationFrame(raf.current);
  }, [n, paint]);

  useEffect(() => {
    if (!singlePage || !stage.current || typeof ResizeObserver === "undefined") return;
    const activeFace = spread < n ? frontFaceEls.current[spread] : backFaceEls.current[n - 1];
    const content = activeFace?.firstElementChild;
    if (!(content instanceof HTMLElement)) return;

    const fitStage = () => {
      const height = Math.max(520, content.scrollHeight);
      stage.current?.style.setProperty("height", `${Math.ceil(height)}px`);
    };
    const observer = new ResizeObserver(fitStage);
    observer.observe(content);
    fitStage();
    return () => observer.disconnect();
  }, [n, singlePage, spread]);

  useEffect(() => {
    if (wanted !== undefined && wanted !== at.current) goTo(wanted);
  }, [wanted, goTo]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a, button, input, textarea, select, label, [data-no-flip]")) return;
    const r = book.current!.getBoundingClientRect();
    const cur = at.current;
    let side: 1 | -1 = e.clientX > r.left + r.width * (singlePage ? 0.75 : 0.5) ? 1 : -1;
    if (cur === 0) side = 1;
    else if (cur === n) side = -1;
    drag.current = { id: e.pointerId, x0: e.clientX, side, leaf: side === 1 ? cur : cur - 1, half: r.width / 2, moved: false };
    stage.current!.setPointerCapture(e.pointerId);
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      stage.current!.classList.add("is-drag");
      tweens.current[d.leaf] = null;
    }
    prog.current[d.leaf] = d.side === 1 ? clamp(-dx / (d.half * 1.1)) : clamp(1 - dx / (d.half * 1.1));
    paint();
  };

  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    stage.current!.classList.remove("is-drag");
    if (!d.moved) return goTo(at.current + d.side);
    const v = prog.current[d.leaf];
    goTo(d.side === 1 ? (v > 0.3 ? at.current + 1 : at.current) : v < 0.7 ? at.current - 1 : at.current);
  };

  const cancel = () => {
    if (!drag.current) return;
    drag.current = null;
    stage.current!.classList.remove("is-drag");
    goTo(at.current);
  };

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable='true']")) return;
    if (e.key === "ArrowRight") goTo(at.current + 1);
    else if (e.key === "ArrowLeft") goTo(at.current - 1);
    else if (e.key === "Home") goTo(0);
    else if (e.key === "End") goTo(n);
    else return;
    e.preventDefault();
  };

  const status = formatStatus
    ? formatStatus(spread, n)
    : spread === 0
      ? "Cover"
      : spread === n
        ? "Back cover"
        : `Pages ${2 * spread}–${2 * spread + 1}`;

  return (
    <div
      className={`tds-bk${binding === "spiral" ? " tds-bk--spiral" : ""}${singlePage ? " tds-bk--single-page" : ""}${className ? ` ${className}` : ""}`}
      role="group"
      aria-roledescription="book"
      aria-label={label}
      tabIndex={0}
      onKeyDown={key}
    >
      <div ref={stage} className="tds-bk__stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
        <div
          ref={book}
          className="tds-bk__book"
          style={{ transform: `translateX(${singlePage ? "-50%" : "-25%"}) rotateX(6deg)` }}
        >
          <div className="tds-bk__shadow" aria-hidden="true" />
          {leaves.map((leaf, i) => (
            <div
              key={i}
              ref={(el) => {
                leafEls.current[i] = el;
              }}
              className="tds-bk__leaf"
              style={{ transform: `translateZ(${((n - i) * 0.8).toFixed(1)}px)` }}
            >
              <div
                ref={(el) => {
                  frontFaceEls.current[i] = el;
                }}
                className="tds-bk__face tds-bk__face--front"
                style={{ visibility: i >= initialSpread ? "visible" : "hidden" }}
                inert={spread !== i}
              >
                {leaf.front}
              </div>
              <div
                ref={(el) => {
                  backFaceEls.current[i] = el;
                }}
                className="tds-bk__face tds-bk__face--back"
                style={{ visibility: i < initialSpread ? "visible" : "hidden" }}
                inert={spread !== i + 1}
              >
                {leaf.back}
              </div>
            </div>
          ))}
          {binding === "spiral" ? (
            <div className="tds-bk__spiral" aria-hidden="true">
              {Array.from({ length: SPIRAL_COIL_COUNT }, (_, idx) => (
                <span key={idx} className="tds-bk__coil" />
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="tds-bk__bar">
        <button type="button" className="tds-bk__btn" onClick={() => goTo(spread - 1)} disabled={spread === 0} aria-label="Previous page">
          ←
        </button>
        <span className="tds-bk__status" aria-live="polite">
          {status}
        </span>
        <button type="button" className="tds-bk__btn" onClick={() => goTo(spread + 1)} disabled={spread === n} aria-label="Next page">
          →
        </button>
      </div>
    </div>
  );
}
