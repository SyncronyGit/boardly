import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const dir = "src/content/",
  target = dir + "generated/";
mkdirSync(target, { recursive: true });
const read = (file) => JSON.parse(readFileSync(dir + file + ".json", "utf8"));
const catalog = [],
  unavailable = [],
  seen = new Set(),
  ids = new Set();
const hasText = (value) => typeof value === "string" && value.trim().length > 0;

for (const [subject, books] of Object.entries(read("books"))) {
  for (const [book, file] of Object.entries(books)) {
    const list = read(file);
    assert(list.length, file);
    for (const [
      i,
      { id, title, note = "", unit, questions },
    ] of list.entries()) {
      assert(
        /^[A-Z]+[0-9]+$/.test(id) &&
          !seen.has(id) &&
          hasText(title) &&
          Array.isArray(questions),
        id,
      );
      seen.add(id);
      writeFileSync(target + id + ".json", JSON.stringify(questions));
      if (!questions.length) {
        unavailable.push({ id, subject, book, title, number: unit ?? i + 1 });
        continue;
      }
      const prompts = new Set();
      for (const q of questions) {
        if (q.source?.kind) {
          const { kind, page, file, number } = q.source;
          assert(
            !ids.has(q.id) &&
              /^[a-zA-Z0-9-]+$/.test(q.id) &&
              hasText(q.text) &&
              !prompts.has(q.text),
            q.id,
          );
          ids.add(q.id);
          prompts.add(q.text);
          assert(
            Number.isInteger(q.marks) && q.marks >= 1 && q.marks <= 6,
            q.id,
          );
          if (kind === "original")
            assert(
              q.id.startsWith("BL-") && hasText(q.reference) && q.challenge,
              q.id,
            );
          else {
            assert(
              Number.isInteger(page) &&
                page > 0 &&
                hasText(number) &&
                !q.reference,
              q.id,
            );
            if (kind === "bank")
              assert(
                file === "bank" &&
                  subject === "English" &&
                  q.id.startsWith("QB-"),
                q.id,
              );
            else
              assert(
                kind === "sample" &&
                  q.id.startsWith("SP26-") &&
                  file ===
                    {
                      "Social Science": "SocialScience",
                      Mathematics: "MathsStandard",
                      English: "EnglishL",
                      Science: "Science",
                      "AI (417)": "AI",
                    }[subject],
                q.id,
              );
          }
          if (q.options)
            assert(
              q.marks === 1 &&
                q.options.length === 4 &&
                new Set(q.options).size === 4 &&
                q.options.every(hasText) &&
                Number.isInteger(q.correct) &&
                q.options[q.correct],
              q.id,
            );
          continue;
        }
        const { year, paper, number, page, file, schemeFile } = q.source ?? {};
        const expected = {
          "Social Science": "32",
          Mathematics: "30",
          Science: "31",
          English: "2",
          "AI (417)": "104",
        }[subject];
        assert(
          [2025, 2026].includes(year) &&
            (year === 2026 ||
              ["Social Science", "Mathematics", "English"].includes(subject)),
          q.id,
        );
        assert(
          /^(104|\d+\/\d+\/[123])$/.test(paper) &&
            paper.split("/")[0] === expected,
          q.id,
        );
        assert(
          /^\d+(\([a-zA-Z]+\))?$/.test(number) &&
            Number.isInteger(page) &&
            page > 0 &&
            file.endsWith(".pdf") &&
            schemeFile.endsWith(".pdf"),
          q.id,
        );
        const key =
          "CB" +
          String(year).slice(-2) +
          "-" +
          paper.replaceAll("/", "-") +
          "-" +
          number.replace(/[()]/g, "");
        assert(q.id === key && !ids.has(key), q.id);
        ids.add(key);
        assert(
          hasText(q.text) &&
            !prompts.has(q.text) &&
            !/[\uE000-\uF8FF\uFFFD]|P\.T\.O\./.test(q.text),
          q.id,
        );
        assert(
          Number.isInteger(q.marks) &&
            q.marks >= 2 &&
            q.marks <= 6 &&
            !q.options &&
            !q.reference &&
            !q.points,
          q.id,
        );
        if (q.figure) {
          assert.equal(q.figure, "figures/" + key + ".png");
          assert(readFileSync("public/" + q.figure).length);
        }
        assert(q.challenge === undefined || q.challenge === true);
        prompts.add(q.text);
      }
      const item = {
        id,
        subject,
        book,
        unit: unit !== undefined,
        number: unit ?? i + 1,
        title,
        note,
        mcqs: questions.filter((q) => q.options).length,
        challenges: questions.filter((q) => q.challenge).length,
        ids: questions.map((q) => q.id),
      };
      catalog.push(item);
    }
  }
}
writeFileSync(dir + "unavailable.json", JSON.stringify(unavailable));
writeFileSync(dir + "catalog.json", JSON.stringify(catalog));
console.log(
  catalog.length + " chapters and units, " + ids.size + " unique questions",
);
