# Boardly

[Open Boardly](https://syncronygit.github.io/boardly/) · Class 10 CBSE · v0.2.0

Choose a subject and book under **Practice by chapter**, search for a chapter, or resume a saved attempt. Select a chapter for its full set. **Quick quiz** uses one MCQ and two written questions from the selected chapter, prioritising less recently answered questions.

## Class 10 library · 2026–27

| Subject | Chapters and units | Questions |
| --- | ---: | ---: |
| Social Science | 22 | 660 |
| Mathematics | 14 | 420 |
| Science | 14 | 280 |
| English Language and Literature | 40 | 434 |
| Artificial Intelligence (417) | 12 | 206 |
| **Total** | **102** | **2,000** |

Boardly contains 1,161 original multiple-choice questions and 839 original written tasks with marking points. Some Maths exercises give you several versions of a problem to practise the same method with different values. English includes 28 literature chapters and poems, nine workbook units and three language skills sets. Science includes a formative supplement. AI includes employability and practical units.

Check assessment notes on the chapter screen. [Help & info](https://syncronygit.github.io/boardly/#/help) links to CBSE syllabuses, the Science assessment caveat and the official 2025 and 2026 papers for all five subjects. The in-app exercises are independent practice material. They do not reproduce all NCERT exercises or claim previous-year status.

## Practise

- Choose one chapter per attempt and customise length, difficulty, type, timer and shuffle. Practice mode offers immediate MCQ feedback. Exam mode waits for submission.
- Bookmark questions, flag answers, pause, or pick up a draft from Progress. Alt + Left and Alt + Right move between questions.
- Submitted answers count towards the daily goal. Only the first answer to a distinct question earns XP. Scores do not grant rewards.
- Review reference answers and marking points. Retry missed questions or the whole set.

## Written answers

After submission, preview each batch and choose **Evaluate with ChatGPT** or enter marks locally. The outgoing URL may be stored in browser history. Remove personal details from your answers. ChatGPT may require sign-in, limit usage or ignore the URL prompt. If needed, copy the prompt or download it and send it yourself.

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

Keep question IDs stable and globally unique. Include text, marks, reference and difficulty. MCQs need four distinct options and a zero-based correct index. Written tasks need marking points. Keep at least one MCQ and two written items per chapter for Quick quiz. The catalogue script validates the banks and prepares chapter files automatically before dev, build and test. Restart the dev server after content edits. Avoid editing generated files.

Keep official papers and textbooks outside the repository. See [PROJECT.md](PROJECT.md) for decisions and [CHANGELOG.md](CHANGELOG.md) for release notes.

MIT licence. Bundled fonts and libraries have [separate notices](public/third-party-notices.txt).
