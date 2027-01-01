import test from "node:test";
import assert from "node:assert/strict";
import { chapters, questions, supplement } from "../src/content/index.ts";
import {
  newAttempt,
  submit,
  importMarks,
  makeCode,
  promptFor,
  tally,
  type Question,
} from "../src/engine.ts";
import {
  dailyQuestions,
  mastery,
  reviews,
  revisionQueue,
  notebookExplanations,
} from "../src/revisionLogic.ts";
import { mockPaper, papers } from "../src/mock.ts";
import { details } from "../src/stats.ts";
import { defaults, mergePreferences, parseBackup } from "../src/backup.ts";

const base = "https://example.org/boardly/";
const q = (await questions(chapters[0]))[0];
const other = (await questions(chapters[1]))[0];
function result(q: Question, day: number, marks: number) {
  const draft = newAttempt("Set", [q]);
  draft.answers[q.id] = "Working";
  const a = submit(draft, base);
  a.submitted = new Date(2026, 2, day, 16).getTime();
  a.scores[q.id] = { value: marks, via: "Manual" };
  return a;
}

test("spaced reviews reset on partial credit, retain corrections and ignore pending marks", () => {
  const missed = result(q, 2, q.marks - 0.5);
  const pending = result(q, 3, 0);
  pending.scores = {};
  assert.equal(revisionQueue(reviews([pending, missed])).length, 0);
  const marked = [missed];
  assert.equal(reviews(marked)[0].due, new Date(2026, 2, 3).getTime());
  for (const [i, interval] of [3, 7, 14, 0].entries()) {
    const t = 5 + i;
    marked.unshift(result(q, t, q.marks));
    const [r] = reviews(marked);
    assert.equal(r.lastMiss, missed);
    assert.equal(
      r.due,
      interval ? new Date(2026, 2, t + interval).getTime() : undefined,
    );
    assert.equal(mastery([r]).get(q.chapterId)?.earned, q.marks);
  }
  assert.equal(revisionQueue(reviews(marked)).length, 0);
  assert.equal(reviews([...marked, result(q, 12, 0)])[0].streak, 0);
});

test("daily quizzes rotate, prioritise due work and include previous successes", async () => {
  const now = new Date(2026, 2, 14, 8).getTime();
  const fresh = await dailyQuestions([], now);
  assert.equal(new Set(fresh.map((q) => q.subject)).size, 5);
  assert.deepEqual(fresh, await dailyQuestions([], now + 1000));
  assert.notDeepEqual(fresh, await dailyQuestions([], now + 86400000));
  const set = await dailyQuestions(
    reviews([result(q, 10, 0), result(other, 11, other.marks)]),
    now,
  );
  assert.equal(new Set(set.map((q) => q.id)).size, 5);
  assert.deepEqual(set.slice(0, 2), [q, other]);
  const a = newAttempt("Daily quiz", set, "Practice", 0, "daily");
  for (const item of set) if (!item.options) a.answers[item.id] = "Work";
  const done = submit(a, base);
  for (const [i, batch] of done.batches.entries()) {
    const p = promptFor(done, i, base);
    for (const id of batch)
      assert.ok(
        p.includes(JSON.stringify(set.find((q) => q.id === id)!.chapter)),
      );
  }
});

