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
  topic: "Land",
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
import { bank, topics } from "../src/content/index.ts";
test("chapter has unique, gradeable questions for each topic", () => {
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  for (const q of bank) {
    assert.ok(q.reference && q.topic && q.marks > 0 && q.text && q.difficulty);
    if (q.options) assert.ok(q.options[q.correct!]);
    else assert.ok(q.points?.length);
  }
  for (const t of topics) {
    assert.ok(bank.some((q) => q.topic === t && q.options));
    assert.ok(bank.some((q) => q.topic === t && !q.options));
  }
});
