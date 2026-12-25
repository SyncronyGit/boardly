import test from "node:test";
import assert from "node:assert/strict";
import {
  newAttempt,
  submit,
  tally,
  promptFor,
  parseCode,
  importMarks,
  makeCode,
  chatLink,
} from "../src/engine.ts";
const base = "https://example.org/boardly/";
const items = ["a", "b", "c"].map((id, i) => ({
  id,
  chapterId: "G3",
  book: "Geography",
  chapter: "Water Resources",
  subject: "Social Science",
  text: "Test",
  difficulty: "Easy",
  marks: i + 1,
  reference: "Example",
  ...(i ? { points: ["credit"] } : { options: ["A", "B"], correct: 1 }),
}));
const draft = newAttempt("Test", items);
draft.answers = { a: "B", b: "Rocks & rivers", c: "Test #2" };
const a = submit(draft, base);
const code = makeCode(a, 0, { b: "1.5", c: "3" });
test("round trip keeps IDs, subpath, partial credit and objective score", () => {
  for (const root of [
    base,
    "http://localhost:5173/",
    "https://study.example.com/",
  ]) {
    const p = promptFor(a, 0, root + "?test=1#/study");
    assert.equal(new URL(chatLink(p)).searchParams.get("q"), p);
    const url = p
      .split("with results](")[1]
      .split(")")[0]
      .replace("SCORE", "1.5")
      .replace("SCORE", "3");
    assert.equal(url, root + "#/results?code=" + code);
    assert.deepEqual(parseCode(url), parseCode(code));
    const saved = importMarks(a, url);
    assert.deepEqual(tally(saved), {
      total: 6,
      earned: 5.5,
      pending: 0,
      percent: 92,
    });
    assert.throws(() => importMarks(saved, code));
  }
});
test("rejects malformed, mismatched, excessive, missing and swapped answers", () => {
  for (const bad of [
    "c:1,b:1",
    "b:2,c:4",
    "b:1.25,c:1",
    "b:1",
    "b:-1,c:0",
    "b:NaN,c:2",
    "b:1,b:1",
    "b:1,c:2:1",
    "b:1,c:",
  ]) {
    assert.throws(() => importMarks(a, code.replace("b:1.5,c:3", bad)));
  }
  assert.throws(() => importMarks(a, code.replace(a.id, crypto.randomUUID())));
  assert.throws(() => importMarks(a, code.replace(".1.", ".2.")));
  assert.equal(tally(a).pending, 2);
});
test("batches long answers and counts blanks locally", () => {
  const large = submit(
    { ...draft, answers: { b: "x".repeat(6000), c: "ok" } },
    base,
  );
  assert.equal(large.batches.length, 2);
  assert.equal(large.scores.a.value, 0);
  assert.equal(
    tally(importMarks(large, makeCode(large, 1, { c: "2" }), "Manual")).pending,
    1,
  );
});
import {
  chapters,
  questions,
  findChapters,
  total,
} from "../src/content/index.ts";
test("chapter library, loading and grading context", async () => {
  assert.equal(
    chapters.filter((c) => c.subject === "Social Science").length,
    22,
  );
  assert.equal(new Set(chapters.flatMap((c) => c.ids)).size, total);
  for (const c of chapters) {
    const bank = await questions(c);
    assert.deepEqual(
      bank.map((q) => q.id),
      c.ids,
    );
    assert(bank.every((q) => q.chapterId === c.id && q.chapter === c.title));
    const written = bank.find((q) => !q.options)!;
    const a = newAttempt(c.title, [written]);
    a.answers[written.id] = "Test";
    const p = promptFor(submit(a, base), 0, base);
    assert(p.includes(c.subject) && p.includes(c.title) && p.includes(c.book));
  }
  assert.equal(findChapters("NATIONALISM india")[0].id, "H2");
  assert.equal(findChapters("a non-existent chapter").length, 0);
  assert.throws(() =>
    newAttempt("Mixed", [items[0], { ...items[1], chapterId: "C2" }]),
  );
});
test("all chapter choices and rubrics can be marked, without mixing chapters", async () => {
  const seen = new Set<string>();
  for (const c of chapters) {
    const items = await questions(c);
    const a = newAttempt(c.title, items);
    for (const q of items) {
      assert(!seen.has(q.text), q.id);
      seen.add(q.text);
      assert(!("topic" in q));
      a.answers[q.id] = q.options?.[q.correct!] ?? "Test";
    }
    let marked = submit(a, base);
    assert.equal(tally(marked).pending, items.length - c.objectives);
    for (const [index, ids] of marked.batches.entries()) {
      const marks = Object.fromEntries(
        ids.map((id) => [id, String(items.find((q) => q.id === id)!.marks)]),
      );
      marked = importMarks(marked, makeCode(marked, index, marks), "Manual");
    }
    assert.equal(tally(marked).percent, 100);
  }
  assert.equal(seen.size, total);
});
test("all five subjects and the workbook numbering are available", () => {
  const subjects = [...new Set(chapters.map((c) => c.subject))];
  assert.deepEqual(subjects, [
    "Social Science",
    "Mathematics",
    "Science",
    "English",
    "AI (417)",
  ]);
  assert.deepEqual(
    subjects.map((s) => chapters.filter((c) => c.subject === s).length),
    [22, 14, 14, 40, 12],
  );
  assert.deepEqual(
    chapters.filter((c) => c.id.startsWith("W")).map((c) => c.number),
    [1, 2, 3, 4, 7, 8, 9, 10, 11],
  );
  assert.equal(findChapters("maths chapter 3")[0].id, "M3");
  assert.equal(findChapters("civics federalism")[0].id, "C2");
  assert.equal(findChapters("AI").length, 12);
  assert.equal(findChapters("AI project cycle")[0].id, "A1");
  assert.equal(findChapters("thief's story")[0].id, "B2");
});
