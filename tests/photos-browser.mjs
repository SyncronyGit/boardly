import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  for (const width of [390, 1366]) {
    const p = await browser.newPage({ viewport: { width, height: 850 } });
    p.setDefaultTimeout(7000);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    let uploads = 0,
      online = false;
    await p.route("**/functions/v1/answer-photos", async (route) => {
      const req = route.request();
      assert.equal(req.headers()["content-type"], "image/jpeg");
      assert.ok(req.postDataBuffer().length <= 1048576);
      uploads++;
      if (!online) return route.fulfill({ status: 429 });
      return route.fulfill({
        json: {
          url:
            new URL(req.url()).origin +
            "/storage/v1/object/sign/answer-photos/test.jpg?token=example&v=2",
        },
      });
    });
    await p.goto(process.env.BOARDLY_URL || "http://localhost:5173/boardly/");
    await click("Quick quiz");
    await click("Camera");
    await click("Take photo");
    await p.getByRole("button", { name: "Preview Page 1" }).waitFor();
    await p.getByText(/1 answered · Saved/).waitFor();
    await p.reload();
    await click("Preview Page 1");
    await p.getByRole("link", { name: "Save photo" }).waitFor();
    await click("Close");
    const file = p.locator("input[type=file][multiple]");
    const png = await p.locator(".photoThumb img").screenshot();
    await file.setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: png,
    });
    await click("Remove Page 2");
    await p.getByText(/1 answered · Saved/).waitFor();
    await click("Finish practice");
    await click("Submit answers");
    await p.getByText("Written evaluation").waitFor();
    assert.equal(uploads, 0);
    await click("Upload photos for ChatGPT");
    await p.getByText(/Couldn’t prepare all links/).waitFor();
    const prompt = p.locator('.batch textarea[aria-label="Prompt"]');
    assert.match(await prompt.inputValue(), /Wait for the student/);
    online = true;
    await click("Upload photos for ChatGPT");
    await p.getByText(/Photo links ready/).waitFor();
    assert.match(await prompt.inputValue(), /test.jpg\?token=example&v=2/);
    const message = await prompt.inputValue();
    const code = message.match(/^B1\..+$/m)[0].replace("SCORE", "1.5");
    const link = p.locator(".batch a.primary");
    const url = new URL(await link.getAttribute("href"));
    if (url.search)
      assert.equal(url.searchParams.get("q"), await prompt.inputValue());
    else assert.match(await p.locator(".batch").innerText(), /too long/);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.reload();
    assert.match(await prompt.inputValue(), /Wait for the student/);
    assert.equal(uploads, 2);
    const results = p.url();
    const settings = results.split("#")[0] + "#/settings";
    await p.goto(settings);
    const download = p.waitForEvent("download");
    await click("Export progress");
    const buffer = await readFile(await (await download).path());
    assert.match(String(buffer), /data:image\/jpeg;base64,/);
    assert.doesNotMatch(String(buffer), /token=example/);
    await click("Clear local data");
    await click("Delete everything");
    await p.waitForURL("**/#/");
    await p.goto(settings);
    await p.locator("input[type=file]").setInputFiles({
      name: "answer.json",
      mimeType: "application/json",
      buffer,
    });
    await click("Merge backup");
    await p.getByText(/Added 1 of 1 attempts/).waitFor();
    await p.goto(results);
    await p.locator("article.review .photoThumb img").waitFor();
    assert.ok(
      await p
        .locator("article.review .photoThumb img")
        .evaluate(async (img) => {
          await img.decode();
          return img.naturalWidth > 0;
        }),
    );
    await p.getByText("Paste a result code").click();
    const box = p.getByLabel(/Result code or return link/);
    await box.fill(code.replace("1.5", "99"));
    await click("Import marks");
    await p.getByText(/half-mark steps/).waitFor();
    await p.getByRole("button", { name: "Copy correction request" }).waitFor();
    await box.fill(
      "**" +
        code.toLowerCase() +
        "**\n[Return to website with results](" +
        results.split("#")[0] +
        "#/results?code=" +
        encodeURIComponent(code) +
        ")\nWould you like feedback?",
    );
    await click("Import marks");
    await p.getByText(/Written marks saved/).waitFor();
    await p.reload();
    await p.getByText(/Written marks saved/).waitFor();
    await p.close();
    console.log("Passed photo answers", width);
  }
} finally {
  await browser.close();
}
