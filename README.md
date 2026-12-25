# Boardly

[Open Boardly](https://syncronygit.github.io/boardly/) · Class 10 CBSE · v0.1.0

Start with **Quick quiz** for one objective question and two written answers. The first playable chapter is *Resources and Development* from Contemporary India – II. Its 30 original questions span five topics. Other listed subjects and chapters are planned.

## Practise

- Pick a topic or customise length, difficulty, type, timer and shuffle. Practice mode offers immediate MCQ feedback. Exam mode waits for submission.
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

Edit [geography.json](src/content/geography.json). Keep IDs stable and unique. Topic indexes start at zero. Include a reference and difficulty. For MCQs provide options and a zero-based correct index. For written work include marking points. Keep official papers and textbooks outside the repository. See [PROJECT.md](PROJECT.md) for decisions and release notes in [CHANGELOG.md](CHANGELOG.md).

MIT licence. Bundled fonts and libraries have [separate notices](public/third-party-notices.txt).
