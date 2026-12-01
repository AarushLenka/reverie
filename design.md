# Design direction

The product name is **Reverie**. Treat it as the name of this personal, doodle-filled book and use it consistently in the cover and site copy.

## The feeling

Make the site feel like a doodled notebook passed between friends: warm, personal, slightly wonky, and made by hand. The reference in `aethetic.txt` points to hand-drawn SVG characters, imperfect ink lines, small floating doodles, and friendly interactions. `book.md` supplies the physical-book metaphor: covers, paper pages, a visible spine, page numbers, and deliberate page turns.

The result should feel like one treasured book, not a generic form inside a dashboard. Keep decoration attached to the story of the book. Let the questionnaire remain readable and calm.

## Visual language

- Use a warm paper ground, dark ink for text and outlines, and a small set of lively accent colors. Keep strong color for cover details, doodles, selected answers, and feedback.
- Use Google Fonts `Covered By Your Grace` as the default face throughout the site and scrapbook. Keep the `REVERIE` wordmark's existing lettering.
- Draw or compose simple original doodles: stars, hearts, sparkles, flowers, arrows, tiny characters, and hand-ruled dividers. Slight changes in angle and line weight should feel intentional.
- Use paper grain, ruled lines, tape, stamps, and margin marks sparingly. They should support the notebook feeling without making text hard to read.
- Give the cover a distinct composition and clear invitation to open. Interior pages should have generous margins, short prompts, page numbers, and visible progress through the book.
- Keep controls recognizable as controls. Use readable labels and clear focus, hover, pressed, disabled, error, and success states.

## Book-like form experience

- Present the questionnaire as a sequence of book pages, with one small group of related questions per page.
- Give each page a short heading, a clear prompt, and enough room to answer. Use text areas for stories and memories; use suitable constrained controls for short answers.
- Provide Back and Continue controls on every interior step, plus a visible progress cue. Preserve answers when navigating between pages.
- Include a review page before submission. Make the final action explicit and show a friendly confirmation after a successful save.
- Make the interaction work by click, keyboard, touch, and assistive technology. Page-turn animation is decorative feedback, not a navigation requirement.
- Respect reduced-motion preferences. On narrow screens, use a single readable page with a subtle transition rather than shrinking a two-page spread until the text is cramped.

## Motion and interaction

Use short, purposeful movement: a cover opening, a leaf turning, a stamp landing, or a doodle reacting. Keep the main reading and writing still. Avoid constant motion, pointer-chasing details, and animation that delays typing or navigation. Stop decorative animation when the page is hidden and remove it when reduced motion is requested.

## Accessibility and responsive behavior

- Maintain readable contrast on paper and colored accents. Do not communicate validation or completion by color alone.
- Keep visible keyboard focus and a logical tab order. Announce page changes, validation errors, and submission status to screen readers.
- Label every field, associate help and error text with its field, and preserve typed answers through navigation and refresh where appropriate.
- On phones, keep text and input controls at comfortable sizes, avoid horizontal scrolling, and provide generous touch targets.
- Ensure the form remains usable if animation, custom fonts, or decorative images fail to load.

## Reference boundaries

Use the visual cues and interaction requirements from `aethetic.txt` and `book.md`; do not copy the unrelated footer's game brand, sample character dialogue, sample passport copy, or remote demo photography. Use original book copy and local assets. Keep any page-flip implementation replaceable so the form data and navigation do not depend on a particular animation library.

## Phase 1 & UI revamp application

Reading this as Aarush's personal slam-book app in a warm doodle-notebook style: **ENERGY 3 / RHYTHM 2 / MOTION 2**.

- **Landing page (`/`)**: Single-screen Doodle Crew hero with no top navbar or extra scroll sections (`Aarush's slam book` stamp, `REVERIE` dry-brush ink wordmark, six cursor-tracking cartoon crew characters with line-boil animation and click speech bubbles, drifting poppable doodles, light/dark toggle, and direct actions for `Sign the slam book` and `Owner shelf`). The site-wide `Covered By Your Grace` face applies here while the `REVERIE` wordmark keeps its existing lettering. No book component is rendered on `/`; the book only appears when someone navigates to `/sign` to fill in an entry.
- **Grunge 3D slam book (`/sign`)**: Implements the 3D `PageFlipBook` from `book.md` (`2600px` perspective, `6deg` tilt, `28px` Z-lift, pointer drag, click, and keyboard navigation) restyled in a grunge Doodle-Crew composition scrapbook aesthetic with torn masking tape, ink-speckled paper, and Google Fonts `Covered By Your Grace` throughout the book. On viewports under `768px`, a single-page grunge scrapbook view preserves comfortable `16px+` inputs and touch targets.
- **Theme support**: Light mode is the default across `/`, `/sign`, `/owner/sign-in`, and `/owner`; an explicit dark-mode choice is persisted via `localStorage` and initialized before hydration. Dark mode uses `#14110F` background, `#1E1A17` surfaces, `#2A2420` elevated surfaces, `#3A322C` borders, `#F6EEDF` primary text, `#B8AC9C` secondary text, and `#857A6D` muted text. Accents are yellow `#FFC93C`, pink `#FF6B8A`, red `#E5483F`, orange `#FF8A3D`, and sky blue `#6EC6F0`.
