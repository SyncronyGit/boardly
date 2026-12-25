import { ChevronRight } from "lucide-react";
import { bank, topics } from "./content";
import { tally, type Attempt } from "./engine";
import { details, duration } from "./stats";
import { Bar, Empty } from "./ui";
import { ImportCode } from "./Results";
import type { Start } from "./Topics";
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
  const data = topics.map((t) => {
    const items = s.done.flatMap((a) =>
      a.items
        .filter((q) => q.topic === t && a.scores[q.id])
        .map((q) => ({ max: q.marks, value: a.scores[q.id].value })),
    );
    const total = items.reduce((sum, i) => sum + i.max, 0);
    return {
      t,
      pct: total
        ? Math.round((items.reduce((sum, i) => sum + i.value, 0) * 100) / total)
        : null,
    };
  });
  const weak = data
    .filter((x) => x.pct !== null && x.pct < 80)
    .sort((a, b) => a.pct! - b.pct!)[0];
  return (
    <div className="stack">
      <section className="panel pad stack">
        <h2>Resources and Development</h2>
        <div className="line flex-wrap">
          {[
            [s.covered.size + " / " + bank.length, "Answered"],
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
        <Bar value={(100 * s.covered.size) / bank.length} />
        <small>
          Each new question answered earns 10 XP once. Every 100 XP adds a
          level. Score includes fully marked sets, including unverified marks.
        </small>
        {s.done.length > 0 && (
          <details>
            <summary>Marks by topic</summary>
            {data.map((x) => (
              <p className="line" key={x.t}>
                {x.t}
                <strong>{x.pct === null ? "—" : x.pct + "%"}</strong>
              </p>
            ))}
          </details>
        )}
        {weak && (
          <button
            className="notice"
            onClick={() =>
              start(
                weak.t,
                bank.filter((q) => q.topic === weak.t),
              )
            }
          >
            Review {weak.t} · {weak.pct}% <ChevronRight />
          </button>
        )}
      </section>
      <details className="panel pad">
        <summary>Import a result code</summary>
        <ImportCode refresh={refresh} />
      </details>
      <h2>Attempt history</h2>
      {attempts.length ? (
        <div className="panel rows">
          {attempts.map((a) => {
            const t = tally(a);
            return (
              <a
                href={"#/" + (a.submitted ? "results" : "study") + "/" + a.id}
                key={a.id}
              >
                <div>
                  {a.name}
                  <small>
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
