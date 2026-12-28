import { chapters, questions } from "./content/index.ts";
import { answered, caseAnswer, type Attempt, type Question } from "./engine.ts";
import { mockPaper, papers } from "./mock.ts";

export const defaults = {
  goal: 10,
  chapterId: "G1",
  saved: [] as string[],
  notes: {} as Record<string, string>,
  theme: "System",
  font: 16,
  reduce: false,
  evaluationIntroSeen: false,
};
export type Preferences = typeof defaults;
export type Backup = { attempts: Attempt[]; prefs: Preferences };

function valid(condition: unknown): asserts condition {
  if (!condition)
    throw Error(
      "This backup contains invalid Boardly data. Choose an unedited progress export.",
    );
}
function object(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function integer(n: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return (
    typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= max
  );
}
function preferences(input: unknown): Preferences {
  valid(object(input));
  const prefs = { ...defaults, ...input };
  const {
    goal,
    chapterId,
    saved,
    notes,
    theme,
    font,
    reduce,
    evaluationIntroSeen,
  } = prefs;
  valid(integer(goal, 1, 100) && chapters.some((c) => c.id === chapterId));
  valid(Array.isArray(saved) && saved.every((s) => typeof s === "string"));
  valid(
    object(notes) &&
      Object.entries(notes).every(
        ([k, v]) => /^[A-Za-z0-9-]+$/.test(k) && typeof v === "string",
      ),
  );
  valid(
    ["System", "Light", "Dark"].includes(theme) && [16, 18, 20].includes(font),
  );
  valid(
    typeof reduce === "boolean" && typeof evaluationIntroSeen === "boolean",
  );
  return {
    goal,
    chapterId,
    saved,
    notes,
    theme,
    font,
    reduce,
    evaluationIntroSeen,
  };
}

function checkAttempt(a: Attempt) {
  const ids = new Set(a.items.map((q) => q.id));
  const subset = (xs: string[]) =>
    Array.isArray(xs) &&
    new Set(xs).size === xs.length &&
    xs.every((id) => ids.has(id));
  valid(ids.size === a.items.length && integer(a.index, 0, a.items.length - 1));
  valid(
    a.activity || a.items.every((q) => q.chapterId === a.items[0].chapterId),
  );
  valid(typeof a.name === "string" && ["Practice", "Exam"].includes(a.mode));
  valid(
    integer(a.elapsed) &&
      integer(a.limit) &&
      (!a.limit || a.elapsed <= a.limit),
  );
  valid(
    integer(a.created, 1, 8640000000000000) &&
      (a.submitted === undefined || integer(a.submitted, 1, 8640000000000000)),
  );
  valid(
    subset(a.flags) &&
      subset(a.checked) &&
      object(a.answers) &&
      object(a.scores),
  );
  valid(subset(Object.keys(a.answers)) && subset(Object.keys(a.scores)));
  valid(Object.values(a.answers).every((v) => typeof v === "string"));
  if (a.cases !== undefined) {
    valid(object(a.cases) && subset(Object.keys(a.cases)));
    for (const [id, draft] of Object.entries(a.cases)) {
      const q = a.items.find((q) => q.id === id)!;
      valid(q.parts && object(draft));
      for (const [label, p] of Object.entries(draft)) {
        const part = q.parts.find((t) => t.label === label);
        valid(
          part &&
            object(p) &&
            typeof p.first === "string" &&
            typeof p.second === "string" &&
            typeof p.useAlt === "boolean" &&
            (!p.useAlt || part.alternative),
        );
      }
      valid(caseAnswer(q, draft) === (a.answers[id] ?? ""));
    }
  }
  valid(Array.isArray(a.batches));
  const written: string[] = [];
  for (const q of a.items) {
    const score = a.scores[q.id];
    if (q.options && answered(a, q)) valid(q.options.includes(a.answers[q.id]));
    if (a.checked.includes(q.id)) valid(q.options && answered(a, q));
    if (!a.submitted) {
      valid(score === undefined);
      continue;
    }
    if (q.options || !answered(a, q)) {
      valid(
        score?.via === "Local" &&
          score.value ===
            (q.options && a.answers[q.id] === q.options[q.correct!]
              ? q.marks
              : 0),
      );
    } else {
      written.push(q.id);
      if (score !== undefined)
        valid(
          (score?.via === "Manual" ||
            (a.activity !== "mock" && score?.via === "AI-assisted")) &&
            typeof score.value === "number" &&
            integer(score.value * 2, 0, 2 * q.marks),
        );
    }
  }
  for (const batch of a.batches) {
    valid(
      subset(batch) &&
        batch.length >= 1 &&
        batch.length <= (a.activity === "mock" ? 1 : 3),
    );
    valid(batch.every((id) => a.scores[id]?.via === a.scores[batch[0]]?.via));
  }
  valid(JSON.stringify(written) === JSON.stringify(a.batches.flat()));
}

export async function parseBackup(text: string): Promise<Backup> {
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    throw Error("Choose a Boardly progress JSON file.");
  }
  valid(
    object(input) &&
      object(input.prefs) &&
      Array.isArray(input.prefs.saved) &&
      (input.version === undefined || input.version === 1) &&
      Array.isArray(input.attempts),
  );
  const prefs = preferences(input.prefs);
  const attempts: Attempt[] = input.attempts;
  const ids = new Set<string>();
  const chapterById = new Map(
    chapters.flatMap((c) => c.ids.map((id) => [id, c] as const)),
  );
  const needed = new Set<(typeof chapters)[number]>();
  for (const a of attempts) {
    valid(
      object(a) &&
        typeof a.id === "string" &&
        /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(a.id) &&
        !ids.has(a.id),
    );
    ids.add(a.id);
    valid(
      Array.isArray(a.items) &&
        a.items.length &&
        a.items.every((q) => object(q) && typeof q.id === "string"),
    );
    valid(
      a.activity === undefined ||
        ["mock", "daily", "revision"].includes(a.activity),
    );
    if (a.activity === "mock") {
      const plan = papers.find((p) => p.subject === a.items[0].subject);
      valid(plan);
      const paper = mockPaper(plan);
      valid(
        a.mode === "Exam" &&
          a.limit === paper.minutes * 60 &&
          a.items.length === paper.items.length &&
          a.items.every((q, i) => q.id === paper.items[i].id),
      );
      a.items = paper.items;
    } else {
      // Retain retired questions in exports without rendering untrusted snapshots.
      if (a.items.some((q) => !chapterById.has(q.id) || !q.source)) {
        valid(
          !a.activity &&
            a.items.every(
              (q) => typeof q.text === "string" && integer(q.marks, 1),
            ),
        );
        valid(a.items.every((q) => !chapterById.has(q.id) || q.source));
        valid(
          typeof a.name === "string" &&
            integer(a.created, 1) &&
            object(a.answers) &&
            object(a.scores),
        );
        continue;
      }
      for (const q of a.items) needed.add(chapterById.get(q.id)!);
    }
  }
  // Only local catalogue data may supply active questions, links and figures.
  const bank = new Map<string, Question>();
  await Promise.all(
    [...needed].map(async (c) => {
      for (const q of await questions(c)) bank.set(q.id, q);
    }),
  );
  for (const a of attempts) {
    if (a.activity !== "mock") {
      if (a.items.some((q) => !chapterById.has(q.id) || !q.source)) continue;
      a.items = a.items.map((snapshot) => {
        const q = bank.get(snapshot.id);
        valid(
          q && q.marks === snapshot.marks && q.chapterId === snapshot.chapterId,
        );
        return q;
      });
    }
    checkAttempt(a);
  }
  return { attempts, prefs };
}

export function mergePreferences(
  current: Preferences | undefined,
  backup: Preferences,
) {
  if (!current) return backup;
  return {
    ...current,
    saved: [...new Set([...current.saved, ...backup.saved])],
    notes: { ...backup.notes, ...current.notes },
  };
}
