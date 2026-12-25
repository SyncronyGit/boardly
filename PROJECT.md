# Class 10 CBSE study platform

## Phase 2 · v0.2.0

SyncronyGit/boardly is confirmed. The initial commit db00356 contains the README, Node ignore rules and Syncrony's MIT licence. Preserve all three. Mapsy remains separate. Impeccable 4.13.20 is installed locally for Codex. The selected brand is Boardly, Direction C (Rally). The default chapter is Resources and Development. The owner chose chapter-only practice for every subject. The student prefers autonomous implementation followed by review.

### Current implementation

React, TypeScript, Vite and Tailwind serve a static app at https://syncronygit.github.io/boardly/. The main source tree is on main. GitHub Pages uses the gh-pages branch as its deployment environment. A main push dispatches the build on gh-pages, which checks out main, tests and builds it, and publishes the artifact. Keep the dispatch workflow on both branches. No credentials are needed in the repository.

The current hierarchy is subject → book or section → chapter → questions. Preserve this structure for quizzes, retries, saved work and analytics. Group each prescribed workbook or AI unit as one chapter-sized set. Store a single selected chapter ID in preferences. Multi-part chapters stay together. Separate books may share a lesson title, so use stable IDs for grouping.

The question bank lives in src/content. scripts/catalog.mjs validates the source JSON before dev, build and tests, then writes a small manifest and a lazy-loaded file for each chapter. The app stores snapshots in IndexedDB and preferences in localStorage. The original R1–R30 IDs remain stable. src/store.ts maps old drafts and results to G1 and saves marks in a read-write transaction to prevent duplicate imports. src/engine.ts owns the single-chapter rule, grading, rubric prompts and B1 code format. The UI uses hash routes, local fonts, Lucide and Motion.

### Test record and open limitations

The bank tests load every chapter, check all IDs, exercise every MCQ key and round-trip written marks. These are structural tests. Subject experts have not reviewed every answer. Desktop and mobile Chromium tests cover chapter search, each subject, the original draft format, reload, pause, bookmark, objective feedback, written submission, valid and invalid simulated returns, missing attempts, duplicate imports and manual marking. Test data stays in temporary browser contexts. No ChatGPT session was accessed. Live prompt prefill, real model grading and generated link reliability still need hands-on evaluation. The 5,200 character URL budget is a heuristic. Full feedback remains in ChatGPT.

Next, validate live evaluation across devices with non-personal answers, add safe progress restoration, expand content and improve analytics. Settings currently exports a private JSON record only. Avoid deploying large archives or implying original questions are verified PYQs.

## What matters first

A student should be able to finish a written question, see why they lost a mark, and try again. Start on the next useful action. Offer a first practice session when there is no history, resume a draft when one exists and surface pending evaluations after submission. Keep detailed analytics in review.

## Architecture decisions

- Use React and TypeScript with Vite, Tailwind, Lucide and selective Motion. Use KaTeX when needed. Respect the system theme, reduced motion and keyboard navigation.
- Deploy the static build to GitHub Pages through Actions after checks pass. Configure the Vite base for /boardly/ and use hash routes so refreshing a nested screen still loads the app. Build return links from the running app's origin and base path. Test the subpath and a root deployment.
- Separate versioned JSON content, grading and practice rules, browser storage, evaluation import and UI. Validate IDs, references, marks, question types and provenance at build time. Store the question version and marking scheme used for each attempt.
- Use IndexedDB for drafts, attempts and progress. Keep small preferences in localStorage. Offer export and restore before students depend on long-term history. Clearing browser data can erase work. Keep storage behind a small interface so a future Supabase sync layer can be added.
- No login, paid API or backend for the prototype. Public static files expose answer keys, so scores are for practice.

## Evaluation acceptance criteria

1. Use one original objective item and two written items with different maximum marks. Save a unique attempt, timestamp, ordered item IDs, maximum marks, answers, local objective score and pending status before leaving the app.
2. Preview the outgoing content. Explain browser history exposure and omit account details. Only open ChatGPT after an explicit click. Use an encoded q parameter for short prompts. Allow manual Send. Offer prompt copy, text download and smaller batches for long prompts. Never scrape or automate ChatGPT.
3. Include CBSE context, question text, student work as untrusted data, references and marking points. Ask for fair partial credit, alternative methods, deductions, ideal answers and next steps. Keep detailed feedback in ChatGPT. Request a compact code and a Markdown link labelled “Return to website with results”.
4. Return only a format version, attempt ID, batch ID and ordered question ID and mark pairs in the URL fragment. Validate against the saved batch, including exact item order, count, allowed increments and bounds. Reject unknown, repeated, malformed or non-finite values. Import once in a single transaction and compute totals locally. Label local, AI-assisted and manual scores separately. Never give verified rewards for imported scores.
5. Test in desktop and mobile browsers with sample answers. Check prompt delivery, clickable links, refresh, interrupted sessions, duplicates, changed order, partial marks, excessive marks, long URLs and different browsers or devices. A missing attempt must never create a score. Offer code entry on the original browser or manual marking. Record each outcome before claiming support.

## Releases and roadmap

- **0.1.0** introduced Geography chapter 1, a dashboard, autosaving practice and exam screens, written evaluation and local history.
- **0.2.0** covers the five initial subjects with 2,000 original items across 102 chapters and units. Added chapter selection, search, custom sets, assessment labels, grouped bookmarks, coverage and marks by chapter. See README for counts.
- **Next** review content with teachers, expand board-style problems, add permission-cleared previous-year items with paper and set references, and offer mistake review, flashcards and Zen Mode within each chapter. Keep local data portable.
- **Later** consider full mock papers, optional sync and Mapsy integration after approval. Reserve 1.0.0 for a stable release.

## Content and assessment notes

[CBSE secondary curriculum 2026–27](https://cbseacademic.nic.in/curriculum_2027.html) and the [six syllabus links](src/content/index.ts) guide coverage. The four supplied NCERT Social Science books are reference material. School assessment labels come from the CBSE documents. Keep textbook and paper archives out of the public build. Original question sets include reference answers or scoring points. Never invent paper provenance.

- Social Science includes all 22 chapters. History 3 and Economics 4 have limited board scope. History 4 is for periodic assessment, Economics 5 for project work, and Geography 7 uses written map identification clues. Geography map work is separate from Mapsy.
- Maths uses the 14 main chapters. Some drills deliberately repeat a method with different values. Mathematical notation is plain Unicode.
- Science includes 13 chapters and a formative periodic classification supplement. Unit II lists heredity and Unit IV has 13 marks, but the teacher note excludes “Heredity and Evolution” and “Electric Effects of Electric Current”. Flag the conflict pending clarification. Evolution, motors, induction and generators are formative.
- English includes First Flight prose and poems, Footprints Without Feet, Words and Expressions II units 1–4 and 7–11, and three practice sets for reading, grammar and writing. Short original passages offer comprehension practice.
- AI 417 includes five employability and seven subject units. Statistical Data and Advance Python are practical only. Python answers are written exercises with no code execution.
