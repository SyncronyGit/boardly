import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock3,
  Globe2,
  GraduationCap,
  Layers3,
  NotebookPen,
  Shuffle,
  Check,
  ChevronDown,
  ListChecks,
} from "lucide-react";
import { bank, chapter, sections, topics } from "./content";
import type { Attempt, Question } from "./engine";
import { Bar, Empty, toggle } from "./ui";
export type Start = (
  name: string,
  items: Question[],
  mode?: Attempt["mode"],
  minutes?: number,
) => void;
export function TopicList({
  covered,
  start,
}: {
  covered: Set<string>;
  start: Start;
}) {
  return (
    <div className="topicList">
      {topics.map((topic, i) => {
        const items = bank.filter((q) => q.topic === topic);
        const pct = Math.round(
          (100 * items.filter((q) => covered.has(q.id)).length) / items.length,
        );
        return (
          <button
            className="topic"
            key={topic}
            onClick={() => start(topic, items)}
          >
            <img
              className="thumb"
              src={import.meta.env.BASE_URL + "topic" + i + ".svg"}
              alt=""
            />
            <span className="topicText">
              <strong>{topic}</strong>
              <small>{items.length} questions</small>
            </span>
            <span className="percent">
              <Bar value={pct} />
              {pct}%
            </span>
            <ChevronRight size={20} />
          </button>
        );
      })}
    </div>
  );
}
export function Subjects({ section }: { section?: string }) {
  const list = sections[section || ""];
  return (
    <div className="stack">
      {list ? (
        <>
          <a className="back" href="#/subjects">
            Social Science <ChevronRight size={16} />
            {section}
          </a>
          <h2>
            {section === "Geography" ? "Contemporary India – II" : section}
          </h2>
          <div className="panel rows">
            {list.map((s, i) =>
              s === chapter ? (
                <a href="#/chapter" key={s}>
                  <Globe2 />
                  {i + 1}. {s}
                  <ChevronRight className="ml-auto" />
                </a>
              ) : (
                <div key={s}>
                  <BookOpen />
                  {i + 1}. {s}
                  <small className="ml-auto">Planned</small>
                </div>
              ),
            )}
          </div>
        </>
      ) : (
        <>
          <h2>Social Science</h2>
          <div className="panel rows">
            {Object.keys(sections).map((s) => (
              <a key={s} href={"#/subjects/" + s}>
                <Globe2 />
                {s}
                <small className="ml-auto">
                  {s === "Geography"
                    ? "1 chapter ready"
                    : sections[s].length + " chapters"}
                </small>
                <ChevronRight size={18} />
              </a>
            ))}
          </div>
          <h2>More subjects</h2>
          <div className="panel rows">
            {[
              "Mathematics",
              "Science",
              "English Language and Literature",
              "Artificial Intelligence (417)",
            ].map((s) => (
              <div key={s}>
                <GraduationCap />
                {s}
                <small className="ml-auto">Planned</small>
              </div>
            ))}
          </div>
        </>
      )}
      <a
        className="textLink"
        target="_blank"
        rel="noreferrer"
        href="https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/SocialScience_SecP1X_2026-27.pdf"
      >
        CBSE 2026–27 Social Science syllabus ↗
      </a>
    </div>
  );
}
export function Practice({ start, preset }: { start: Start; preset?: string }) {
  const [selected, set] = useState(topics);
  const [kind, choose] = useState(
    preset === "write" ? "Written" : preset === "mcq" ? "MCQ" : "All",
  );
  const [count, amount] = useState("5");
  const [mode, setMode] = useState<Attempt["mode"]>("Practice");
  const [time, timer] = useState("0");
  const [difficulty, level] = useState("Any");
  const [shuffle, mix] = useState(true);
  const pool = bank.filter(
    (q) =>
      selected.includes(q.topic) &&
      (kind === "All" || (kind === "MCQ") === !!q.options) &&
      (difficulty === "Any" || q.difficulty === difficulty),
  );
  const size = Math.min(pool.length, Number(count));
  function launch() {
    const items = [...pool];
    if (shuffle)
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
    start(
      kind === "All" ? "Mixed practice" : kind + " practice",
      items.slice(0, size),
      mode,
      Number(time),
    );
  }
  return (
    <div className="panel pad stack">
      <h2>{chapter}</h2>
      <fieldset>
        <legend>Topics</legend>
        <div className="flex flex-wrap gap-2 mt-2">
          {topics.map((t) => (
            <button
              key={t}
              className="chip"
              aria-pressed={selected.includes(t)}
              onClick={() => set(toggle(selected, t))}
            >
              {selected.includes(t) && <Check size={16} />}
              {t}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="formgrid">
        <label>
          <Layers3 /> Question type
          <select value={kind} onChange={(e) => choose(e.target.value)}>
            {["All", "MCQ", "Written"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          <ListChecks /> Questions
          <select value={count} onChange={(e) => amount(e.target.value)}>
            {[1, 3, 5, 10, 15, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n === 30 ? "All" : n}
              </option>
            ))}
          </select>
        </label>
        <label>
          <ChevronDown /> Difficulty
          <select value={difficulty} onChange={(e) => level(e.target.value)}>
            {["Any", "Easy", "Moderate", "Challenging"].map((x) => (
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
        {pool.length} questions match your choices.
      </p>
      <button
        className="primary button self-start"
        disabled={!size}
        onClick={launch}
      >
        Start {size} question{size !== 1 ? "s" : ""} <ArrowRight />
      </button>
    </div>
  );
}
export function Bookmarks({
  saved,
  mark,
  start,
}: {
  saved: string[];
  mark: (id: string) => void;
  start: Start;
}) {
  const items = bank.filter((q) => saved.includes(q.id));
  return !items.length ? (
    <Empty
      title="Your saved questions will appear here"
      body="Use the bookmark icon during practice to save a question for later."
    />
  ) : (
    <div className="stack">
      <button
        className="primary button self-start"
        onClick={() => start("Bookmarks", items)}
      >
        Practise saved questions <ArrowRight />
      </button>
      {items.map((q) => (
        <div key={q.id} className="panel pad flex gap-3 items-start">
          <button
            className="flex-1 text-left"
            onClick={() => start(q.topic, [q])}
          >
            <small>{q.topic}</small>
            {q.text}
          </button>
          <button
            className="icon"
            aria-label="Remove bookmark"
            onClick={() => mark(q.id)}
          >
            <Bookmark fill="currentColor" />
          </button>
        </div>
      ))}
    </div>
  );
}
