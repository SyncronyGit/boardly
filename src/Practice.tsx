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
import { interleaveExtras } from "./engine";
import { Back } from "./ui";
import type { Attempt, Question } from "./engine";
const questionType = (q: Question) =>
  q.parts ? "Case-based" : q.options ? "MCQ" : "Written";
export function Practice({
  start,
  current,
  choose,
  preset,
  full = false,
  extra,
  setExtra,
}: {
  start: Start;
  preset?: string;
  extra: boolean;
  setExtra: (enabled: boolean) => void;
  full?: boolean;
} & Selection) {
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
  const bank = poolData.filter(
    (q) => q.chapterId === current.id && (!q.extra || extra),
  );
  const countInSet = current.regularCount + (extra ? current.extraCount : 0);
  const challenges = current.challenges + (extra ? current.extraChallenges : 0);
  const [source, changeSource] = useState("All");
  const [format, changeFormat] = useState(
    preset === "cases" ? "Case-based" : "All",
  );
  const [year, setYear] = useState("All");
  const label = (q: Question) =>
    q.source.kind === "archive"
      ? "Boardly archive"
      : q.source.kind === "sample"
        ? "Sample papers"
        : q.source.kind === "bank"
          ? "Question banks"
          : q.source.kind === "original"
            ? "Boardly originals"
            : "Board exams";
  const [count, amount] = useState(full ? "all" : "5");
  const [mode, setMode] = useState<Attempt["mode"]>("Practice");
  const [time, timer] = useState("0");
  const [marks, level] = useState(preset === "high" ? "Highest" : "Any");
  const [challenge, harder] = useState(
    preset === "challenge" && challenges > 0,
  );
  const [shuffle, mix] = useState(false);
  const eligible = bank
    .filter((q) => !challenge || q.challenge)
    .filter((q) => source === "All" || label(q) === source)
    .filter((q) => format === "All" || format === questionType(q))
    .filter(
      (q) =>
        year === "All" || (!q.source.kind && String(q.source.year) === year),
    );
  const values = [...new Set(eligible.map((q) => q.marks))].sort(
    (a, b) => b - a,
  );
  const pool = eligible.filter(
    (q) =>
      marks === "Any" ||
      q.marks === (marks === "Highest" ? values[0] : Number(marks)),
  );
  const size =
    count === "all" ? pool.length : Math.min(pool.length, Number(count));
  function launch() {
    const items = extra && !shuffle ? interleaveExtras(pool) : [...pool];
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
        preset === "cases" ? (
          <Back path="cases" title="Case studies" />
        ) : (
          <Back />
        )
      ) : (
        <Selectors
          current={current}
          choose={(c) => {
            choose(c);
            changeSource("All");
            changeFormat("All");
            harder(preset === "challenge" && c.challenges > 0);
            setYear("All");
            level(preset === "high" ? "Highest" : "Any");
          }}
          chapter
        />
      )}
      <section className="panel pad stack">
        <small>
          {subtitle(current)} · {countInSet} question
          {countInSet === 1 ? "" : "s"}
        </small>
        <h2>{current.title}</h2>
        {current.note && <p className="notice">{current.note}</p>}
        <div className="practiceSwitch">
          {current.caseIds.length > 0 && (
            <a
              className={
                "button " + (format === "Case-based" ? "primary" : "ghost")
              }
              href={"#/cases/" + current.id}
              onClick={() => {
                changeFormat("Case-based");
                changeSource("All");
                setYear("All");
                level("Any");
                harder(false);
              }}
            >
              Case-based · {current.caseIds.length}
            </a>
          )}
        </div>
        <label className="challengeOption">
          <input
            type="checkbox"
            checked={extra}
            onChange={(e) => {
              const enabled = e.target.checked;
              setExtra(enabled);
              level("Any");
              if (!enabled) {
                const regular = bank.filter((q) => !q.extra);
                if (!regular.some((q) => label(q) === source))
                  changeSource("All");
                if (!regular.some((q) => questionType(q) === format))
                  changeFormat("All");
                if (
                  !regular.some(
                    (q) => !q.source.kind && String(q.source.year) === year,
                  )
                )
                  setYear("All");
                if (!current.challenges) harder(false);
              }
            }}
          />
          <span>
            Extra questions · +{current.extraCount}
            <small className="block">
              {current.regularCount
                ? "Mix extras into this chapter’s practice. Your filters still apply."
                : "Only extra questions are available for this chapter."}
            </small>
          </span>
        </label>
        {extra && (
          <small>
            {current.pastExtras > 0 && (
              <>{current.pastExtras} past exam questions · </>
            )}
            {current.extraCount - current.pastExtras} original Boardly archive
            exercises.{" "}
            {current.pastExtras > 0 &&
              "Choose Board exams under Source for exam questions only."}
          </small>
        )}
        {!countInSet ? (
          <p>Check Extra questions to begin.</p>
        ) : (
          <>
            {error && (
              <p role="alert">
                Questions couldn’t load. Check your connection and reload.
              </p>
            )}
            {!bank.length && !error && <p role="status">Loading questions…</p>}
            {challenges > 0 && (
              <label className="challengeOption">
                <input
                  type="checkbox"
                  checked={challenge}
                  onChange={(e) => {
                    harder(e.target.checked);
                    level("Any");
                    setYear("All");
                  }}
                />
                <span>
                  Challenge set · {challenges}
                  <small className="block">
                    Boardly picks for analysis, application or multi-step work
                  </small>
                </span>
              </label>
            )}
            <div className="formgrid">
              <label>
                <Layers3 /> Source
                <select
                  value={source}
                  onChange={(e) => {
                    changeSource(e.target.value);
                    changeFormat("All");
                    setYear("All");
                    level("Any");
                  }}
                >
                  {["All", ...new Set(bank.map(label))].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Question type
                <select
                  value={format}
                  onChange={(e) => {
                    changeFormat(e.target.value);
                    level("Any");
                  }}
                >
                  {[
                    "All",
                    ...new Set(
                      bank
                        .filter((q) => source === "All" || label(q) === source)
                        .map(questionType),
                    ),
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              {source === "Board exams" && (
                <label>
                  Exam year
                  <select
                    value={year}
                    onChange={(e) => {
                      setYear(e.target.value);
                      level("Any");
                    }}
                  >
                    {[
                      "All",
                      ...new Set(
                        bank.flatMap((q) =>
                          q.source.kind ? [] : [q.source.year],
                        ),
                      ),
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              )}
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
                <ChevronDown /> Marks per question
                <select value={marks} onChange={(e) => level(e.target.value)}>
                  {["Any", "Highest", ...values].map((x) => (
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
              {extra
                ? "Regular and extra questions alternate when both are available, unless you shuffle."
                : mode === "Practice"
                  ? "Check MCQs as you go. Higher marks come first unless you shuffle."
                  : "Review your work after submission."}{" "}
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
                : full && size === countInSet
                  ? "Start practice"
                  : size
                    ? "Start " +
                      size +
                      (size === 1 ? " question" : " questions")
                    : "No matching questions"}{" "}
              <ArrowRight />
            </button>
          </>
        )}
      </section>
    </div>
  );
}
