import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const dir = "src/content/",
  target = dir + "generated/";
mkdirSync(target, { recursive: true });
const read = (file) => JSON.parse(readFileSync(dir + file + ".json", "utf8"));
const catalog = [],
  seen = new Set(),
  ids = new Set();
const hasText = (value) => typeof value === "string" && value.trim().length > 0;

for (const [subject, books] of Object.entries(read("books"))) {
  for (const [book, file] of Object.entries(books)) {
    const list = read(file);
    const extras = read("extras/" + file);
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
      assert(extras[id]?.length, "Missing extra questions in " + id);
      const extra = extras[id].map((q) => ({ ...q, extra: true }));
      const combined = [...questions, ...extra];
      writeFileSync(target + id + ".json", JSON.stringify(combined));
      const prompts = new Set();
      for (const q of combined) {
        if (q.parts || q.passage) {
          assert(!q.options && hasText(q.passage) && q.parts?.length, q.id);
          assert.equal(
            new Set(q.parts.map((p) => p.label)).size,
            q.parts.length,
          );
          assert(
            q.parts.every(
              (p) =>
                hasText(p.text) &&
                hasText(p.label) &&
                Number.isInteger(p.marks) &&
                p.marks > 0 &&
                (!("alternative" in p) || hasText(p.alternative)),
            ),
            q.id,
          );
          assert.equal(
            q.parts.reduce((n, p) => n + p.marks, 0),
            q.marks,
            q.id,
          );
        }
        if (q.source?.kind) {
          const { kind, page, file, number } = q.source;
          assert(
            !ids.has(q.id) &&
              /^[a-zA-Z0-9-]+$/.test(q.id) &&
              hasText(q.text) &&
              !prompts.has(q.passage ?? q.text),
            q.id,
          );
          ids.add(q.id);
          prompts.add(q.passage ?? q.text);
          assert(
            Number.isInteger(q.marks) && q.marks >= 1 && q.marks <= 6,
            q.id,
          );
          if (kind === "archive")
            assert(
              q.extra && q.id.startsWith("ARC-") && hasText(q.reference),
              q.id,
            );
          else if (kind === "original")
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
          (year < 2025
            ? (q.extra || q.parts) &&
              subject === "Social Science" &&
              [2023, 2024].includes(year)
            : [2025, 2026].includes(year)) &&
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
            !prompts.has(q.passage ?? q.text) &&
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
        prompts.add(q.passage ?? q.text);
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
        caseIds: questions.filter((q) => q.parts).map((q) => q.id),
        regularCount: questions.length,
        extraCount: extra.length,
        extraChallenges: extra.filter((q) => q.challenge).length,
        pastExtras: extra.filter((q) => !q.source.kind).length,
        ids: combined.map((q) => q.id),
      };
      catalog.push(item);
    }
  }
}
writeFileSync(dir + "catalog.json", JSON.stringify(catalog));
console.log(
  catalog.length + " chapters and units, " + ids.size + " unique questions",
);
