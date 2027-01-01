import { date, details } from "../src/stats.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  newAttempt,
  caseAnswer,
  interleaveExtras,
  submit,
  tally,
  promptFor,
  parseCode,
  importMarks,
  makeCode,
  chatLink,
  evaluationLink,
} from "../src/engine.ts";
const base = "https://example.org/boardly/";
const items = ["a", "b", "c"].map((id, i) => ({
  id,
  chapterId: "G3",
  book: "Geography",
  chapter: "Water Resources",
  subject: "Social Science",
  text: "Test",
  source: {
    year: 2026,
    paper: "32/4/1",
    number: id,
    page: 1,
    file: "fixture",
    schemeFile: "fixture",
  },
  marks: i + 1,
  reference: "Example",
  ...(i ? { points: ["credit"] } : { options: ["A", "B"], correct: 1 }),
}));
const draft = newAttempt("Test", items);
draft.answers = { a: "B", b: "Rocks & rivers", c: "Test #2" };
const a = submit(draft, base);
const code = makeCode(a, 0, { b: "1.5", c: "3" });
test("evaluation puts the B1 code first and defers feedback", () => {
  const prompt = promptFor(a, 0, base);
  assert.match(prompt, /B1 code on the first line as plain text/);
  assert.match(prompt, /Would you like the reasoning behind these marks\?/);
  assert.match(prompt, /Only if the student asks, explain/);
});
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
  assert.equal(evaluationLink(promptFor(large, 0, base)), null);
  assert.equal(
    evaluationLink(promptFor(large, 1, base)),
    chatLink(promptFor(large, 1, base)),
  );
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
import {
  archives,
  citation,
  subjects,
  supplement,
} from "../src/content/index.ts";
test("each source type supports review and grading", async () => {
  assert.equal(subjects.length, 5);
  assert.equal(
    new Set(chapters.flatMap((c) => c.ids.map((id) => id.toLowerCase()))).size,
    total,
  );
  assert(findChapters("maths probability").length === 1);
  assert(findChapters("AI project cycle").length === 1);
  for (const c of chapters) {
    const bank = await questions(c);
    assert(bank.length);
    assert.deepEqual(
      bank.map((q) => q.id),
      c.ids,
    );
    const draft = newAttempt(c.title, bank);
    for (const [i, q] of bank.entries()) {
      assert.equal(q.chapterId, c.id);
      if (q.source.kind) {
        assert(citation(q).length);
        const links = supplement(q);
        if (q.source.kind === "original" || q.source.kind === "archive") {
          assert.equal(links, undefined);
          assert(q.reference && (q.challenge || q.extra));
        } else {
          assert(links);
          assert.equal(new URL(links.pdf).hostname, "cbseacademic.nic.in");
          assert.equal(new URL(links.pdf).hash, "#page=" + q.source.page);
          assert.equal(!!links.scheme, q.source.kind === "sample");
        }
        if (q.options) {
          draft.answers[q.id] = q.options[q.correct!];
          continue;
        }
        draft.answers[q.id] = "Attempt";
        continue;
      }
      assert(!q.points && !q.reference && !q.options);
      assert.match(citation(q), /^CBSE 202[3-6] · /);
      const { paper, scheme } = archives(q);
      assert(
        paper.url.includes("/" + q.source.year + "/X/") &&
          scheme.includes("/" + q.source.year + "/X/"),
      );
      assert.equal(new URL(scheme).hostname, "www.cbse.gov.in");
      assert(!scheme.includes("undefined"));
      if (i && i !== c.regularCount) assert(q.marks <= bank[i - 1].marks);
      draft.answers[q.id] = "Attempt";
    }
    let a = submit(draft, base);
    for (const q of bank)
      if (q.options) assert.equal(a.scores[q.id].value, q.marks);
    for (const [i, ids] of a.batches.entries()) {
      const prompt = promptFor(a, i, base);
      assert.match(prompt, /official marking scheme is not included/);
      for (const id of ids) assert(prompt.includes(id));
      const result = makeCode(
        a,
        i,
        Object.fromEntries(ids.map((id) => [id, "1"])),
      );
      const reply =
        result.toLowerCase() +
        "\n" +
        base +
        "#/RESULTS?CODE=" +
        result.toUpperCase();
      const imported = importMarks(a, reply);
      for (const id of ids) assert.equal(imported.scores[id].value, 1);
      a = importMarks(a, result, "Manual");
    }
    assert.equal(tally(a).pending, 0);
  }
});
test("attempts stay inside a single chapter", async () => {
  const qs = await Promise.all(chapters.slice(0, 2).map(questions));
  assert.throws(() => newAttempt("mix", qs.flat()), /one chapter/);
});
test("every chapter offers separate extras while regular counts stay intact", async () => {
  assert.equal(chapters.length, 102);
  assert.equal(
    chapters.reduce((n, c) => n + c.regularCount, 0),
    348,
  );
  const sst = chapters.filter((c) => c.subject === "Social Science");
  assert.equal(sst.length, 22);
  assert.equal(sst.flatMap((c) => c.ids).length, 1015);
  for (const chapter of chapters) {
    const bank = await questions(chapter);
    assert(chapter.extraCount > 0);
    assert(bank.slice(0, chapter.regularCount).every((q) => !q.extra));
    assert(
      bank
        .slice(chapter.regularCount)
        .every(
          (q) =>
            q.extra &&
            (q.source.kind === "archive" ||
              (!q.source.kind && [2023, 2024].includes(q.source.year))),
        ),
    );
  }
});

