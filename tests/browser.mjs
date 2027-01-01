import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const root = process.env.BOARDLY_URL || "http://localhost:5173/boardly/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
const errors = [];
async function check(page, name) {
  await page.waitForTimeout(350);
  // Audit contrast after the entrance animations finish.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => animation.animationName === "row-in")
        .map((animation) => animation.finished),
    ),
  );
  if (process.env.CAPTURE)
    await page.screenshot({
      path:
        process.env.CAPTURE + "/" + name + page.viewportSize().width + ".png",
    });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  );
  if (overflow)
    errors.push("Overflow on " + name + " " + page.viewportSize().width);
  if (process.env.AUDIT) {
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const violations = await page.evaluate(async () =>
      (await axe.run()).violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.target.join(" ")).slice(0, 3),
      ]),
    );
    if (violations.length) errors.push(name + " " + JSON.stringify(violations));
  }
}
try {
  for (const width of [390, 1366]) {
    const ctx = await browser.newContext({
      viewport: { width, height: 915 },
      colorScheme: width === 390 ? "light" : "dark",
    });
    ctx.setDefaultTimeout(10000);
    // Exercise the handoff without sending the test answers outside the browser.
    const opened = [];
    await ctx.route("https://chatgpt.com/**", (route) => {
      opened.push(route.request().url());
      return route.fulfill({ contentType: "text/html", body: "Test tab" });
    });
    const p = await ctx.newPage();
    ctx.on("page", (page) =>
      page.on("pageerror", (e) => errors.push(e.message)),
    );
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.goto(root);
    await p.getByText("Quick quiz", { exact: true }).waitFor();
    await check(p, "dashboard");
    const maxx = p.getByRole("link", { name: "Boardly Maxx", exact: true });
    const chaptersTab = p.getByRole("link", { name: "Chapters", exact: true });
    const subjectNav = p.getByRole("navigation", { name: "Subjects" });
    await maxx.click();
    for (const name of ["Social Science", "Science", "English", "AI"]) {
      await subjectNav.getByRole("link", { name, exact: true }).click();
      await p.getByRole("heading", { name: "Coming soon" }).waitFor();
      await p
        .getByText("Boardly Maxx for " + name, { exact: name !== "AI" })
        .waitFor();
      assert.equal(await p.locator(".choices button").count(), 0);
    }
    await subjectNav.getByRole("link", { name: "Maths" }).click();
    await p.getByRole("heading", { name: "Real Numbers" }).waitFor();
    await check(p, "maxx");
    assert.equal(await p.getByRole("button", { name: "Camera" }).count(), 0);
    const options = p.locator(".choices button");
    assert.equal(await options.count(), 4);
    await options.nth(1).click();
    await p.getByText("The correct answer is A.").waitFor();
    await click("Next");
    await options.first().click();
    await click("Previous");
    assert.equal(await options.nth(1).getAttribute("aria-pressed"), "true");
    const jumpTo = (n) =>
      p.getByLabel("Question", { exact: true }).selectOption(String(n - 1));
    await jumpTo(15);
    await options.first().click();
    await p.getByText(/Unscored/).waitFor();
    await p.getByText(/MCQ score 1 \/ 49/).waitFor();
    await jumpTo(102);
    await p.getByRole("button", { name: "Camera" }).waitFor();
    await click("Show worked solution");
    await p.getByText(/Prime factors contributed/).waitFor();
    await check(p, "maxx-feedback");
    await subjectNav.getByRole("link", { name: "Social Science" }).click();
    await chaptersTab.click();
    await p.getByText("Quick quiz", { exact: true }).waitFor();
    await click("Next preview");
    await p.locator(".pager output").getByText("2 / 6").waitFor();
    await click("Full question");
    await p
      .getByRole("dialog")
      .getByRole("heading", { name: "Resources and Development" })
      .waitFor();
    await p.keyboard.press("Escape");
    await click("Preview Forest and Wildlife Resources");
    assert.match(await p.locator(".launch").innerText(), /Forest and Wildlife/);
    await click("Preview Resources and Development");
    await p.locator(".pager output").getByText("2 / 6").waitFor();
    await click("Previous preview");
    if (width > 860) {
      await p.locator(".chapterRow").nth(1).hover();
      await p
        .locator(".sheet h2")
        .getByText("Forest and Wildlife Resources")
        .waitFor();
      await p.mouse.move(0, 0);
      await p.keyboard.press("Tab");
      await p.locator(".chapterRow").nth(1).focus();
      await p
        .locator(".sheet h2")
        .getByText("Forest and Wildlife Resources")
        .waitFor();
      await p.keyboard.press("Escape");
      await p
        .locator(".sheet h2")
        .getByText("Resources and Development")
        .waitFor();
    }
    await click("Edit daily goal");
    await p.getByRole("spinbutton").fill("3");
    await click("Save goal");
    await click("Quick quiz");
    await p.getByText(/CBSE 2024 · 32\/4\/1 · Set 1 · Q35 · p. 21/).waitFor();
    await p.getByText(/Conservation of Resources/).waitFor();
    await click("Bookmark");
    await click("Flag for review");
    await p.locator("textarea").first().fill("Reviewing case study.");
    await p.getByText(/answered · Saved/).waitFor();
    await p.reload();
    assert.match(
      await p.locator("textarea").first().inputValue(),
      /case study/,
    );
    await click("Pause");
    await p.getByText("Save and exit", { exact: true }).click();
    await click("Resume practice");
    await check(p, "write");
    await click("Next");
    await click("Next");
    await click("Submit");
    await click("Submit answers");
    const link = await p
      .getByRole("link", { name: "Evaluate with ChatGPT" })
      .getAttribute("href");
    const prompt = new URL(link).searchParams.get("q");
    assert.match(prompt, /Reviewing case study/);
    const url = prompt
      .split("with results](")[1]
      .split(")")[0]
      .replace("SCORE", "1.5")
      .replace("SCORE", "2");
    assert.ok(url.startsWith(root + "#/results?code="));
    assert.match(
      await p
        .getByText(/CBSE marking scheme · ZIP/)
        .first()
        .getAttribute("href"),
      /Marking-Scheme\/2024/,
    );
    await check(p, "pending");
    const evaluate = p.getByRole("link", { name: "Evaluate with ChatGPT" });
    const guide = p.getByRole("dialog", { name: "How evaluation works" });
    await evaluate.click();
    await guide.getByText(/paste the B1 code here/).waitFor();
    await check(p, "evaluationGuide");
    assert.equal(opened.length, 0);
    await p.keyboard.press("Escape");
    await guide.waitFor({ state: "hidden" });
    assert.ok(await evaluate.evaluate((el) => el === document.activeElement));
    await evaluate.press("Enter");
    await guide.getByText("Preview evaluation prompt").click();
    assert.equal(await guide.getByLabel("Prompt").inputValue(), prompt);
    const openTab = async (trigger) => {
      const tab = ctx.waitForEvent("page");
      await trigger.click();
      const chat = await tab;
      await chat.getByText("Test tab").waitFor();
      await chat.close();
    };
    await openTab(guide.getByRole("link", { name: "Open ChatGPT" }));
    assert.deepEqual(opened, [link]);
    await p.reload();
    await openTab(evaluate);
    assert.deepEqual(opened, [link, link]);
    assert.equal(await guide.count(), 0);
    await click("1 day streak");
    await p
      .getByRole("dialog", { name: "Study streak" })
      .getByText("Personal best")
      .waitFor();
    await check(p, "streak");
    await p.keyboard.press("Escape");
    await p.getByRole("link", { name: "10 XP", exact: true }).click();
    await p.getByText("10 XP in 7 days").waitFor();
    assert.equal(await p.locator(".xpLine button").count(), 7);
    await check(p, "xp");
    await p.getByLabel("XP date range").selectOption("30");
    assert.equal(await p.locator(".xpLine button").count(), 30);
    await p.locator(".xpLine button").first().click();
    assert.match(
      await p.locator(".xpLine [aria-pressed=true]").getAttribute("aria-label"),
      /, 0 XP$/,
    );
    await p.goBack();
    const foreign = await browser.newPage();
    await foreign.goto(url);
    await foreign.getByText(/Attempt not found/).waitFor();
    await foreign.close();
    const r = await ctx.newPage();
    await r.goto(url.replace("CB24-32-4-1-35:1.5", "CB24-32-4-1-35:9"));
    await r.getByText(/half-mark steps/).waitFor();
    await r.goto(url);
    await r.getByText("1.5 / 11 · 14%").waitFor();
    await check(r, "result");
    await r.goto(url);
    await r.getByText(/already saved/).waitFor();
    await r.close();
    await p.goto(root + "#/progress");
    await p.reload();
    await p.getByRole("heading", { name: "14%", exact: true }).waitFor();
    await check(p, "progress");
    await p.goto(root + "#/bookmarks");
    await p.getByText(/Practise saved/).waitFor();
    await p.goto(root + "#/");
    await p.getByRole("link", { name: "Challenge set" }).click();
    assert(
      await p.getByRole("checkbox", { name: /Challenge set/ }).isChecked(),
    );
    await check(p, "custom");

    await p.getByRole("combobox", { name: /Mode/ }).selectOption("Exam");
    await p.getByRole("combobox", { name: /Questions/ }).selectOption("1");
    await click("Start 1 question");
    await p.locator("textarea").first().fill("Test");
    await click("Submit");
    await click("Submit answers");
    await p.getByText("Enter marks manually").click();
    await p.getByRole("spinbutton").fill("1.5");
    await click("Save manual marks");
    await p.getByText(/Manual · 1.5/).waitFor();
    await p.goto(root + "#/subjects");
    await p.getByRole("link", { name: /Geography/ }).waitFor();
    await check(p, "directory");
    await p.getByRole("link", { name: /Geography/ }).click();
    await maxx.click();
    await p.getByRole("heading", { name: "Coming soon" }).waitFor();
    await chaptersTab.click();
    await p.waitForURL("**/#/subjects/Geography");
    await p.getByText(/Resources and Development/).click();
    await p.getByText("Start practice").click();
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await p.goto(root + "#/settings");
    await p.getByRole("combobox", { name: /Text size/ }).selectOption("20");
    await p.goto(root + "#/");
    await check(p, "big");
    await p.getByRole("heading", { name: "Practice by chapter" }).waitFor();
    assert.doesNotMatch(await p.locator("main").innerText(), /topic/i);
    const select = (name, value) =>
      p.getByRole("combobox", { name, exact: true }).selectOption(value);
    await select("Subject", "Mathematics");
    assert.equal(await p.locator(".chapterRow").count(), 14);
    await p.locator(".chapterRow").filter({ hasText: "Probability" }).click();
    await click("Start practice");
    await p.getByText("Question 1 of 3", { exact: true }).waitFor();
    await click("Bookmark");
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await p.reload();
    await p.locator(".sheet").getByText("Probability").waitFor();
    await click("Resume practice");
    await p
      .getByRole("heading", { name: "Probability", exact: true })
      .waitFor();
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await p.goto(root + "#/bookmarks");
    await p
      .getByRole("heading", { name: "Probability", exact: true })
      .waitFor();
    assert.equal(
      await p.getByRole("button", { name: /Practise saved questions/ }).count(),
      2,
    );
    await p.goto(root + "#/practice/write");
    await select("Subject", "Science");
    await select("Chapter", "S11");
    await p.getByText(/See CBSE Unit IV/).waitFor();
    await select("Source", "Board exams");
    await click("Start 1 question");
    await p.locator("textarea").waitFor();
    await p.getByRole("heading", { name: "Electricity" }).waitFor();
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await select("Subject", "English");
    await select("Book", "First Flight · Prose");
    await p
      .locator(".chapterRow")
      .filter({ hasText: "Glimpses of India" })
      .click();
    await p.getByText(/First Flight · Prose · Chapter 5/).waitFor();
    await click("Start practice");
    await p.getByText("Question 1 of 5", { exact: true }).waitFor();
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await click("Search all chapters");
    await p.getByRole("searchbox").fill("AI project cycle");
    await p.locator(".chapterRow").filter({ hasText: "Revisiting AI" }).click();
    await click("Start practice");
    await p.getByText("Question 1 of 4", { exact: true }).waitFor();
    await check(p, "longChapter");
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await check(p, "aiHome");
    // Simulate the v0.1.0 format using an existing real draft in this isolated profile.
    await p.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open("boardly-0");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const tx = db.transaction("attempts", "readwrite");
      const store = tx.objectStore("attempts");
      const request = store.getAll();
      request.onsuccess = () => {
        const draft = request.result.find(
          (a) => a.items[0].chapterId === "G1" && !a.submitted,
        );
        draft.items = draft.items.map(
          ({ chapterId, subject, chapter, book, ...rest }) => ({
            ...rest,
            topic: 0,
          }),
        );
        draft.name = "Old mini set";
        draft.answers = { R1: "Community" };
        store.put(draft);
      };
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error);
      });
      db.close();
      const prefs = JSON.parse(localStorage.getItem("boardly-prefs"));
      delete prefs.chapterId;
      localStorage.setItem("boardly-prefs", JSON.stringify(prefs));
    });
    await p.reload();
    await p.getByText("Start practice", { exact: true }).waitFor();
    assert.equal(await p.getByText("Resume practice").count(), 0);
    await p.goto(root + "#/chapter/M10");
    await click("Start practice");
    await p.waitForFunction(
      () => document.querySelector("img.diagram")?.naturalWidth > 0,
    );
    assert(
      await p
        .locator("img.diagram")
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    );
    await check(p, "geometry");
    await p.goto(root + "#/chapter/M13");
    await click("Start practice");
    await p.locator("table tbody").waitFor();
    assert.equal(await p.locator("table tbody tr").count(), 7);
    assert.equal(await p.locator("table tbody td").last().textContent(), "10");
    await check(p, "statistics");
    await p.goto(root + "#/chapter/M14");
    await select("Source", "Boardly originals");
    await select("Question type", "MCQ");
    await click("Start 1 question");
    await p.getByText(/Boardly original · Challenge/).waitFor();
    await p.getByRole("button", { name: /5\/18/ }).click();
    await click("Check answer");
    await p.getByText("Correct!", { exact: true }).waitFor();
    await check(p, "mcq");
    assert.equal(await p.getByRole("button", { name: "Camera" }).count(), 0);
    await click("Submit");
    await click("Submit answers");
    await p.getByText(/1 \/ 1 · 100%/).waitFor();
    await p.goto(root + "#/chapter/S8");
    await select("Source", "Sample papers");
    await select("Question type", "MCQ");
    await click("Start 2 questions");
    await p.getByText(/CBSE sample paper 2025/).waitFor();
    await p.goto(root + "#/chapter/H1");
    await p.getByRole("checkbox", { name: /Extra questions/ }).check();
    await p.getByText(/62 questions match/).waitFor();
    await select("Source", "Board exams");
    await select("Questions", "5");
    await click("Start 5 questions");
    await click("Next");
    await p.getByText(/CBSE 202[34] · 32/).waitFor();
    await p.goto(root + "#/chapter/H4");
    await p.getByRole("checkbox", { name: /Extra questions/ }).check();
    await p.getByText(/original Boardly archive exercises/).waitFor();
    await check(p, "extras");
    await select("Questions", "5");
    await click("Start 5 questions");
    await p.getByText("Boardly archive · Original practice").waitFor();
    await p.goto(root + "#/chapter/M14");
    await p.getByRole("checkbox", { name: /Extra questions/ }).check();
    await p.getByText(/6 original Boardly archive exercises/).waitFor();
    await p.getByText(/9 questions match/).waitFor();
    await p.getByRole("checkbox", { name: /Extra questions/ }).uncheck();
    await p.getByText(/3 questions match/).waitFor();
    await p.goto(root + "#/cases");
    await click("Menu");
    assert.equal(
      await p.locator('a[aria-label="Maps"]').first().getAttribute("href"),
      "https://mapsy-maps.vercel.app/",
    );
    await p.keyboard.press("Escape");
    await p.locator('a[href="#/cases/S2"]').click();
    await click("Start 1 question");
    await p.locator(".caseOr").waitFor();
    assert.equal(await p.locator(".casePart textarea").count(), 3);
    await check(p, "caseStudy");
    const answer = p.locator(".casePart textarea").last();
    await answer.fill("First draft");
    await p.getByRole("radio").last().check();
    assert.equal(await answer.inputValue(), "");
    await answer.fill("Alternate draft");
    await p.getByText(/answered · Saved/).waitFor();
    await p.reload();
    assert.equal(await answer.inputValue(), "Alternate draft");
    await p.getByRole("radio").first().check();
    assert.equal(await answer.inputValue(), "First draft");
    await click("Submit");
    await click("Submit answers");
    const casePrompt = new URL(
      await p
        .getByRole("link", { name: "Evaluate with ChatGPT" })
        .getAttribute("href"),
    ).searchParams.get("q");
    assert.match(casePrompt, /First draft/);
    assert.doesNotMatch(casePrompt, /Alternate draft/);
    // A fresh browser preference and an answer too long for a URL.
    await p.evaluate(() => localStorage.removeItem("boardly-prefs"));
    await p.reload();
    await click("Retry set");
    await p.locator("textarea").first().fill("Long answer ".repeat(500));
    await click("Finish practice");
    await click("Submit answers");
    await p.getByRole("link", { name: "Open ChatGPT" }).click();
    await guide.getByText(/too long/).waitFor();
    await check(p, "longPrompt");
    assert.equal(
      await guide
        .getByRole("link", { name: "Open ChatGPT" })
        .getAttribute("href"),
      "https://chatgpt.com/",
    );
    assert.ok(
      await guide.getByRole("link", { name: "Download prompt" }).isVisible(),
    );
    await click("Close");
    assert.equal(opened.length, 2);
    await p.goto(root + "#/cases");
    const completedCase = p.locator('a[href="#/cases/S2"]');
    await completedCase.getByText("1 / 1 done").waitFor();
    assert.equal(
      await completedCase
        .locator(".bar > div")
        .evaluate((el) => el.style.width),
      "100%",
    );
    await ctx.close();

    const multi = await browser.newPage({ viewport: { width, height: 915 } });
    multi.setDefaultTimeout(8000);
    await multi.goto(root);
    const press = (name) =>
      multi.getByRole("button", { name, exact: true }).click();
    await press("Quick quiz");
    await multi.locator("textarea").first().fill("Long answer ".repeat(500));
    await press("Next");
    await multi.locator("textarea").first().fill("Second answer");
    await press("Next");
    await press("Submit");
    await press("Submit answers");
    await multi.getByText("Paste B1 code for batch 1").click();
    await multi.getByText("Paste B1 code for batch 2").click();
    const batches = multi.locator(".batch");
    const codes = (
      await batches
        .locator('textarea[aria-label="Prompt"]')
        .evaluateAll((nodes) => nodes.map((node) => node.value))
    ).map((prompt) => prompt.match(/^B1\..+$/m)[0].replaceAll("SCORE", "1"));
    const first = batches.first();
    const second = batches.last();
    await first.getByRole("textbox").fill(codes[1]);
    await first.getByText("Import marks").click();
    assert.match(
      await first.getByRole("alert").innerText(),
      /This code is for batch 2/,
    );
    await first.getByRole("textbox").fill(codes[0]);
    await second.getByRole("textbox").fill(codes[1].replace(".2.", ".1."));
    await second.getByText("Import marks").click();
    await second.getByText("Use batch 2 code for review").click();
    assert.equal(await second.getByRole("textbox").inputValue(), codes[1]);
    await second.getByText("Import marks").click();
    await multi.getByText(/Batch 2 · AI-assisted · Saved/).waitFor();
    assert.equal(await first.getByRole("textbox").inputValue(), codes[0]);
    await first.getByText("Import marks").click();
    await multi.getByText(/Written marks saved/).waitFor();
    await multi.close();
    console.log("Passed practice, persistence, import and review at", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
