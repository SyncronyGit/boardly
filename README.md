# Boardly

[Open Boardly](https://syncronygit.github.io/boardly/) · Class 10 CBSE · v0.7.0

Choose a subject and book under **Practice by chapter**, search for a chapter, or resume a saved attempt. Select a chapter icon to preview its questions and change which chapter starts. Choose **Full question** to read the complete prompt, or select the chapter title to customise practice. Select **Board exams** under Source for past papers only, or choose from the other sources available in your chapter. Choose **MCQ** under Question type for automatically scored questions.

Open [Case studies](https://syncronygit.github.io/boardly/#/cases) to practise 23 cases across 16 chapters. Each passage stays with its numbered parts and mark values. For an OR choice, both drafts are saved locally and only the selected answer goes into the grading prompt. A case counts once. The dashboard and study menu also link to [Maps](https://mapsy-maps.vercel.app/).

## Question library

| Subject | Chapters and units | Regular | Optional extras | Total |
| --- | ---: | ---: | ---: | ---: |
| Social Science | 22 | 161 | 854 | 1,015 |
| Mathematics Standard | 14 | 38 | 84 | 122 |
| Science | 14 | 38 | 84 | 122 |
| English Language and Literature | 40 | 87 | 240 | 327 |
| Artificial Intelligence (417) | 12 | 24 | 72 | 96 |
| **Total** | **102** | **348** | **1,334** | **1,682** |

Check **Extra questions** on the dashboard or in practice to mix additional items into the same chapter quiz. The choice applies to that chapter until reload. Regular and extra questions alternate unless shuffled. Source and format filters apply to both. Seventeen chapters and units have only extras.

Social Science extras include 245 questions from 2023 and 2024 CBSE board papers and 609 Boardly archive exercises. Each other chapter has six archive exercises. The archive draws on earlier Boardly originals with suggested answers. These are independent practice exercises. Select **Board exams** wherever available to exclude archive material.

### Regular sources

- 255 questions from 38 [CBSE board papers](https://www.cbse.gov.in/cbsenew/question-paper.html) with [marking schemes](https://www.cbse.gov.in/cbsenew/marking-scheme.html).
- 72 questions from the official 2025–26 [Class X sample papers](https://cbseacademic.nic.in/SQP_CLASSX_2025-26.html) and [AI sample paper](https://cbseacademic.nic.in/skill-education-sqp.html). Each has a link to the corresponding marking scheme.
- 11 extended responses from the [Class X English question bank](https://cbseacademic.nic.in/qbclass10.html). Boardly assigns six practice marks each.
- 10 Boardly originals with worked solutions, including six MCQs and four five-mark problems.

A separately offered alternative or literature subquestion counts as one item. Some multi-part questions retain an internal choice. Line breaks, symbols, tables and spacing are formatted for the screen. Comparisons between two texts stay intact under one chapter. This selection does not cover every board question or guarantee current assessment scope. Check the [2026–27 syllabus links](https://syncronygit.github.io/boardly/#/help).

## Practise

- Choose **Challenge set** for the 214 questions selected across 74 chapters for analysis, application or multi-step work. Boardly makes these selections. Practice marks on bank and original items are assigned by Boardly.
- Use **Quick quiz** for up to three questions, prioritising less recently answered items. Customise the length, exam year, marks, timer and shuffle for a single chapter. Higher marks come first by default.
- Bookmark questions, flag answers, pause, or pick up a draft from Progress. Alt + Left and Alt + Right move between questions.
- Submitted answers count towards the daily goal. Only the first answer to a distinct question earns XP. Scores do not grant rewards.
- Review the answer or linked marking scheme where available and retry missed questions or the whole set. Earlier saved attempts stay archived. Selected archived questions have fresh IDs for new attempts. Settings exports the saved archive along with current progress.

## Revision

Open **Revision** from Quick practice or the study menu.

- **Daily quiz** starts with one question per subject. Later sets mix due reviews, weaker chapters and past successes. Reopen the same set throughout the local day.
- **Smart revision** schedules missed and partial answers for the next day. Full scores move reviews forward by 3, 7 and 14 days. A fourth consecutive full score clears the question. Pending retries wait for marking.
- **Mistake notebook** keeps the most recent missed answer, including corrected questions. Search by chapter, question or personal note. Review explanations or use the linked marking scheme where available.
- **Chapter heatmap** uses the latest marked response per question, including unverified scores. Switch to the chapter list for exact marks. Progress still reports historical scores across fully marked sets.
- **Mock board exams** pair five complete CBSE 2025–26 sample papers with timed answer sheets. Use the linked PDF for questions and internal choices. The clock continues across exits and reloads. Use the official scheme to enter marks manually after submission. Mock scores appear in history and stay separate from chapter progress, goals and XP.
- **Formula sheets** support chapter and keyword search in Mathematics and Science.

## Written answers

Use **Camera** or **Add photo** to answer on paper, with optional typed notes. Attach up to three pages per written question. Label case parts, choose the right OR option, and check previews for names and faces. Camera access starts on request and ends when the viewfinder closes. Boardly resizes photos, strips camera metadata and saves JPEG copies with local attempts. Maxx keeps photos only during the current quiz.

After submission, **Upload photos for ChatGPT** creates private copies on Supabase and adds 15-minute signed links to the evaluation prompt. Anyone with those links can read the pages until expiry. The links can appear in browser history, copied prompts and ChatGPT. The cleanup job removes expired uploads independently of your local history. Clearing Boardly cannot delete copies already saved elsewhere. To avoid the temporary upload or if ChatGPT cannot read a link, save each page from its preview and attach it directly in ChatGPT. Mock exams and Maxx offer feedback separately from their usual scoring.

AI scoring is an estimate. The prompt omits the marking scheme and diagrams. After submission, preview each batch and choose **Evaluate with ChatGPT** or enter marks locally. The outgoing URL may be stored in browser history. Remove personal details from your answers. ChatGPT may require sign-in, limit usage or ignore the URL prompt. If needed, copy the prompt or download it and send it yourself.

The first time you choose **Evaluate with ChatGPT**, Boardly explains what is shared and how to save marks. Choose **Open ChatGPT** to continue. Boardly remembers this choice in this browser. Closing the guide keeps it available for next time.

Boardly asks ChatGPT to give the B1 code first, include a return link and offer to explain the marks. Paste each code into its matching batch on the results page or use Progress. You can also open the return link in the same browser profile on the same device. You can also paste the multiline reply when the B1 line and link agree. If ChatGPT changed an ID, use **Copy correction request** in the original batch after a failed import. Paste the request into the same chat, then check the corrected line before importing. The app checks the original attempt, batch, question order, marks and duplicate imports locally. Practice marks are unverified. Review them before importing. Half marks are allowed.

No account is needed for Boardly. Browser storage is local to this origin. Clearing it removes your history. Use **Settings → Export progress** to save a private JSON backup. **Restore progress** previews the file before merging missing attempts, bookmarks and notes. Existing records and preferences take priority. Archived attempts stay in the export. Keep backups private because they include photos, typed answers and personal notes. No analytics or paid services are configured.

## Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The default base is /boardly/. Set VITE_BASE=/ for a root deployment. Navigation uses URL fragments. With the dev server running, run npm run test:browser with CHROME set to your Chromium executable. BOARDLY_URL overrides the base URL for testing. Run `node tests/revision-browser.mjs` for the revision and restore flows. AUDIT=1 adds axe checks. Tests use synthetic answers and simulated returns without submitting anything to ChatGPT.

## Adding questions

[books.json](src/content/books.json) maps subjects and books to JSON files in src/content. Each file holds an ordered chapter array. Optional items live in src/content/extras by book and chapter ID. Use a stable chapter ID, title, assessment note and questions. Supply a numeric unit for a workbook or AI unit to retain its published numbering. See [geography.json](src/content/geography.json) for examples.

Reserve CB IDs for genuine exams. Identify other sources with source.kind set to sample, bank or original. Include the source file, page and number for published items, or a worked solution for originals. MCQs require four options and a zero-based correct index. For board items, use the following process. Check the printed page, including symbols, diagrams, subparts, choices and marks. Copy the wording and preserve original numbers. Use the stable ID pattern in the existing JSON and provide source.year, paper, number, page, file and schemeFile. Match both archive members on CBSE’s website. Register any new year and subject links in src/content/index.ts and update the catalogue checks. Set challenge to true only after reviewing the reasoning required. Keep empty chapters in the subject file. Restart the dev server after edits.
and yes, this is vibecoded with gpt, sorry.

Keep official papers and textbooks outside the repository. See [PROJECT.md](PROJECT.md) for decisions and [CHANGELOG.md](CHANGELOG.md) for release notes.

The MIT licence covers project code. CBSE retains rights to its exam content. Bundled fonts and libraries have [separate notices](public/third-party-notices.txt).


### Photo service

The Pages build uses the dedicated Boardly Supabase project. Only the public anonymous key belongs in the client. The private bucket has no anonymous access policies. The JWT-verified Edge Function accepts a new JPEG up to 1 MiB from the Pages origin and assigns a random object name. The anonymous key and origin check do not identify users. A shared reservation limit of 120 pages per UTC hour bounds uploads. Manual attachment remains available when the limit is reached.

The SQL migration under `supabase/migrations` installs the bucket, quota and minute-by-minute cleanup schedule. It invokes the function only when objects are older than 16 minutes. The function deletes through the Storage API and retries on the next scheduled run if objects remain. When moving to another project, update the project URL and anonymous key in the migration and `src/photoFiles.ts`, set the allowed origin in the function and deploy `answer-photos` with JWT verification enabled. Never add a service role key to the site.

Run `node tests/photos-browser.mjs` to test capture, file selection, reload, upload failure, prompts and backup restore using a simulated camera and mocked network responses. Localhost uses the manual fallback outside these tests.
