import type { CSSProperties } from "react";

export type DoodleKind = "flame" | "sandwich" | "star" | "heart" | "bolt" | "sparkle" | "spiral" | "plane";

const ACCENT = {
  flame: "#ff7a1a",
  flameCore: "#ffd23f",
  gold: "#ffd23f",
  heart: "#ff5c7a",
  bread: "#f2c48d",
  leaf: "#5fb247",
};

/** Each doodle lives in a 32-unit box centred on (0, 0). */
export function DoodleGlyph({ kind }: { kind: DoodleKind }) {
  switch (kind) {
    case "flame":
      return (
        <>
          <path fill={ACCENT.flame} d="M0 14 C-9 14 -12 6 -10 0 C-8 -5 -4 -6 -4 -12 C1 -9 3 -5 2 -1 C4 -3 5 -6 5 -8 C10 -3 11 4 8 9 C6 12 3 14 0 14 Z" />
          <path fill={ACCENT.flameCore} d="M0 11.5 C-4 11.5 -6 8 -5 5 C-4 2 -1 1 -1 -3 C2 -1 4 3 3 6 C4 5 5 4 5 3 C7 6 5 11.5 0 11.5 Z" />
        </>
      );
    case "sandwich":
      return (
        <>
          <path fill={ACCENT.bread} d="M-13 5 L13 5 L12.5 9.5 C4 11 -4 11 -12.5 9.5 Z" />
          <path fill={ACCENT.gold} d="M-12 2 L12 2 L11 5 L5 5 L3 9 L1 5 L-12 5 Z" />
          <path fill="none" stroke={ACCENT.leaf} strokeWidth="2.6" d="M-13 1 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0" />
          <path fill={ACCENT.bread} d="M-13 -1 C-14 -8 -10 -11 -6 -10 C-3 -13.5 3 -13.5 6 -10 C10 -11 14 -8 13 -1 Z" />
          <path fill="none" strokeWidth="1.2" d="M-6 -6 l1.5 -1 M0 -8 l1.5 -1 M6 -6 l1.5 -1" />
        </>
      );
    case "star":
      return <path fill={ACCENT.gold} d="M0 -13 L3.6 -4.4 L13 -4 L5.8 2.2 L8.2 12 L0 6.6 L-8.2 12 L-5.8 2.2 L-13 -4 L-3.6 -4.4 Z" />;
    case "heart":
      return <path fill={ACCENT.heart} d="M0 11 C-6 6 -13 1 -13 -5 C-13 -10 -8 -13 -4 -11 C-2 -10 -1 -8 0 -6 C1 -8 2 -10 4 -11 C8 -13 13 -10 13 -5 C13 1 6 6 0 11 Z" />;
    case "bolt":
      return <path fill={ACCENT.gold} d="M3 -14 L-8 2 L-1 2 L-4 14 L8 -3 L1 -3 Z" />;
    case "sparkle":
      return <path fill="#8fdcff" d="M0 -13 C1 -4 4 -1 13 0 C4 1 1 4 0 13 C-1 4 -4 1 -13 0 C-4 -1 -1 -4 0 -13 Z" />;
    case "spiral":
      return <path fill="none" d="M0 0 C2 -2 4 0 3 3 C1 6 -4 5 -5 1 C-6 -4 -1 -8 4 -7 C9 -5 10 2 7 6" />;
    case "plane":
      return (
        <>
          <path className="dcf-paperfill" d="M-13 -1 L13 -10 L4 12 L0 3 Z" />
          <path fill="none" d="M0 3 L13 -10 M0 3 L-2 9 L2 5" />
        </>
      );
  }
}

export function DoodleIcon({ kind, size = 18, className = "" }: { kind: DoodleKind; size?: number; className?: string }) {
  return (
    <svg className={`dcf-icon ${className}`.trim()} viewBox="-16 -16 32 32" width={size} height={size} aria-hidden="true">
      <DoodleGlyph kind={kind} />
    </svg>
  );
}

