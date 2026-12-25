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
  let earned = 0,
    total = 0;
  for (const a of done) {
    const key = day(a.submitted!);
    for (const q of a.items) {
      if (answered(a, q)) {
        covered.add(q.id);
        days.set(key, (days.get(key) || 0) + 1);
      }
    }
    if (!tally(a).pending) {
      earned += tally(a).earned;
      total += tally(a).total;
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
    xp: covered.size * 10,
    average: total ? Math.round((100 * earned) / total) + "%" : "—",
  };
}
