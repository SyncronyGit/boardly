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
    assert(list.length, file);
    for (const [
      i,
      { id, title, note = "", unit, questions },
    ] of list.entries()) {
      assert(
        /^[A-Z]+[0-9]+$/.test(id) &&
          !seen.has(id) &&
          hasText(title) &&
          questions.length,
        id,
      );
      seen.add(id);
      const prompts = new Set();
      for (const q of questions) {
        assert(!ids.has(q.id) && /^[A-Za-z0-9-]+$/.test(q.id), q.id);
        ids.add(q.id);
        assert(
          hasText(q.text) &&
            !prompts.has(q.text) &&
            hasText(q.reference) &&
            Number.isInteger(q.marks) &&
            q.marks > 0 &&
            ["Easy", "Moderate", "Challenging"].includes(q.difficulty),
          q.id,
        );
        prompts.add(q.text);
        if (q.options) {
          assert(
            q.options.length === 4 &&
              new Set(q.options).size === 4 &&
              q.options.every(hasText) &&
              Number.isInteger(q.correct) &&
              q.options[q.correct],
            q.id,
          );
        } else assert(q.points?.length && q.points.every(hasText), q.id);
      }
      const objectives = questions.filter((q) => q.options).length;
      assert(
        objectives >= 1 && questions.length - objectives >= 2,
        "Quick quiz needs an MCQ and two written questions in " + title,
      );
      const item = {
        id,
        subject,
        book,
        unit: unit !== undefined,
        number: unit ?? i + 1,
        title,
        note,
        ids: questions.map((q) => q.id),
        objectives,
      };
      catalog.push(item);
      writeFileSync(target + id + ".json", JSON.stringify(questions));
    }
  }
}
writeFileSync(dir + "catalog.json", JSON.stringify(catalog));
console.log(
  catalog.length + " chapters and units, " + ids.size + " unique questions",
);