test("mock sheets match the five CBSE papers, with independent scores and manual marking", async () => {
  const attempts = [];
  for (const plan of papers) {
    const { items, total, name, minutes } = mockPaper(plan);
    const ai = plan.file === "AI";
    assert.equal(total, ai ? 50 : 80);
    assert.equal(minutes, ai ? 120 : 180);
    assert.equal(
      items.length,
      (
        {
          AI: 8,
          MathsStandard: 38,
          Science: 39,
          SocialScience: 38,
          EnglishL: 11,
        } as Record<string, number>
      )[plan.file],
    );
    for (const item of items) {
      assert.match(supplement(item)!.pdf, /SQP.pdf#page=[1-9]/);
      assert.match(supplement(item)!.scheme!, /MS.pdf$/);
    }
    const a = newAttempt(name, items, "Exam", minutes, "mock");
    a.answers[items[0].id] = "On paper";
    const done = submit(a, base);
    assert.equal(tally(done).pending, 1);
    const code = makeCode(done, 0, { [items[0].id]: "1" });
    assert.throws(() => importMarks(done, code), /marking scheme/);
    const marked = importMarks(done, code, "Manual");
    assert.equal(tally(marked).earned, 1);
    attempts.push(marked);
  }
  assert.equal(details(attempts).xp, 0);
  assert.equal(reviews(attempts).length, 0);
  const data = JSON.stringify({ attempts, prefs: defaults, version: 1 });
  assert.equal(
    JSON.stringify((await parseBackup(data)).attempts),
    JSON.stringify(attempts),
  );
});

test("restore validates saved work, ignores injected content and keeps local preferences", async () => {
  const a = newAttempt("Draft", [q]);
  const prefs = { ...defaults, saved: [q.id], notes: { [q.id]: "Compare" } };
  const snapshot = { attempts: [a], prefs };
  const decoded = await parseBackup(JSON.stringify(snapshot));
  assert.deepEqual(decoded.prefs, prefs);
  const current = {
    ...defaults,
    theme: "Dark",
    saved: [other.id],
    notes: { [q.id]: "Local" },
  };
  const merged = mergePreferences(current, prefs);
  assert.deepEqual(merged.saved, [other.id, q.id]);
  assert.equal(merged.notes[q.id], "Local");
  assert.equal(merged.theme, "Dark");
  a.items = [{ ...q, figure: "outside.png" }];
  assert.equal(
    (await parseBackup(JSON.stringify(snapshot))).attempts[0].items[0].figure,
    q.figure,
  );
  const bad = result(q, 3, q.marks + 1);
  for (const input of [
    {},
    { ...snapshot, version: 3 },
    { ...snapshot, attempts: [a, a] },
    { ...snapshot, prefs: { ...prefs, font: 500 } },
    ...[
      { ...a, index: 4 },
      { ...a, answers: { [q.id]: 42 } },
      { ...a, flags: ["unknown"] },
      bad,
      { ...bad, batches: [] },
      { ...bad, scores: { [q.id]: { value: "1", via: "Manual" } } },
    ].map((attempt) => ({ attempts: [attempt], prefs })),
  ]) {
    await assert.rejects(parseBackup(JSON.stringify(input)));
  }
});

test("every chapter including extras round-trips drafts and submissions", async () => {
  const attempts = [];
  for (const c of chapters) {
    const items = await questions(c);
    const a = newAttempt(c.title, items);
    for (const item of items) {
      if (item.options)
        assert.ok(item.reference || notebookExplanations[item.id]);
      a.answers[item.id] = item.options?.[0] ?? "Response";
    }
    const done = submit(a, base);
    attempts.push({ ...a, id: crypto.randomUUID() }, done);
  }
  const json = JSON.stringify({ attempts, prefs: defaults });
  assert.equal((await parseBackup(json)).attempts.length, attempts.length);
});

test("restore keeps both branches of a case draft and archived attempts", async () => {
  const item = (await questions(chapters.find((c) => c.id === "S2")!)).find(
    (q) => q.parts?.some((p) => p.alternative),
  )!;
  const part = item.parts!.find((p) => p.alternative)!;
  const a = newAttempt("Case study", [item]);
  a.cases = {
    [item.id]: { [part.label]: { first: "A", second: "B", useAlt: true } },
  };
  a.answers[item.id] = part.label + " (second option) B";
  const archive = {
    ...newAttempt("Old draft", [q]),
    items: [{ id: "R1", topic: "Water", text: "Earlier question", marks: 2 }],
  };
  const backup = JSON.stringify({
    prefs: { saved: [] },
    attempts: [archive, a],
  });
  const data = await parseBackup(backup);
  assert.deepEqual(data.attempts[0], archive);
  assert.deepEqual(data.attempts[1].cases, a.cases);
  await assert.rejects(parseBackup(backup.replace("option) B", "option) A")));
});

test("photo answers round-trip in local backups and reject unsafe imports", async () => {
  const attempt = newAttempt("Images", [q]);
  const jpg = new Blob([new Uint8Array([255, 216, 255, 224, 255, 217])], {
    type: "image/jpeg",
  });
  attempt.photos = { [q.id]: [jpg] };
  const result = submit(attempt, base);
  const backup = (photos: unknown) =>
    JSON.stringify({
      version: 1,
      prefs: defaults,
      attempts: [{ ...result, photos }],
    });
  const saved = await parseBackup(
    backup({ [q.id]: ["data:image/jpeg;base64,/9j/4P/Z"] }),
  );
  assert.deepEqual(
    await saved.attempts[0].photos?.[q.id][0].arrayBuffer(),
    await jpg.arrayBuffer(),
  );
  await assert.rejects(
    parseBackup(backup({ [q.id]: ["https://example.org/answer.jpg"] })),
  );
  await assert.rejects(
    parseBackup(backup({ other: ["data:image/jpeg;base64,/9j/4P/Z"] })),
  );
  await assert.rejects(
    parseBackup(
      backup({ [q.id]: Array(4).fill("data:image/jpeg;base64,/9j/4P/Z") }),
    ),
  );
});
