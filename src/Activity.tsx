import { useState } from "react";
import { date, type details } from "./stats";
import { Check } from "lucide-react";
import { Modal, Bar } from "./ui";

type Stats = ReturnType<typeof details>;
const days = (n: number) => n + (n === 1 ? " day" : " days");
const label = (d: Date) =>
  d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

export function Streak({ stats, close }: { stats: Stats; close: () => void }) {
  return (
    <Modal title="Study streak" close={close}>
      <div className="stack">
        <div className="line">
          <div>
            <small>Current streak</small>
            <h2>{days(stats.streak)}</h2>
          </div>
          <div>
            <small>Personal best</small>
            <h2>{days(stats.longest)}</h2>
          </div>
        </div>
        <div className="days">
          {Array.from({ length: 7 }, (_, i) => {
            const d = date(i - 6);
            const count = stats.days.get(d.toDateString()) ?? 0;
            const text = label(d) + ", " + count + " answered";
            return (
              <span key={i} className={i === 6 ? "today" : ""} title={text}>
                <span className="sr-only">{text}</span>
                <span aria-hidden>
                  {d.toLocaleDateString(undefined, { weekday: "narrow" })}
                </span>
                <i aria-hidden className={count ? "active" : ""}>
                  {count ? <Check size={16} /> : d.getDate()}
                </i>
              </span>
            );
          })}
        </div>
        <p>
          {stats.today
            ? "Today counts! Come back tomorrow to keep your streak going."
            : "Submit at least one answer today to " +
              (stats.streak ? "keep your streak going." : "start a streak.")}
        </p>
        <small>Each day counts once, even when you repeat a question.</small>
      </div>
    </Modal>
  );
}

export function XP({ stats }: { stats: Stats }) {
  const [period, setPeriod] = useState(7);
  const [offset, select] = useState(0);
  const points = Array.from({ length: period }, (_, i) => {
    const d = date(i - period + 1);
    return { d, xp: stats.xpByDay.get(d.toDateString()) ?? 0 };
  });
  const peak = Math.max(10, ...points.map((p) => p.xp));
  const total = points.reduce((n, p) => n + p.xp, 0);
  const selected = period - 1 + offset;
  const x = (i: number) => ((i + 0.5) * 100) / period;
  const y = (xp: number) => 100 - (xp * 100) / peak;
  return (
    <div className="stack">
      <section className="panel pad stack">
        <div className="line flex-wrap">
          <h2>{stats.xp} XP earned</h2>
          <strong>Level {Math.floor(stats.xp / 100) + 1}</strong>
        </div>
        <Bar value={stats.xp % 100} />
        <small>
          {100 - (stats.xp % 100)} XP to the next level. Each new question you
          answer earns 10 XP when you submit.
        </small>
      </section>
      <section className="panel pad stack">
        <div className="line flex-wrap">
          <h2>Daily XP</h2>
          <select
            className="xpRange"
            aria-label="XP date range"
            value={period}
            onChange={(e) => {
              setPeriod(Number(e.target.value));
              select(0);
            }}
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </div>
        <div className="line flex-wrap">
          <small>
            {total} XP in {period} days
          </small>
          <strong aria-live="polite">
            {label(points[selected].d)} · {points[selected].xp} XP
          </strong>
        </div>
        <div className="xpPlot" key={period}>
          <small>{peak}</small>
          <small>0</small>
          <div className="xpLine">
            <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                points={points.map(({ xp }, i) => x(i) + "," + y(xp)).join(" ")}
              />
            </svg>
            {points.map(({ d, xp }, i) => (
              <button
                key={i}
                aria-label={label(d) + ", " + xp + " XP"}
                aria-pressed={i === selected}
                onFocus={() => select(i - period + 1)}
                onKeyDown={(e) => {
                  const next =
                    e.key === "ArrowRight"
                      ? e.currentTarget.nextElementSibling
                      : e.key === "ArrowLeft"
                        ? e.currentTarget.previousElementSibling
                        : null;
                  if (next instanceof HTMLButtonElement) {
                    e.preventDefault();
                    next.focus();
                  }
                }}
                onClick={() => select(i - period + 1)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") select(i - period + 1);
                }}
              >
                <i style={{ top: y(xp) + "%" }} />
              </button>
            ))}
          </div>
          <div className="line">
            <small>{label(points[0].d)}</small>
            <small>Today</small>
          </div>
        </div>
        {!total && (
          <p>
            No XP in this period. Submit answers to new questions to see your
            gains here.
          </p>
        )}
      </section>
    </div>
  );
}