/** Little Yeti medallion mark used in cover emblem and stickers. */
export function MascotMedallion({ size = 28, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg viewBox="-60 -150 120 120" width={size} height={size} style={style} aria-hidden="true">
      <g fill="#181715" stroke="#181715" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path fill="#fffaf0" d="M-30 -104 C-40 -112 -44 -124 -40 -138 C-32 -129 -22 -122 -13 -114 Z" />
        <path fill="#fffaf0" d="M18 -114 C26 -124 36 -130 47 -133 C45 -120 41 -110 32 -101 Z" />
        <path fill="#fffaf0" d="M-44 -30 C-54 -56 -54 -70 -42 -90 C-32 -110 -14 -118 2 -118 C22 -118 40 -108 48 -88 C58 -68 56 -54 48 -30 Z" />
        <circle cx="-15" cy="-84" r="5.5" stroke="none" />
        <circle cx="13" cy="-86" r="5.5" stroke="none" />
        <path fill="none" d="M-12 -66 C-6 -60 6 -60 12 -67" />
      </g>
    </svg>
  );
}

/** Wire paperclip doodle clipped over top edges of scrapbook scraps. */
export function PaperClipMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 68" fill="none" aria-hidden="true">
      <path
        d="M11 54 V20 C11 10 25 10 25 20 V50 C25 57 15 57 15 50 V24 C15 19 21 19 21 24 V45"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Hand-drawn packed cartoon doodle crowd for the scrapbook covers. */
