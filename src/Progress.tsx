import { ChevronRight } from "lucide-react";
import { chapters, total as questionCount } from "./content";
import { tally, type Attempt } from "./engine";
import { details, duration } from "./stats";
import { Bar, Empty } from "./ui";
import { ImportCode } from "./Results";
import type { Start } from "./Chapters";
export function Progress({
  attempts,
  refresh,
  start,
}: {
  attempts: Attempt[];
  refresh: () => Promise<void>;
  start: Start;
}) {
  const s = details(attempts);
  const scores = new Map<string, { earned: number; maximum: number }>();
  for (const a of s.done) {
    if (a.activity === "mock" || tally(a).pending) continue;
    for (const q of a.items) {
      const id = q.chapterId;
      const marks = scores.get(id) ?? { earned: 0, maximum: 0 };
      marks.earned += a.scores[q.id].value;
      marks.maximum += q.marks;
      scores.set(id, marks);
    }
  }
  const data = chapters.flatMap((c) => {
    const marks = scores.get(c.id);
    return marks
      ? [{ c, pct: Math.round((100 * marks.earned) / marks.maximum) }]
      : [];
  });
  const weak = data.filter((x) => x.pct < 80).sort((a, b) => a.pct - b.pct)[0];
  return (
    <div className="stack">
      <section className="panel pad stack">
        <h2>Your study progress</h2>
        <div className="line flex-wrap">
          {[
            [s.covered.size + " / " + questionCount, "Answered"],
            [s.average, "Score"],
            [s.xp, "XP"],
            [Math.floor(s.xp / 100) + 1, "Level"],
          ].map(([v, l]) => (
            <div key={l}>
              <h2>{v}</h2>
              <small>{l}</small>
            </div>
          ))}
        </div>
        <Bar value={(100 * s.covered.size) / questionCount} />
        <small>
          Totals include optional extras. Each new question answered earns 10 XP
          once. Every 100 XP adds a level. Score includes fully marked sets,
          including unverified marks. Mock exams appear only in history.
        </small>
        <a className="textLink self-start" href="#/revision/heatmap">
          Chapter heatmap
        </a>
        {data.length > 0 && (
          <details>
            <summary>Marks by chapter</summary>
            {data.map((x) => (
              <p className="line" key={x.c.id}>
                <span>
                  {x.c.title}
                  <small className="block">{x.c.book}</small>
                </span>
                <strong>{x.pct + "%"}</strong>
              </p>
            ))}
          </details>
        )}
        {weak && (
          <button
            className="notice"
            onClick={() => {
              location.hash = "/chapter/" + weak.c.id;
            }}
          >
            <span>Review {weak.c.title}</span>
            <strong className="ml-auto">{weak.pct}%</strong>
            <ChevronRight size={18} />
          </button>
        )}
      </section>
      <details className="panel pad">
        <summary>Import a result code</summary>
        <ImportCode refresh={refresh} />
      </details>
      <h2>Attempt history</h2>
      {attempts.length ? (
        <div className="panel rows history">
          {attempts.map((a) => {
            const t = tally(a);
            return (
              <a
                href={"#/" + (a.submitted ? "results" : "study") + "/" + a.id}
                key={a.id}
              >
                <div className="chapterText">
                  <strong>{a.activity ? a.name : a.items[0].chapter}</strong>
                  <small>
                    {a.activity ? a.mode : a.items[0].book} ·{" "}
                    {new Date(a.submitted || a.created).toLocaleString()} ·{" "}
                    {duration(a.elapsed)}
                  </small>
                </div>
                <b className="ml-auto">
                  {!a.submitted
                    ? "Resume"
                    : t.pending
                      ? "Finish marking"
                      : t.earned + " / " + t.total}
                </b>
                <ChevronRight size={18} />
              </a>
            );
          })}
        </div>
      ) : (
        <Empty
          title="No attempts yet"
          body="Your drafts and submitted sets will appear here."
        />
      )}
    </div>
  );
}
