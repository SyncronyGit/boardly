# Boardly

[Open Boardly](https://syncronygit.github.io/boardly/) · Class 10 CBSE · v0.3.0

Choose a subject and book under **Practice by chapter**, search for a chapter, or resume a saved attempt. Each question comes from a [CBSE board exam](https://www.cbse.gov.in/cbsenew/question-paper.html) in 2025 or 2026. The question links to the paper archive. Use its paper code, set, question number and page to find the source. Answer review links to [CBSE marking schemes](https://www.cbse.gov.in/cbsenew/marking-scheme.html) and names the matching PDF.

## Board paper selection

| Subject | Available chapters and units | Questions |
| --- | ---: | ---: |
| Social Science | 19 | 122 |
| Mathematics Standard | 14 | 26 |
| Science | 13 | 20 |
| English Language and Literature | 29 | 65 |
| Artificial Intelligence (417) | 5 | 7 |
| **Total** | **80** | **240** |

The library contains selected written questions from 35 papers. A separately offered alternative or literature subquestion counts as one item. Some multi-part questions retain an internal choice. Line breaks, symbols, tables and spacing are formatted for the screen. Comparisons between two texts stay intact under one chapter. Subjects lists 22 further chapters and units without questions. This selection does not cover every board question or guarantee current assessment scope. Check the [2026–27 syllabus links](https://syncronygit.github.io/boardly/#/help).

## Practise

- Choose **Challenge set** for the 152 questions selected across 70 chapters for analysis, application or multi-step work. Boardly makes these selections. Marks come from CBSE.
- Use **Quick quiz** for up to three questions, prioritising less recently answered items. Customise the length, exam year, marks, timer and shuffle for a single chapter. Higher marks come first by default.
- Bookmark questions, flag answers, pause, or pick up a draft from Progress. Alt + Left and Alt + Right move between questions.
- Submitted answers count towards the daily goal. Only the first answer to a distinct question earns XP. Scores do not grant rewards.
- Review the official marking scheme and retry missed questions or the whole set. Earlier generated sets are excluded from practice, results, XP and bookmarks. Settings exports the saved archive along with current progress.

## Written answers

AI scoring is an estimate. The prompt omits the marking scheme and diagrams. After submission, preview each batch and choose **Evaluate with ChatGPT** or enter marks locally. The outgoing URL may be stored in browser history. Remove personal details from your answers. ChatGPT may require sign-in, limit usage or ignore the URL prompt. If needed, copy the prompt or download it and send it yourself.

Read the feedback in ChatGPT. Open its return link in the same browser profile on the same device, or paste the B1 code in Progress. The app checks the original attempt, batch, question order, marks and duplicate imports locally. Practice marks are unverified. Review them before importing. Half marks are allowed.

No account is needed for Boardly. Browser storage is local to this origin. Clearing it removes your history. Settings exports a private JSON record for reading. The prototype does not restore backups. No analytics or paid services are configured.

## Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The default base is /boardly/. Set VITE_BASE=/ for a root deployment. Navigation uses URL fragments. With the dev server running, run npm run test:browser with CHROME set to your Chromium executable. BOARDLY_URL overrides the base URL for testing. AUDIT=1 adds axe checks. Tests use synthetic answers and simulated returns without submitting anything to ChatGPT.

## Adding questions

[books.json](src/content/books.json) maps subjects and books to JSON files in src/content. Each file holds an ordered chapter array. Use a stable chapter ID, title, assessment note and questions. Supply a numeric unit for a workbook or AI unit to retain its published numbering. See [geography.json](src/content/geography.json) for examples.

Use only genuine exam items. Exclude sample, adapted, generated and textbook-only material. Check the printed page, including symbols, diagrams, subparts, choices and marks. Copy the wording and preserve original numbers. Use the stable ID pattern in the existing JSON and provide source.year, paper, number, page, file and schemeFile. Match both archive members on CBSE’s website. Register any new year and subject links in src/content/index.ts and update the catalogue checks. Set challenge to true only after reviewing the reasoning required. Keep empty chapters in the subject file. Restart the dev server after edits.

Keep official papers and textbooks outside the repository. See [PROJECT.md](PROJECT.md) for decisions and [CHANGELOG.md](CHANGELOG.md) for release notes.

The MIT licence covers project code. CBSE retains rights to its exam content. Bundled fonts and libraries have [separate notices](public/third-party-notices.txt).
