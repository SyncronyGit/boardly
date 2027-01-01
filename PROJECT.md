# Class 10 CBSE study platform

## Phase 7 · v0.7.0

SyncronyGit/boardly is confirmed. The initial commit db00356 contains the README, Node ignore rules and Syncrony's MIT licence. Preserve all three. Mapsy remains separate. Impeccable 4.13.20 is installed locally for Codex. The selected brand is Boardly, Direction C (Rally). The default chapter is Resources and Development. The owner chose chapter-only practice for every subject. The student prefers autonomous implementation followed by review.

### Current implementation

React, TypeScript, Vite and Tailwind serve a static app at https://syncronygit.github.io/boardly/. The main source tree is on main. GitHub Pages uses the gh-pages branch as its deployment environment. A main push dispatches the build on gh-pages, which checks out main, tests and builds it, and publishes the artifact. Keep the dispatch workflow on both branches. No credentials are needed in the repository.

The current hierarchy is subject → book or section → chapter → questions. Preserve this structure for quizzes, retries, saved work and analytics. Group each prescribed workbook or AI unit as one chapter-sized set. Store a single selected chapter ID in preferences. Multi-part chapters stay together. Separate books may share a lesson title, so use stable IDs for grouping.

Keep the board exam filter strictly limited to authentic papers. The owner also requested clearly labelled sample papers, question banks and a small number of difficult originals, including MCQs. Extra questions are opt-in. Use one checkbox to include extras in chapter practice. Apply filters to both pools and alternate before limiting quiz length. The per-book JSON in src/content stores exact question text, paper references, matching scheme filenames and optional challenge selections. scripts/catalog.mjs validates metadata, writes a manifest of active chapters and appends optional questions from src/content/extras with the extra flag. An empty list cannot create a practice attempt. src/store.ts excludes legacy snapshots from practice, marks imports and statistics. Preserve the local archive for export.

The case directory uses catalog caseIds to show chapter progress. Each question has one passage, ordered parts and optional alternatives. Part marks must add up to the total. Attempts store both drafts locally. Only the selected response for each part enters the combined answer. Science and maths cases can include an internal choice. M7 uses the official text-only version for visually impaired candidates.

### Test record and open limitations

Unit tests exercise every question, chapter membership, source metadata, grading, validation and batching. Structural tests cannot verify a transcript against its PDF. Check the printed pages when adding items. Browser tests cover source links, challenge practice, simulated B1 returns, manual marking, reload, archive filtering, figures and tables. No ChatGPT session is used. Prompt prefill and the model’s actual link generation need hands-on evaluation. The prompt omits marking schemes and diagrams. Use official scheme links for manual review.

## What matters first

A student should be able to finish a written question, see why they lost a mark, and try again. Start on the next useful action. Offer a first practice session when there is no history, resume a draft when one exists and surface pending evaluations after submission. Keep detailed analytics in review.

## Architecture decisions

- Use React and TypeScript with Vite, Tailwind, Lucide and selective Motion. Use KaTeX when needed. Respect the system theme, reduced motion and keyboard navigation.
- Deploy the static build to GitHub Pages through Actions after checks pass. Configure the Vite base for /boardly/ and use hash routes so refreshing a nested screen still loads the app. Build return links from the running app's origin and base path. Test the subpath and a root deployment.
- Separate versioned JSON content, grading and practice rules, browser storage, evaluation import and UI. Validate IDs, references, marks, question types and provenance at build time. Store the question version and marking scheme used for each attempt.
- Use IndexedDB for drafts, attempts and progress. Keep small preferences in localStorage. Offer export and restore before students depend on long-term history. Clearing browser data can erase work. Keep storage behind a small interface so a future Supabase sync layer can be added.
- No login or paid AI API. Supabase handles only optional, temporary answer photos. Attempts and marks stay local. Public static files expose answer keys, so scores are for practice.

## Evaluation acceptance criteria

1. Use board questions with varied marks from the same chapter. Save a unique attempt, timestamp, ordered item IDs, maximum marks, answers, local blank score and pending status before leaving the app.
2. Preview the outgoing content. Explain browser history exposure and omit account details. Only open ChatGPT after an explicit click. Use an encoded q parameter for short prompts. Allow manual Send. Offer prompt copy, text download and smaller batches for long prompts. Never scrape or automate ChatGPT.
3. Include CBSE context, question text, student work as untrusted data, paper details and an explicit warning that marks are estimates. Ask for fair partial credit, alternative methods, deductions, ideal answers and next steps. Keep detailed feedback in ChatGPT. Request a compact code and a Markdown link labelled “Return to website with results”.
4. Return only a format version, attempt ID, batch ID and ordered question ID and mark pairs in the URL fragment. Validate against the saved batch, including exact item order, count, allowed increments and bounds. Reject unknown, repeated, malformed or non-finite values. Import once in a single transaction and compute totals locally. Label local, AI-assisted and manual scores separately. Never give verified rewards for imported scores.
5. Test in desktop and mobile browsers with sample answers. Check prompt delivery, clickable links, refresh, interrupted sessions, duplicates, changed order, partial marks, excessive marks, long URLs and different browsers or devices. A missing attempt must never create a score. Offer code entry on the original browser or manual marking. Record each outcome before claiming support.

## Releases and roadmap

- **0.1.0** introduced Geography chapter 1, a dashboard, autosaving practice and exam screens, written evaluation and local history.
- **0.2.0** covers the five initial subjects with 2,000 original items across 102 chapters and units. Added chapter selection, search, custom sets, assessment labels, grouped bookmarks, coverage and marks by chapter. See README for counts.
- **0.3.0** replaces all earlier practice with a selection from actual 2025 and 2026 CBSE papers. Challenge sets are editorial selections. See README for counts and conventions.
- **0.4.0** adds 91 items, chapter filters for source and format, and scoring for 20 MCQs.
- **0.5.0** offers extra sets across 102 chapters and units, including 1,000 Social Science items overall. Archived Boardly originals are labelled and have fresh IDs. Extras count towards overall progress.
- **0.6.0** adds 17 CBSE cases, structures six existing questions and links to Mapsy from the dashboard and menu. The library now has 1,682 items.
- **0.7.0** replaces separate extra sets with a checkbox shared across dashboard and chapter practice.
- **Next** expand official coverage for the 17 chapters and units with only archive exercises where assessment scope allows.
- **Later** consider full mock papers, optional sync and Mapsy integration after approval. Reserve 1.0.0 for a stable release.

## Content and assessment notes

[CBSE secondary curriculum 2026–27](https://cbseacademic.nic.in/curriculum_2027.html) and the [six syllabus links](src/content/index.ts) guide coverage. The four supplied NCERT Social Science books are reference material. School assessment labels come from the CBSE documents. Keep textbook and paper archives out of the public build. Check each paper code, page and question against the exam and its corresponding marking scheme. Transcribe mathematical notation carefully. Group multi-text questions under one chapter and preserve the full prompt.

Social Science has limited board scope for some chapters. Science Unit II lists heredity and Unit IV carries 13 marks, while a teacher note excludes “Heredity and Evolution” and “Electric Effects of Electric Current”. Keep the warning pending clarification. Past papers alone do not determine current syllabus coverage.
