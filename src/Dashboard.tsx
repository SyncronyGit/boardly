import { MapsLink } from "./Cases";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Globe2,
  Layers,
  PenLine,
  Pencil,
  Shuffle,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { questions, subtitle } from "./content";
import { interleaveExtras, tally, type Attempt } from "./engine";
import { details, date } from "./stats";
import { ChapterList, type Start, type Selection } from "./Chapters";
import { asset, go, Modal } from "./ui";

function Goal({
  stats,
  goal,
  setGoal,
}: {
  stats: ReturnType<typeof details>;
  goal: number;
  setGoal: (n: number) => void;
}) {
  const [open, edit] = useState(false);
  const [value, set] = useState(String(goal));
  const offset = (new Date().getDay() + 6) % 7;
  const pct = Math.min(stats.today / goal, 1);
  return (
    <section className="panel goal">
      <div className="line">
        <h2>Daily goal</h2>
        <button
          aria-label="Edit daily goal"
          className="icon"
          onClick={() => {
            set(String(goal));
            edit(true);
          }}
        >
          <Pencil size={17} />
        </button>
      </div>
      <div className="goalmain">
        <div className="goalRing">
          <svg viewBox="0 0 90 90">
            <circle
              cx="45"
              cy="45"
              r="38"
              fill="none"
              stroke="var(--track)"
              strokeWidth="10"
            />
            <motion.circle
              cx="45"
              cy="45"
              r="38"
              fill="none"
              stroke="#27ba86"
              strokeWidth="10"
              pathLength="1"
              strokeDasharray="1"
              initial={{ strokeDashoffset: 1 }}
              animate={{ strokeDashoffset: 1 - pct }}
              strokeLinecap={pct ? "round" : "butt"}
              transform="rotate(-90 45 45)"
            />
          </svg>
          <svg className="bolt" viewBox="0 0 42 46" aria-hidden>
            <path
              d="M25 3L5 27H18L15 43 37 18H23Z"
              stroke="#261f1a"
              strokeWidth="2.8"
              fill="#ffca2b"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div>
          <strong>
            {stats.today} <span>/ {goal}</span>
          </strong>
          <p>{pct === 1 ? "Daily goal met!" : "Questions answered"}</p>
        </div>
      </div>
      <div className="days">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => {
          const dt = date(i - offset);
          const count = stats.days.get(dt.toDateString()) || 0;
          return (
            <span
              key={i}
              title={dt.toLocaleDateString() + ", " + count + " answered"}
              className={i === offset ? "today" : ""}
            >
              {d}
              <i className={count ? "active" : ""}>
                {count ? "✓" : dt.getDate()}
              </i>
            </span>
          );
        })}
      </div>
      {open && (
        <Modal title="Daily question goal" close={() => edit(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              setGoal(Number(value));
              edit(false);
            }}
          >
            <label>
              Questions per day
              <input
                autoFocus
                type="number"
                min={1}
                max={100}
                required
                value={value}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <p>
              Answered questions count when you submit a set. Choose a pace that
              fits your day.
            </p>
            <button className="primary button">Save goal</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
export function Dashboard({
  attempts,
  extra,
  setExtra,
  start,
  goal,
  setGoal,
  current,
  choose,
}: Selection & {
  extra: boolean;
  setExtra: (enabled: boolean) => void;
  attempts: Attempt[];
  start: Start;
  goal: number;
  setGoal: (n: number) => void;
}) {
  const stats = details(attempts);
  const total = current.regularCount + (extra ? current.extraCount : 0);
  const resume = attempts.find(
    (a) => !a.submitted && a.items[0].chapterId === current.id,
  );
  const pending = stats.done.find((a) => tally(a).pending);
  const [loading, busy] = useState(false);
  const [error, fail] = useState(false);
  const count = current.ids
    .slice(0, total)
    .filter((id) => stats.covered.has(id)).length;
  async function launch(short = false) {
    if (loading) return;
    if (!short && resume) {
      go("study/" + resume.id);
      return;
    }
    if (!total) {
      go("chapter/" + current.id);
      return;
    }
    busy(true);
    fail(false);
    try {
      const all = (await questions(current)).filter((q) => !q.extra || extra);
      if (!short)
        return await start(current.title, extra ? interleaveExtras(all) : all);
      // Give less recently answered questions priority within this chapter.
      const lastSeen = new Map<string, number>();
      for (const a of stats.done) {
        if (a.items[0].chapterId !== current.id) continue;
        for (const q of a.items)
          if (a.answers[q.id]?.trim() && !lastSeen.has(q.id))
            lastSeen.set(q.id, a.submitted!);
      }
      const order = all
        .slice()
        .sort((a, b) => (lastSeen.get(a.id) ?? 0) - (lastSeen.get(b.id) ?? 0));
      const quiz = (extra ? interleaveExtras(order) : order).slice(0, 3);
      await start(current.title, quiz);
    } catch {
      fail(true);
    } finally {
      busy(false);
    }
  }
  return (
    <>
      <div className="hero">
        <img className="valley" src={asset("valley.svg")} alt="" />
        <img className="tiger" src={asset("tiger.svg")} alt="" />
        <div className="heroCopy">
          <a href={"#/chapter/" + current.id}>
            <Globe2 size={18} />
            {subtitle(current)}
          </a>
          <h2 className={current.title.length > 36 ? "longTitle" : ""}>
            {current.title}
          </h2>
          <div className="meta">
            <BookOpen />
            {total
              ? total + " question" + (total === 1 ? "" : "s")
              : current.extraCount + " extras"}{" "}
            <i />
            <Layers />
            {total
              ? count
              : current.ids.filter((id) => stats.covered.has(id)).length}{" "}
            done
          </div>
          {current.note && <div className="assessment">{current.note}</div>}
          <button
            disabled={loading}
            className="button primary"
            onClick={() => launch()}
          >
            {loading
              ? "Loading…"
              : resume
                ? "Resume practice"
                : total
                  ? "Start practice"
                  : "Choose practice"}
            <ArrowRight size={20} />
          </button>
        </div>
      </div>
      {error && (
        <p role="alert">
          Questions couldn’t load. Check your connection and retry.
        </p>
      )}
      {pending && (
        <a href={"#/results/" + pending.id} className="notice">
          <ClipboardCheck /> Finish marking · {pending.items[0].chapter}
          <ChevronRight className="ml-auto" />
        </a>
      )}
      <div className="dashgrid">
        <ChapterList
          current={current}
          choose={choose}
          covered={stats.covered}
        />
        <aside aria-label="Daily practice" className="stack">
          <Goal stats={stats} goal={goal} setGoal={setGoal} />
          <section className="panel quick">
            <h2>Quick practice</h2>
            <a href="#/cases">
              <span>
                <BookOpen size={19} />
              </span>
              Case studies <ChevronRight />
            </a>
            <MapsLink />
            <label className="challengeOption">
              <input
                type="checkbox"
                checked={extra}
                onChange={(e) => setExtra(e.target.checked)}
              />
              Extra questions · +{current.extraCount}
            </label>
            {total > 0 && (
              <>
                <button disabled={loading} onClick={() => launch(true)}>
                  <span>
                    <Zap size={20} />
                  </span>
                  Quick quiz <ChevronRight />
                </button>
                <a
                  href={
                    current.challenges
                      ? "#/practice/challenge"
                      : "#/practice/high"
                  }
                >
                  <span>
                    <PenLine size={19} />
                  </span>
                  {current.challenges ? "Challenge set" : "Highest marks"}{" "}
                  <ChevronRight />
                </a>
              </>
            )}
            <a href="#/practice/mix">
              <span>
                <Shuffle size={19} />
              </span>
              Custom practice <ChevronRight />
            </a>
          </section>
        </aside>
      </div>
    </>
  );
}
