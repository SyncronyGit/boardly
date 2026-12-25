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
import { bank, topics, chapter } from "./content";
import { tally, type Attempt } from "./engine";
import { details, date } from "./stats";
import { TopicList, type Start } from "./Topics";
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
  start,
  goal,
  setGoal,
  chapterPage = false,
}: {
  attempts: Attempt[];
  start: Start;
  goal: number;
  setGoal: (n: number) => void;
  chapterPage?: boolean;
}) {
  const stats = details(attempts);
  const draft = attempts.find((a) => !a.submitted);
  const pending = stats.done.find((a) => tally(a).pending);
  const resume = !chapterPage && draft;
  return (
    <>
      <div className="hero">
        <img className="valley" src={asset("valley.svg")} alt="" />
        <img className="tiger" src={asset("tiger.svg")} alt="" />
        <div className="heroCopy">
          <a href="#/subjects/Geography">
            <Globe2 size={18} /> Geography <span>•</span> Chapter 1
          </a>
          <h2>
            Resources and
            <br /> Development
          </h2>
          <div className="meta">
            <Layers />
            {topics.length} topics <i />
            <BookOpen />
            {bank.length} questions
          </div>
          <button
            className="button primary"
            onClick={() =>
              resume ? go("study/" + resume.id) : start(chapter, bank)
            }
          >
            {resume ? "Resume practice" : "Start practice"}{" "}
            <ArrowRight size={20} />
          </button>
        </div>
      </div>
      {pending && !chapterPage && (
        <a href={"#/results/" + pending.id} className="notice">
          <ClipboardCheck /> Finish marking · {pending.name}
          <ChevronRight className="ml-auto" />
        </a>
      )}
      <div className="dashgrid">
        <section>
          <div className="line topicHead">
            <h2>Practice by topic</h2>
            <a href="#/practice">
              Custom practice <ChevronRight size={16} />
            </a>
          </div>
          <TopicList covered={stats.covered} start={start} />
          {chapterPage && (
            <p className="mt-5">
              Original practice based on NCERT Contemporary India – II, 2026–27.
              Chapter progress tracks distinct questions answered.
            </p>
          )}
        </section>
        <aside aria-label="Daily practice" className="stack">
          <Goal stats={stats} goal={goal} setGoal={setGoal} />
          <section className="panel quick">
            <h2>Quick practice</h2>
            <button
              onClick={() => start("Quick quiz", [bank[0], bank[2], bank[4]])}
            >
              <span>
                <Zap size={20} />
              </span>
              Quick quiz <ChevronRight />
            </button>
            <a href="#/practice/write">
              <span>
                <PenLine size={19} />
              </span>
              Written answers <ChevronRight />
            </a>
            <a href="#/practice/mix">
              <span>
                <Shuffle size={19} />
              </span>
              Mixed practice <ChevronRight />
            </a>
          </section>
        </aside>
      </div>
    </>
  );
}
