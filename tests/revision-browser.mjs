import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
const base = process.env.BOARDLY_URL || "http://localhost:5173/boardly/";
const errors = [];
try {
  for (const width of [390, 1366, 320]) {
    const ctx = await browser.newContext({
      viewport: { width, height: 915 },
      colorScheme: width === 390 ? "light" : "dark",
      reducedMotion: "reduce",
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    async function check(name) {
      await p.waitForTimeout(100);
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        name + " overflow",
      );
      if (process.env.CAPTURE)
        await p.screenshot({
          path: process.env.CAPTURE + "/" + name + width + ".png",
        });
      if (process.env.AUDIT) {
        if (!(await p.evaluate(() => !!window.axe)))
          await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
        const issues = await p.evaluate(async () =>
          (await axe.run()).violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target).slice(0, 3),
          ]),
        );
        if (issues.length) errors.push([width, name, issues]);
      }
    }
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const go = (path) => p.goto(base + "#/" + path);
    const finish = async (name = "Finish practice") => {
      await btn(name).click();
      await btn("Submit answers").click();
      await p.getByText("Answer review", { exact: true }).waitFor();
    };
    if (width === 320)
      await p.addInitScript(() => {
        if (!localStorage.getItem("boardly-prefs"))
          localStorage.setItem("boardly-prefs", '{"font":20}');
      });
    await p.goto(base);
    await p.locator('.quick a[href="#/revision"]').click();
    await btn("Start daily quiz").waitFor();
    await check("revision");
    await btn("Start daily quiz").click();
    await p.getByText("Question 1 of 5").waitFor();
    await btn("Bookmark").click();
    await btn("Next").click();
    await btn("Save and exit").click();
    await p.waitForURL("**/#/");
    await go("revision");
    await p.getByText("Resume daily quiz").click();
    await p.getByText("Question 2 of 5").waitFor();
    await finish();
    await btn("Retry missed questions").waitFor();
    await p.getByText("Open mistake notebook").click();
    await p.locator("summary").first().click();
    await p.getByLabel("My notes").first().fill("Check units");
    await p.reload();
    await p.locator("summary").first().click();
    assert.equal(
      await p.getByLabel("My notes").first().inputValue(),
      "Check units",
    );
    await check("notebook");
    await go("revision/smart");
    await p.getByText(/Practise early/).waitFor();
    await check("smart");
    await p.getByText(/Practise early/).click();
    await p.getByText("Question 1 of 5").waitFor();
    await btn("Save and exit").click();
    await p.waitForURL("**/#/");
    await go("revision/heatmap");
    await p.locator(".heatCell").first().waitFor();
    const colors = await p.evaluate(() =>
      [...document.querySelectorAll(".heatKey i")].map(
        (el) => getComputedStyle(el).backgroundColor,
      ),
    );
    assert.equal(new Set(colors).size, 4);
    assert.equal(
      await p
        .locator('.heatCell[data-level="1"]')
        .first()
        .evaluate((e) => getComputedStyle(e).backgroundColor),
      colors[1],
    );
    await check("heatmap");
    await btn("Chapter list").click();
    await p
      .getByText(/1 marked/)
      .first()
      .waitFor();
    await check("chapterScores");
    await go("revision/formulas");
    await btn("Science").click();
    await p.getByRole("searchbox").fill("resistance");
    await p.getByText(/V = IR/).waitFor();
    await check("formula");
    await p.getByText("Practise this chapter").first().click();
    await p.waitForURL("**/#/chapter/S11");
    await go("revision/mocks");
    await p.getByText("Mathematics Standard", { exact: true }).first().click();
    await check("mocks");
    await btn("Start timed exam").click();
    await p.getByText("Response 1 of 38").waitFor();
    assert.equal(await btn("Pause").count(), 0);
    await p.getByLabel("Your answer").fill("On paper");
    await check("timed");
    await p.reload();
    assert.equal(await p.getByLabel("Your answer").inputValue(), "On paper");
    await finish("Finish exam");
    await p.getByRole("spinbutton").fill("1");
    await btn("Save mark").click();
    await p.getByText("1 fully correct").waitFor();
    assert.equal(await p.getByText("Evaluate with ChatGPT").count(), 0);
    await check("marked");
    await go("settings");
    await check("backup");
    const download = p.waitForEvent("download");
    await btn("Export progress").click();
    const buffer = await readFile(await (await download).path());
    const restore = async (buffer) =>
      p
        .locator("input[type=file]")
        .setInputFiles({
          name: "export.json",
          mimeType: "application/json",
          buffer,
        });
    await restore(Buffer.from("{}"));
    await p.getByRole("alert").waitFor();
    await restore(buffer);
    await btn("Cancel").click();
    await restore(buffer);
    await btn("Merge backup").click();
    await p.getByText(/Added 0 of 3 attempts/).waitFor();
    await btn("Clear local data").click();
    await btn("Delete everything").click();
    await p.waitForURL("**/#/");
    await go("settings");
    await restore(buffer);
    await btn("Merge backup").click();
    await p.getByText(/Added 3 of 3 attempts/).waitFor();
    await go("revision/notebook");
    await p.locator("summary").first().click();
    assert.equal(
      await p.getByLabel("My notes").first().inputValue(),
      "Check units",
    );
    await go("revision");
    await p.getByText("See results").click();
    await p.getByText("Answer review").waitFor();
    await go("revision/mocks");
    await p.getByText("AI (417)", { exact: true }).last().click();
    await btn("Start timed exam").click();
    await p.getByText("Response 1 of 8").waitFor();
    await p.clock.setFixedTime(new Date(Date.now() + 7210000));
    await p.reload();
    await p.getByText("Answer review").waitFor();
    await ctx.close();
    console.log("Passed revision, timed mocks and restore at", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
