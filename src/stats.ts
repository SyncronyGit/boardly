import { answered, tally, type Attempt } from "./engine.ts";
export const day = (t: number) => new Date(t).toDateString();
export const date = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
};
export const duration = (sec: number) =>
  [Math.floor(sec / 60), sec % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
export function details(attempts: Attempt[]) {
  const done = attempts.filter((a) => a.submitted);
  const covered = new Set<string>();
  const days = new Map<string, number>();
  const xpByDay = new Map<string, number>();
  let longest = 0,
    run = 0;
  let earned = 0,
    total = 0;
  // Credit each question on its earliest submission, regardless of storage order.
  for (const a of [...done].sort((a, b) => a.submitted! - b.submitted!)) {
    const key = day(a.submitted!);
    if (a.activity === "mock") continue;
    for (const q of a.items) {
      if (answered(a, q)) {
        if (!covered.has(q.id)) {
          covered.add(q.id);
          xpByDay.set(key, (xpByDay.get(key) ?? 0) + 10);
        }
        if (!days.has(key)) {
          // Compare local calendar dates, including across daylight saving changes.
          const previous = new Date(a.submitted!);
          previous.setDate(previous.getDate() - 1);
          run = days.has(previous.toDateString()) ? run + 1 : 1;
          longest = Math.max(longest, run);
        }
        days.set(key, (days.get(key) || 0) + 1);
      }
    }
    const score = tally(a);
    if (!score.pending) {
      earned += score.earned;
      total += score.total;
    }
  }
  const today = days.get(day(Date.now())) || 0;
  let streak = 0;
  while (days.has(date((today ? 0 : -1) - streak).toDateString())) streak++;
  return {
    done,
    covered,
    days,
    today,
    streak,
    longest,
    xpByDay,
    xp: [...xpByDay.values()].reduce((sum, n) => sum + n, 0),
    average: total ? Math.round((100 * earned) / total) + "%" : "—",
  };
}