export function CoverDoodleCrowd({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 500 700"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="#181715" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {/* ---- Row 1: Top crowd ---- */}
        {/* Fluffy monster top-left */}
        <path
          fill="#fbf7ee"
          d="M28 84 C14 70 16 48 32 42 C28 24 44 10 62 18 C72 4 94 4 102 20 C120 12 138 24 132 44 C148 50 150 72 136 86 C148 102 140 126 120 128 L122 178 L34 178 L36 126 C18 122 14 98 28 84 Z"
        />
        <circle cx="58" cy="64" r="9" fill="#fffdf8" />
        <circle cx="80" cy="64" r="9" fill="#fffdf8" />
        <circle cx="60" cy="64" r="3" fill="#181715" />
        <circle cx="78" cy="64" r="3" fill="#181715" />
        <path d="M46 84 Q74 100 104 82" />
        <path d="M52 86 L56 92 L60 88 M68 90 L72 96 L76 90 M84 88 L88 94 L92 86" strokeWidth="2.2" />
        {/* Ice cream cone */}
        <path fill="#f4ead5" d="M68 126 L88 126 L78 158 Z" />
        <path fill="#fffdf8" d="M66 126 C62 114 70 104 78 106 C86 104 94 114 90 126 Z" />

        {/* Tree stump buddy */}
        <path fill="#f2e8d4" d="M138 36 L208 32 L214 156 L132 156 Z" />
        <ellipse cx="173" cy="34" rx="35" ry="12" fill="#fbf7ee" />
        <ellipse cx="173" cy="34" rx="20" ry="6" strokeWidth="2" />
        <ellipse cx="164" cy="70" rx="10" ry="6" fill="#fffdf8" />
        <ellipse cx="186" cy="70" rx="10" ry="6" fill="#fffdf8" />
        <circle cx="165" cy="70" r="2.6" fill="#181715" />
        <circle cx="185" cy="70" r="2.6" fill="#181715" />
        <path d="M166 90 Q175 98 186 88" />
        <path d="M148 56 L148 68 M196 108 L196 124 M152 120 L152 134" strokeWidth="2" />

        {/* Big round cat */}
        <path
          fill="#fbf7ee"
          d="M214 66 L226 18 L254 42 Q284 36 312 44 L340 16 L352 68 C368 94 352 142 308 150 L256 150 C212 142 198 96 214 66 Z"
        />
        <circle cx="268" cy="82" r="10" fill="#fffdf8" />
        <circle cx="294" cy="82" r="10" fill="#fffdf8" />
        <circle cx="270" cy="82" r="3" fill="#181715" />
        <circle cx="292" cy="82" r="3" fill="#181715" />
        <path d="M278 96 L284 96 L281 101 Z" fill="#181715" />
        <path d="M266 104 Q281 116 296 104" />
        <path d="M228 84 L248 88 M228 96 L248 96 M314 88 L334 84 M314 96 L334 96" strokeWidth="2" />

        {/* Spiky toothy hound top-right */}
        <path
          fill="#f2e8d4"
          d="M342 36 L364 14 L382 32 L404 16 L414 40 L452 44 L444 74 L412 80 L438 118 L344 128 Z"
        />
        <circle cx="384" cy="52" r="8" fill="#fffdf8" />
        <circle cx="404" cy="52" r="8" fill="#fffdf8" />
        <circle cx="385" cy="52" r="2.8" fill="#181715" />
        <circle cx="403" cy="52" r="2.8" fill="#181715" />
        <path d="M396 72 L440 72" />
        <path d="M404 72 L408 79 L412 72 M420 72 L424 79 L428 72" strokeWidth="2" />

        {/* Round alien with cap top-far-right */}
        <circle cx="468" cy="100" r="46" fill="#fbf7ee" />
        <path fill="#ffd23f" d="M446 56 C452 38 480 38 488 56 Z" />
        <circle cx="454" cy="90" r="8" fill="#fffdf8" />
        <circle cx="476" cy="90" r="8" fill="#fffdf8" />
        <circle cx="455" cy="90" r="2.8" fill="#181715" />
        <circle cx="475" cy="90" r="2.8" fill="#181715" />
        <path d="M454 110 Q466 120 478 108" />

        {/* ---- Row 2: Upper-middle layer ---- */}
        {/* Side-chuckle toothy face */}
        <path fill="#f2e8d4" d="M84 188 L128 164 L168 232 L152 296 L78 296 Z" />
        <circle cx="116" cy="212" r="9" fill="#fffdf8" />
        <circle cx="138" cy="210" r="9" fill="#fffdf8" />
        <circle cx="118" cy="212" r="3" fill="#181715" />
        <circle cx="136" cy="210" r="3" fill="#181715" />
        <path fill="#fffdf8" d="M118 242 Q144 252 152 228 Q132 230 118 242 Z" />

        {/* Grump tall ghost left */}
        <path fill="#fbf7ee" d="M22 252 C22 206 106 206 106 252 L106 346 L22 346 Z" />
        <path d="M42 250 L88 250" strokeWidth="3.2" />
        <circle cx="52" cy="260" r="7" fill="#fffdf8" />
        <circle cx="76" cy="260" r="7" fill="#fffdf8" />
        <circle cx="53" cy="260" r="2.5" fill="#181715" />
        <circle cx="75" cy="260" r="2.5" fill="#181715" />
        <path d="M54 282 Q64 275 74 282" />

        {/* Bangs friend */}
        <path fill="#fbf7ee" d="M148 230 C148 184 226 184 226 238 L226 324 L148 324 Z" />
        <path d="M156 206 L160 226 M170 202 L172 226 M184 202 L184 226 M198 206 L196 226" strokeWidth="2.4" />
        <ellipse cx="168" cy="240" rx="9" ry="6" fill="#fffdf8" />
        <ellipse cx="190" cy="240" rx="9" ry="6" fill="#fffdf8" />
        <circle cx="168" cy="240" r="2.5" fill="#181715" />
        <circle cx="190" cy="240" r="2.5" fill="#181715" />
        <path d="M168 258 Q179 264 190 258" />

        {/* Goofy wide-eyed striped creature center */}
        <path fill="#f2e8d4" d="M222 146 C222 114 294 114 294 152 L294 232 L222 232 Z" />
        <circle cx="250" cy="160" r="9" fill="#fffdf8" />
        <circle cx="272" cy="160" r="9" fill="#fffdf8" />
        <circle cx="252" cy="160" r="3" fill="#181715" />
        <circle cx="270" cy="160" r="3" fill="#181715" />
        <rect x="252" y="180" width="32" height="11" rx="4" fill="#fffdf8" />
        <path d="M262 180 V191 M272 180 V191" strokeWidth="2" />

        {/* Big Mountain friend */}
        <path fill="#fbf7ee" d="M254 344 L318 164 L394 344 Z" />
        <path d="M294 232 Q318 242 342 230" />
        <circle cx="308" cy="264" r="9" fill="#fffdf8" />
        <circle cx="330" cy="264" r="9" fill="#fffdf8" />
        <circle cx="309" cy="264" r="3" fill="#181715" />
        <circle cx="329" cy="264" r="3" fill="#181715" />
        <path d="M296 290 Q320 310 344 288" />
        <circle cx="318" cy="158" r="10" fill="#ffd23f" />

        {/* Cactus/glove buddy */}
        <path
          fill="#f2e8d4"
          d="M352 246 C340 226 356 208 368 220 C366 196 388 192 390 216 C398 196 420 202 414 226 C428 216 440 232 426 248 L412 292 L412 360 L372 360 L372 292 Z"
        />
        <circle cx="382" cy="240" r="8" fill="#fffdf8" />
        <circle cx="402" cy="240" r="8" fill="#fffdf8" />
        <circle cx="383" cy="240" r="2.6" fill="#181715" />
        <circle cx="401" cy="240" r="2.6" fill="#181715" />
        <path d="M380 258 Q392 270 404 256" />

        {/* Shaggy bearded pine-tree guy right */}
        <path
          fill="#fbf7ee"
          d="M446 130 L492 184 L478 192 L498 226 L482 234 L500 274 L484 284 L498 326 L402 326 L416 284 L400 274 L418 234 L404 226 L422 192 L408 184 Z"
        />
        <circle cx="440" cy="206" r="8" fill="#fffdf8" />
        <circle cx="460" cy="206" r="8" fill="#fffdf8" />
        <circle cx="441" cy="206" r="2.6" fill="#181715" />
        <circle cx="459" cy="206" r="2.6" fill="#181715" />
        <path fill="#f2e8d4" d="M428 228 Q450 218 472 228 L478 264 L466 254 L458 266 L450 254 L442 266 L434 254 L422 264 Z" />

        {/* ---- Row 3: Middle-lower layer ---- */}
        {/* Smiling ghost/pear center */}
        <path fill="#fbf7ee" d="M204 358 C206 274 274 274 276 358 L276 420 L204 420 Z" />
        <circle cx="228" cy="316" r="8" fill="#fffdf8" />
        <circle cx="248" cy="316" r="8" fill="#fffdf8" />
        <circle cx="229" cy="316" r="2.6" fill="#181715" />
        <circle cx="247" cy="316" r="2.6" fill="#181715" />
        <path d="M214 342 L236 332 L222 350 Z" fill="#fffdf8" />

        {/* Sleepy dog */}
        <path fill="#f2e8d4" d="M104 334 C132 320 198 328 238 352 C256 364 252 390 228 392 L104 392 Z" />
        <circle cx="152" cy="348" r="8" fill="#fffdf8" />
        <circle cx="174" cy="348" r="8" fill="#fffdf8" />
        <circle cx="153" cy="348" r="2.5" fill="#181715" />
        <circle cx="173" cy="348" r="2.5" fill="#181715" />
        <path d="M174 374 Q202 384 228 370" />

        {/* Sun / dandelion face left */}
        <circle cx="96" cy="390" r="46" fill="#fbf7ee" />
        <circle cx="96" cy="390" r="34" fill="#fffdf8" />
        <circle cx="82" cy="380" r="6" fill="#fffdf8" />
        <circle cx="106" cy="380" r="6" fill="#fffdf8" />
        <circle cx="83" cy="380" r="2.4" fill="#181715" />
        <circle cx="105" cy="380" r="2.4" fill="#181715" />
        <path d="M76 398 Q96 414 116 398" />

        {/* Mushroom buddy */}
        <path fill="#fbf7ee" d="M286 384 H354 V468 H286 Z" />
        <path fill="#ffd23f" d="M268 386 C264 328 376 328 372 386 Z" />
        <circle cx="294" cy="358" r="8" fill="#fffdf8" />
        <circle cx="342" cy="364" r="6" fill="#fffdf8" />
        <circle cx="318" cy="346" r="5" fill="#fffdf8" />
        <circle cx="310" cy="402" r="8" fill="#fffdf8" />
        <circle cx="332" cy="402" r="8" fill="#fffdf8" />
        <circle cx="311" cy="402" r="2.6" fill="#181715" />
        <circle cx="331" cy="402" r="2.6" fill="#181715" />
        <path d="M312 424 Q321 434 330 424" />

        {/* Little house buddy */}
        <path fill="#fbf7ee" d="M352 404 L402 362 L452 404 L452 492 L352 492 Z" />
        <path d="M352 404 H452" />
        <rect x="378" y="446" width="22" height="46" fill="#f2e8d4" />
        <circle cx="388" cy="416" r="7" fill="#fffdf8" />
        <circle cx="412" cy="416" r="7" fill="#fffdf8" />
        <circle cx="389" cy="416" r="2.4" fill="#181715" />
        <circle cx="411" cy="416" r="2.4" fill="#181715" />
        <path d="M376 426 Q400 444 424 426" />

        {/* Striped shell snail right */}
        <path fill="#f2e8d4" d="M448 398 C462 362 496 368 494 422 L494 470 L446 470 Z" />
        <path d="M452 408 H492 M450 428 H492 M450 448 H492" strokeWidth="2.2" />
        <circle cx="464" cy="382" r="7" fill="#fffdf8" />
        <circle cx="482" cy="382" r="7" fill="#fffdf8" />
        <circle cx="465" cy="382" r="2.4" fill="#181715" />
        <circle cx="481" cy="382" r="2.4" fill="#181715" />

        {/* ---- Row 4: Bottom crowd ---- */}
        {/* Scalloped bird in cap bottom-left */}
        <path fill="#fbf7ee" d="M18 574 C18 518 100 518 100 574 L106 668 Q90 680 74 668 Q58 680 42 668 Q26 680 12 668 Z" />
        <path fill="#ff5a26" d="M38 524 C46 504 82 504 90 526 L108 528 L34 532 Z" />
        <circle cx="50" cy="552" r="9" fill="#fffdf8" />
        <circle cx="72" cy="552" r="9" fill="#fffdf8" />
        <circle cx="52" cy="552" r="2.8" fill="#181715" />
        <circle cx="70" cy="552" r="2.8" fill="#181715" />
        <ellipse cx="70" cy="574" rx="22" ry="9" fill="#fffdf8" />
        <path d="M52 574 H88" strokeWidth="2" />

        {/* Floppy-ear puppy */}
        <path fill="#f2e8d4" d="M84 624 C84 576 154 576 168 616 L190 616 C202 616 202 642 184 644 L172 644 L172 684 L84 684 Z" />
        <circle cx="118" cy="608" r="8" fill="#fffdf8" />
        <circle cx="140" cy="608" r="8" fill="#fffdf8" />
        <circle cx="119" cy="608" r="2.5" fill="#181715" />
        <circle cx="139" cy="608" r="2.5" fill="#181715" />
        <ellipse cx="188" cy="626" rx="7" ry="10" fill="#181715" />

        {/* Shaggy-hair beak bird */}
        <path fill="#fbf7ee" d="M148 596 C148 520 228 520 228 596 L232 686 L144 686 Z" />
        <path fill="#ffd23f" d="M148 564 L162 544 L176 566 L190 542 L204 566 L220 546 L228 568 Z" />
        <circle cx="176" cy="582" r="8" fill="#fffdf8" />
        <circle cx="198" cy="582" r="8" fill="#fffdf8" />
        <circle cx="177" cy="582" r="2.6" fill="#181715" />
        <circle cx="197" cy="582" r="2.6" fill="#181715" />
        <path fill="#ff5a26" d="M178 602 L206 608 L178 622 Z" />

        {/* Neat-hair human buddy */}
        <path fill="#fbf7ee" d="M236 624 C236 576 294 576 294 624 L302 686 L228 686 Z" />
        <circle cx="258" cy="596" r="8" fill="#fffdf8" />
        <circle cx="278" cy="596" r="8" fill="#fffdf8" />
        <circle cx="259" cy="596" r="2.5" fill="#181715" />
        <circle cx="277" cy="596" r="2.5" fill="#181715" />
        <path d="M262 616 Q270 622 278 616" />

        {/* Fluffy cloud creature */}
        <path
          fill="#fbf7ee"
          d="M292 558 C278 540 296 516 318 526 C328 506 360 510 364 532 C384 526 402 546 390 568 C408 584 400 612 378 616 C390 636 376 664 352 666 C340 684 304 680 298 658 L292 558 Z"
        />
        <circle cx="328" cy="566" r="9" fill="#fffdf8" />
        <circle cx="350" cy="566" r="9" fill="#fffdf8" />
        <circle cx="329" cy="566" r="2.8" fill="#181715" />
        <circle cx="349" cy="566" r="2.8" fill="#181715" />
        <path d="M322 590 Q342 608 362 588" />

        {/* Giant round tree / castle-stump guy bottom-right */}
        <circle cx="436" cy="576" r="68" fill="#f2e8d4" />
        <path fill="#fbf7ee" d="M402 572 L416 562 L428 574 L442 560 L454 574 L468 564 L472 680 L402 680 Z" />
        <circle cx="426" cy="602" r="8" fill="#fffdf8" />
        <circle cx="448" cy="602" r="8" fill="#fffdf8" />
        <circle cx="427" cy="602" r="2.6" fill="#181715" />
        <circle cx="447" cy="602" r="2.6" fill="#181715" />
        <path d="M422 624 Q438 634 454 624" />

        {/* ---- Smiling Red-Orange Hearts dotted across the crowd (just like reference!) ---- */}
        {[
          { x: 148, y: 146, s: 1 },
          { x: 300, y: 26, s: 0.9 },
          { x: 406, y: 92, s: 1.05 },
          { x: 332, y: 158, s: 0.9 },
          { x: 78, y: 318, s: 1.05 },
          { x: 274, y: 318, s: 1 },
          { x: 422, y: 328, s: 0.95 },
          { x: 46, y: 506, s: 1 },
          { x: 292, y: 500, s: 0.95 },
        ].map((h, idx) => (
          <g key={idx} transform={`translate(${h.x} ${h.y}) scale(${h.s})`}>
            <path
              fill="#ff5a26"
              d="M0 18 C-10 10 -20 1 -20 -9 C-20 -17 -12 -22 -5 -18 C-2 -16 -1 -13 0 -10 C1 -13 2 -16 5 -18 C12 -22 20 -17 20 -9 C20 1 10 10 0 18 Z"
            />
            <circle cx="-6" cy="-6" r="2" fill="#181715" stroke="none" />
            <circle cx="6" cy="-6" r="2" fill="#181715" stroke="none" />
            <path d="M-4 1 Q0 5 4 1" strokeWidth="2" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Hand-drawn curved arrow doodle pointing from left scrap notes to the question. */
export function DoodleArrowMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 110 40" fill="none" aria-hidden="true">
      <path d="M6 26 C32 10 66 12 96 22" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeDasharray="5 5" />
      <path d="M84 12 L100 23 L83 30" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Sealed envelope + padlock doodle. */
export function SealedBookDoodle({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 180 140" fill="none" aria-hidden="true">
      <rect x="20" y="34" width="140" height="88" rx="10" fill="#fffaf0" stroke="#181715" strokeWidth="4" />
      <path d="M24 38 L90 84 L156 38" stroke="#181715" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 118 L66 76 M156 118 L114 76" stroke="#181715" strokeWidth="3.2" strokeLinecap="round" opacity="0.45" />
      <circle cx="90" cy="82" r="19" fill="#ff5a26" stroke="#181715" strokeWidth="3.5" />
      <path d="M90 72 C86 72 82 75 82 79 C82 85 90 91 90 91 C90 91 98 85 98 79 C98 75 94 72 90 72 Z" fill="#fffaf0" stroke="#181715" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M142 18 L145 25 L152 27 L145 29 L142 36 L139 29 L132 27 L139 25 Z" fill="#ffd23f" stroke="#181715" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M36 16 C39 10 47 10 50 16" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" />
      <circle cx="26" cy="24" r="3" fill="#ff5c7a" />
    </svg>
  );
}
