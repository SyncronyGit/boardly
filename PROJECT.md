# Class 10 CBSE study platform

## Phase 1 · v0.1.0

SyncronyGit/boardly is confirmed. The initial commit db00356 contains the README, Node ignore rules and Syncrony's MIT licence. Preserve all three. Mapsy remains separate. Impeccable 4.13.20 is installed locally for Codex. The selected brand is Boardly, Direction C (Rally). The first playable chapter is Resources and Development. The student prefers autonomous implementation followed by review.

### Current implementation

React, TypeScript, Vite and Tailwind serve a static app at https://syncronygit.github.io/boardly/. The main source tree is on main. GitHub Pages uses the gh-pages branch as its deployment environment. A main push dispatches the build on gh-pages, which checks out main, tests and builds it, and publishes the artifact. Keep the dispatch workflow on both branches. No credentials are needed in the repository.

The question bank lives in src/content. The original 30 prompts include 15 objective and 15 written questions, with no claimed previous-year items. The app stores snapshots in IndexedDB and preferences in localStorage. src/engine.ts owns grading and the B1 code format. src/store.ts saves marks in a read-write transaction to prevent duplicate imports. The UI uses hash routes, local fonts, Lucide and Motion.

### Test record and open limitations

Desktop and mobile Chromium tests cover reload, pause, bookmark, objective feedback, written submission, valid and invalid simulated returns, missing attempts, duplicate imports and manual marking. Test data stays in temporary browser contexts. No ChatGPT session was accessed. Live prompt prefill, real model grading and generated link reliability still need hands-on evaluation. The 5,200 character URL budget is a heuristic. Full feedback remains in ChatGPT.

Next, validate live evaluation across devices with non-personal answers, add safe progress restoration, expand content and improve analytics. Settings currently exports a private JSON record only. All later subjects are explicitly planned. Avoid deploying large archives or implying original questions are verified PYQs.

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

## Roadmap

- **0.1.0** — Prove the round trip and recovery paths. Build the study home, chapter browser, autosaving practice and exam screens, results and local history for Geography chapter 1. Test mobile, desktop, keyboard, themes, reduced motion and Pages refresh. Run Impeccable critique, audit and polish. Update README, CHANGELOG and this file before release.
- **0.2.0** — Expand verified content across Mathematics, Science, Social Science, English Language and Literature and AI 417. Add custom quizzes, flashcards, mistake review, Zen Mode, settings, analytics and restrained rewards. Use patch releases for fixes.
- **Later** — Add full mock papers, optional sync, Mapsy integration and social features after testing. Consider Vercel when needed. Reserve 1.0.0 for a stable public release.

## Content verification

[CBSE Class X Social Science 2026–27](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/SocialScience_SecP1X_2026-27.pdf) confirms Resources and Development in Contemporary India – II. Include resource interdependence, planning, land-use data and remedies for underuse. Geography's marks cover the section, not a guaranteed chapter weight. Check the relevant NCERT edition and assessment scope before authoring. Track subject → book or section → chapter → topic → question. Distinguish internal assessment, original practice, adaptations, official samples and verified previous papers. Record sources and verify reuse rights.
