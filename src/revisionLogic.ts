import { chapters, questions } from "./content/index.ts";
import type { Attempt, Question, Score } from "./engine.ts";
import { day } from "./stats.ts";

export type Review = {
  q: Question;
  attempt: Attempt;
  score: Score;
  lastMiss?: Attempt;
  streak: number;
  due?: number;
  pending?: boolean;
};

// Local calendar days keep reviews due at midnight across daylight saving.
export function reviews(attempts: Attempt[]) {
  const records = new Map<string, Review>();
  const marked = attempts
    .filter((a) => a.submitted && a.activity !== "mock")
    .sort((a, b) => a.submitted! - b.submitted!);
  for (const attempt of marked) {
    for (const q of attempt.items) {
      const score = attempt.scores[q.id];
      const prev = records.get(q.id);
      if (!score) {
        // Keep the last known mark, but wait for a new score before another retry.
        if (prev) prev.pending = true;
        continue;
      }
      const missed = score.value < q.marks;
      const lastMiss = missed ? attempt : prev?.lastMiss;
      const streak = missed ? 0 : (prev?.streak ?? 0) + 1;
      const record: Review = { q, attempt, score, lastMiss, streak };
      if (lastMiss && streak < 4) {
        const due = new Date(attempt.submitted!);
        due.setHours(0, 0, 0, 0);
        due.setDate(due.getDate() + [1, 3, 7, 14][streak]);
        record.due = due.getTime();
      }
      records.set(q.id, record);
    }
  }
  return [...records.values()];
}

export function mastery(records: Review[]) {
  const totals = new Map<
    string,
    { count: number; earned: number; max: number }
  >();
  for (const { q, score } of records) {
    const t = totals.get(q.chapterId) ?? { count: 0, earned: 0, max: 0 };
    t.count++;
    t.earned += score.value;
    t.max += q.marks;
    totals.set(q.chapterId, t);
  }
  return totals;
}

export function revisionQueue(records: Review[]) {
  return records
    .filter((r) => !r.pending && r.due !== undefined)
    .sort((a, b) => a.due! - b.due! || a.streak - b.streak);
}

// Seed only the daily rotation. Once started, the saved attempt owns its set.
export async function dailyQuestions(records: Review[], now = Date.now()) {
  const selected = new Map<string, Question>();
  const known = new Set(records.map((r) => r.q.id));
  const totals = mastery(records);
  function rank(id: string) {
    let h = 0;
    for (const c of id + day(now))
      h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
    return h;
  }
  const queue = revisionQueue(records);
  const strong = records
    .filter((r) => !r.pending && r.streak > 0 && r.due === undefined)
    .sort((a, b) => rank(a.q.id) - rank(b.q.id));
  const add = (q: Question) => selected.set(q.id, q);
  for (const r of queue.filter((r) => r.due! <= now).slice(0, 2)) add(r.q);
  if (strong.length) add(strong[0].q);
  const accuracy = (id: string) => {
    const t = totals.get(id);
    return t ? t.earned / t.max : 0.8;
  };
  const available = chapters
    .filter((c) => c.ids.some((id) => !known.has(id)))
    .sort((a, b) => accuracy(a.id) - accuracy(b.id) || rank(a.id) - rank(b.id));
  const usedSubjects = new Set([...selected.values()].map((q) => q.subject));
  const diverse = available.filter((c) => {
    if (usedSubjects.has(c.subject)) return false;
    usedSubjects.add(c.subject);
    return true;
  });
  const targets = [
    ...diverse,
    ...available.filter((c) => !diverse.includes(c)),
  ];
  const picks = await Promise.all(
    targets.slice(0, 5 - selected.size).map(async (c) => {
      const pool = (await questions(c)).filter((q) => !known.has(q.id));
      const regular = pool.filter((q) => !q.extra);
      const options = regular.length ? regular : pool;
      return options[rank(c.title) % options.length];
    }),
  );
  picks.forEach(add);
  for (const { q } of [...queue, ...strong, ...records]) {
    if (selected.size >= 5) break;
    add(q);
  }
  return [...selected.values()];
}

// Boardly notes for sample-paper MCQs whose catalogue entries only have a key.
export const notebookExplanations: Record<string, string> = {
  "SP26-g-29":
    "If some workers leave and output stays the same, their labour was underused. Counting jobs alone hides this kind of unemployment.",
  "SP26-g-30":
    "Divide total income by population to find the mean. Two countries can have the same mean even when most income goes to a few people in one of them.",
  "SP26-g-31":
    "Transport moves raw materials to manufacturers. Retailers then help the factory reach buyers. Both services connect production to the market.",
  "SP26-g-32":
    "The Reserve Bank of India issues banknotes. The Government of India issues coins and the one-rupee note.",
  "SP26-g-33":
    "A farmer trading grain for shoes must find a shoemaker who wants grain. Money lets each person sell to one person and buy from another.",
  "SP26-s-1":
    "Each organism takes nutrients from a living host. Cuscuta is a parasitic plant, so it belongs with the animal parasites.",
  "SP26-s-2":
    "When oxygen is scarce, muscle cells convert pyruvate to lactic acid. The anaerobic breakdown of glucose releases a small amount of energy.",
  "SP26-s-3":
    "The medulla controls involuntary functions such as blood pressure. The cerebellum coordinates movement and balance.",
  "SP26-s-4":
    "Insulin from the pancreas helps lower blood glucose by promoting glucose uptake and storage. Too little insulin can leave more glucose in the blood.",
  "SP26-s-5":
    "A white parent contributes b. With a BB parent, every offspring is Bb and shows the dominant black trait. A Bb parent could also produce white offspring.",
  "SP26-s-6":
    "Ozone is toxic near the ground. In the stratosphere it absorbs harmful UV radiation, reducing skin cancer risk. CFCs damage that protective layer.",
  "SP26-s-7":
    "Most packaging plastics resist decomposition by microbes, so discarded plastic can persist and accumulate.",
  "SP26-s-8":
    "A gene codes for an enzyme involved in making a growth hormone. The enzyme’s activity can therefore affect plant height, explaining the assertion.",
  "SP26-s-9":
    "Energy decreases along the food chain, but persistent pesticides can become more concentrated. A top consumer can have the highest concentration through biomagnification.",
};
