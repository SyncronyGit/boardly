import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const root = process.env.BOARDLY_URL || "http://localhost:5173/boardly/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
const errors = [];
async function check(page, name) {
  await page.waitForTimeout(350);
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
    ctx.setDefaultTimeout(4500);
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
    await click("Edit daily goal");
    await p.getByRole("spinbutton").fill("3");
    await click("Save goal");
    await click("Quick quiz");
    await p.getByRole("button", { name: /Community/ }).click();
    await click("Check answer");
    await click("Bookmark");
    await click("Flag for review");
    await check(p, "choice");
    await click("Next");
    await p.locator("textarea").fill("Potential wind power, install turbines.");
    await p.getByText(/answered · Saved/).waitFor();
    await p.reload();
    assert.match(await p.locator("textarea").inputValue(), /wind/);
    await click("Pause");
    await p.getByText("Save and exit", { exact: true }).click();
    await click("Resume practice");
    await check(p, "write");
    await click("Next");
    await p.locator("textarea").fill("Affordable and accessible.");
    await click("Submit");
    await click("Submit answers");
    const link = await p
      .getByRole("link", { name: "Evaluate with ChatGPT" })
      .getAttribute("href");
    const prompt = new URL(link).searchParams.get("q");
    assert.match(prompt, /Potential wind power/);
    const url = prompt
      .split("with results](")[1]
      .split(")")[0]
      .replace("SCORE", "1.5")
      .replace("SCORE", "2");
    assert.ok(url.startsWith(root + "#/results?code="));
    await check(p, "pending");
    const foreign = await browser.newPage();
    await foreign.goto(url);
    await foreign.getByText(/Attempt not found/).waitFor();
    await foreign.close();
    const r = await ctx.newPage();
    await r.goto(url.replace("R3:1.5", "R3:9"));
    await r.getByText(/half-mark steps/).waitFor();
    await r.goto(url);
    await r.getByText("4.5 / 6 · 75%").waitFor();
    await check(r, "result");
    await r.goto(url);
    await r.getByText(/already saved/).waitFor();
    await r.close();
    await p.goto(root + "#/progress");
    await p.reload();
    await p.getByRole("heading", { name: "75%", exact: true }).waitFor();
    await check(p, "progress");
    await p.goto(root + "#/bookmarks");
    await p.getByText(/Practise saved/).waitFor();
    await p.goto(root + "#/practice/write");
    await check(p, "custom");
    await p.getByRole("combobox", { name: /Questions/ }).selectOption("1");
    await p.getByRole("combobox", { name: /Mode/ }).selectOption("Exam");
    await click("Start 1 question");
    await p.locator("textarea").fill("Test");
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
    await p.getByText("Question 1 of 30", { exact: true }).waitFor();
    await click("Bookmark");
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await p.reload();
    await p.locator(".heroCopy").getByText("Probability").waitFor();
    await click("Resume practice");
    await p.getByRole("heading", { name: "Probability" }).waitFor();
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await p.goto(root + "#/bookmarks");
    await p.getByRole("heading", { name: "Probability" }).waitFor();
    assert.equal(
      await p.getByRole("button", { name: /Practise saved questions/ }).count(),
      2,
    );
    await p.goto(root + "#/practice/write");
    await select("Subject", "Science");
    await select("Chapter", "S11");
    await p.getByText(/See CBSE Unit IV/).waitFor();
    assert.equal(
      await p.getByRole("combobox", { name: "Question type" }).inputValue(),
      "Written",
    );
    await click("Start 5 questions");
    await p.locator("textarea").waitFor();
    await p.getByRole("heading", { name: "Electricity" }).waitFor();
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await select("Subject", "English");
    await select("Book", "Words and Expressions II");
    await p
      .locator(".chapterRow")
      .filter({ hasText: "Glimpses of India" })
      .click();
    await p.getByText(/Words and Expressions II · Unit 7/).waitFor();
    await click("Start practice");
    await p.getByText("Question 1 of 8", { exact: true }).waitFor();
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await click("Search all chapters");
    await p.getByRole("searchbox").fill("AI project cycle");
    await p.locator(".chapterRow").filter({ hasText: "Revisiting AI" }).click();
    await click("Start practice");
    await p.getByText("Question 1 of 18", { exact: true }).waitFor();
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
    await click("Resume practice");
    await p
      .getByRole("heading", { name: "Resources and Development" })
      .waitFor();
    await p.getByRole("button", { name: /Community/, pressed: true }).waitFor();
    await click("Save and exit");
    await p.waitForURL("**/#/");
    await ctx.close();
    console.log("Passed practice, persistence, import and review at", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