test("cases stay in their chapters and send only the selected answers", async () => {
  const cases = chapters.filter((c) => c.caseIds.length);
  assert.equal(cases.length, 16);
  assert.equal(cases.flatMap((c) => c.caseIds).length, 23);
  for (const c of cases) {
    const list = (await questions(c)).filter((q) => q.parts);
    assert.deepEqual(
      list.map((q) => q.id),
      c.caseIds,
    );
    for (const q of list) {
      assert(q.parts);
      assert.equal(caseAnswer(q, {}), "");
      assert.equal(
        q.parts.reduce((sum, p) => sum + p.marks, 0),
        q.marks,
      );
      for (const { label, alternative } of q.parts) {
        if (!alternative) continue;
        const part = { first: "red", second: "blue", useAlt: true };
        assert.equal(
          caseAnswer(q, { [label]: part }),
          label + " (second option) blue",
        );
        part.useAlt = false;
        assert.equal(
          caseAnswer(q, { [label]: part }),
          label + " (first option) red",
        );
      }
    }
  }
});
test("extras alternate with regular questions without losing the longer tail", () => {
  const extras = items.map((q) => ({ ...q, id: q.id + "x", extra: true }));
  assert.deepEqual(
    interleaveExtras([...items, ...extras.slice(0, 1)]).map((q) => q.id),
    ["a", "ax", "b", "c"],
  );
  assert.deepEqual(interleaveExtras(extras), extras);
});

test("only the first submission earns XP, repeats keep streaks alive", () => {
  const on = (offset: number) => ({ ...a, submitted: date(offset).getTime() });
  const s = details([on(-1), draft, on(-5), on(-4), on(-6)]);
  assert.equal(s.xp, 30);
  assert.deepEqual([...s.xpByDay], [[date(-6).toDateString(), 30]]);
  assert.equal(s.streak, 1);
  assert.equal(s.longest, 3);
  assert.equal(details([on(-1), on(0)]).streak, 2);
  assert.equal(details([on(-2)]).streak, 0);
  assert.equal(details([draft]).xp, 0);
});

test("photo-only answers stay pending in isolated batches and preserve signed links", () => {
  const attempt = newAttempt("Images", items);
  attempt.photos = { a: [new Blob()], b: [new Blob(), new Blob()] };
  attempt.answers = { c: "Next answer" };
  const result = submit(attempt, base);
  assert.deepEqual(result.batches, [["b"], ["c"]]);
  assert.equal(result.scores.a.value, 0);
  assert.equal(tally(result).pending, 2);
  const manual = promptFor(result, 0, base);
  assert.match(manual, /Wait for the student/);
  const links = [
    "https://example.org/a.jpg?t=x%2F&k=2",
    "https://example.org/b.jpg?t=y",
  ];
  const prompt = promptFor(result, 0, base, links);
  assert.ok(prompt.includes(links.join(" ")));
  assert.equal(new URL(chatLink(prompt)).searchParams.get("q"), prompt);
  assert.doesNotMatch(promptFor(result, 1, base), /photo page|a.jpg/);
  assert.equal(
    importMarks(result, makeCode(result, 0, { b: "1.5" }), "AI-assisted").scores
      .b.value,
    1.5,
  );
});

test("B1 imports tolerate ChatGPT formatting, matching full replies and explicit maxima", () => {
  const link = base + "#/results?code=" + encodeURIComponent(code);
  const formatted = code
    .replace("b:1.5,c:3", "b: 1.5, c: 3")
    .replaceAll("-", "‑");
  for (const reply of [
    "**" + formatted + "**",
    "Code: `" + code + "`",
    "```text\n" + code + "\n```",
    code +
      "\n[Return to website with results](" +
      link +
      ")\nWould you like feedback?",
    link + "&utm_source=chatgpt.com",
    code.replace("b:1.5,c:3", "b:1.5/2,c:3/3"),
  ])
    assert.deepEqual(importMarks(a, reply), importMarks(a, code));
  for (const bad of [
    link + "&code=" + code,
    code + "\n[Return](" + link.replace("1.5", "0") + ")",
    code.replace("1.5", "1.5/3"),
    code.replace("1.5", "1.5/2/2"),
    code.replace("1.5", "2.5/2"),
  ])
    assert.throws(() => importMarks(a, bad));
});

test("a wrong batch number suggests only the exact ordered question match and never saves it", () => {
  const split = submit(
    { ...draft, photos: { b: [new Blob()], c: [new Blob()] } },
    base,
  );
  const correct = makeCode(split, 1, { c: "3" });
  const wrong = correct.replace(".2.c:", ".1.c:");
  assert.throws(
    () => importMarks(split, wrong),
    (e: any) => e.suggestion === correct && e.target === 1,
  );
  assert.throws(
    () => importMarks(split, wrong.replace("c:", "other:")),
    (e: any) => !e.suggestion && e.message.includes("expects b"),
  );
  assert.equal(tally(split).pending, 2);
  assert.equal(importMarks(split, correct).scores.c.value, 3);
});
