import { useState, useEffect } from "react";
import {
  ArrowRight,
  Clock3,
  Layers3,
  NotebookPen,
  Shuffle,
  ChevronDown,
  ListChecks,
} from "lucide-react";
import { Selectors, type Selection, type Start } from "./Chapters";
import { questions, subtitle } from "./content";
import { Back } from "./ui";
import type { Attempt, Question } from "./engine";
export function Practice({
  start,
  current,
  choose,
  preset,
  full = false,
}: { start: Start; preset?: string; full?: boolean } & Selection) {
  const [poolData, setData] = useState<Question[]>([]);
  const [error, fail] = useState(false);
  useEffect(() => {
    let ignore = false;
    fail(false);
    questions(current)
      .then((list) => {
        if (!ignore) setData(list);
      })
      .catch(() => {
        if (!ignore) fail(true);
      });
    return () => {
      ignore = true;
    };
  }, [current]);
  const bank = poolData.filter((q) => q.chapterId === current.id);
  const [kind, chooseKind] = useState(
    preset === "write" ? "Written" : preset === "mcq" ? "MCQ" : "All",
  );
  const [count, amount] = useState(full ? "all" : "5");
  const [mode, setMode] = useState<Attempt["mode"]>("Practice");
  const [time, timer] = useState("0");
  const [difficulty, level] = useState("Any");
  const [shuffle, mix] = useState(!full);
  const pool = bank.filter(
    (q) =>
      (kind === "All" || (kind === "MCQ") === !!q.options) &&
      (difficulty === "Any" || q.difficulty === difficulty),
  );
  const size =
    count === "all" ? pool.length : Math.min(pool.length, Number(count));
  function launch() {
    const items = [...pool];
    if (shuffle)
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
    start(current.title, items.slice(0, size), mode, Number(time));
  }
  return (
    <div className="stack">
      {full ? (
        <Back />
      ) : (
        <Selectors
          current={current}
          choose={(c) => {
            choose(c);
            level("Any");
          }}
          chapter
        />
      )}
      <section className="panel pad stack">
        <small>
          {subtitle(current)} · {current.ids.length} questions · Original
          practice
        </small>
        <h2>{current.title}</h2>
        {current.note && <p className="notice">{current.note}</p>}
        {error && (
          <p role="alert">
            Questions couldn’t load. Check your connection and reload.
          </p>
        )}
        {!bank.length && !error && <p role="status">Loading questions…</p>}
        <div className="formgrid">
          <label>
            <Layers3 /> Question type
            <select value={kind} onChange={(e) => chooseKind(e.target.value)}>
              {["All", "MCQ", "Written"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            <ListChecks /> Questions
            <select
              value={size === pool.length ? "all" : count}
              onChange={(e) => amount(e.target.value)}
            >
              {[1, 3, 5, 10, 15, 20]
                .filter((n) => n < pool.length)
                .map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              <option value="all">All</option>
            </select>
          </label>
          <label>
            <ChevronDown /> Difficulty
            <select value={difficulty} onChange={(e) => level(e.target.value)}>
              {["Any", ...new Set(bank.map((q) => q.difficulty))].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            <Clock3 /> Timer
            <select value={time} onChange={(e) => timer(e.target.value)}>
              {[0, 5, 10, 15, 30, 60, 90].map((n) => (
                <option key={n} value={n}>
                  {n ? n + " minutes" : "Untimed"}
                </option>
              ))}
            </select>
          </label>
          <label>
            <NotebookPen /> Mode
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as Attempt["mode"])}
            >
              <option>Practice</option>
              <option>Exam</option>
            </select>
          </label>
          <label>
            <Shuffle /> Shuffle questions
            <input
              type="checkbox"
              checked={shuffle}
              onChange={(e) => mix(e.target.checked)}
            />
          </label>
        </div>
        <p>
          {mode === "Practice"
            ? "Check each MCQ as you go."
            : "Answers and explanations stay hidden until submission."}{" "}
          {bank.length > 0 &&
            (pool.length === 1
              ? "1 question matches your choices."
              : pool.length + " questions match your choices.")}
        </p>
        <button
          className="primary button self-start"
          disabled={!size}
          onClick={launch}
        >
          {!bank.length
            ? error
              ? "Unavailable"
              : "Loading…"
            : full && size === current.ids.length
              ? "Start practice"
              : size
                ? "Start " + size + (size === 1 ? " question" : " questions")
                : "No matching questions"}{" "}
          <ArrowRight />
        </button>
      </section>
    </div>
  );
}
