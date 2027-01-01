import { useState, useMemo, useEffect } from "react";
import {
  ArrowRight,
  ExternalLink,
  CalendarCheck,
  ChevronRight,
  FileClock,
  Grid3x3,
  NotebookPen,
  Radical,
  Repeat2,
} from "lucide-react";
import { chapters, books, subjects, supplement } from "./content";
import type { Start } from "./Chapters";
import type { Attempt } from "./engine";
import { day } from "./stats";
import { Empty } from "./ui";
import { Pages } from "./Photos";
import { CaseSheet } from "./Cases";
import { Paper, PrintedQuestion } from "./Paper";
import {
  dailyQuestions,
  mastery,
  reviews,
  revisionQueue,
  notebookExplanations,
  type Review,
} from "./revisionLogic";
import { Formula } from "./Formula";
import { papers, mockPaper } from "./mock";

const links = [
  ["smart", "Smart revision", Repeat2],
  ["notebook", "Mistake notebook", NotebookPen],
  ["heatmap", "Chapter heatmap", Grid3x3],
  ["mocks", "Mock board exams", FileClock],
  ["formulas", "Formula sheets", Radical],
] as const;
export function revisionTitle(page?: string) {
  return links.find(([id]) => id === page)?.[1];
}
type Props = {
  attempts: Attempt[];
  start: Start;
  page?: string;
  subject: string;
  notes: Record<string, string>;
  saveNote: (id: string, text: string) => void;
};
const attemptLink = (a: Attempt) =>
  "#/" + (a.submitted ? "results/" : "study/") + a.id;
export function Revision({
  attempts,
  start,
  page,
  subject,
  notes,
  saveNote,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const next = new Date(now);
    next.setHours(24, 0, 0, 0);
    const id = setTimeout(
      () => tick(Date.now()),
      Math.max(0, next.getTime() - Date.now()),
    );
    return () => clearTimeout(id);
  }, [now]);
  const records = useMemo(() => reviews(attempts), [attempts]);
  const queue = revisionQueue(records);
  const due = queue.filter((r) => r.due! <= now);
  const mistakes = records
    .filter((r) => r.lastMiss)
    .sort((a, b) => b.lastMiss!.submitted! - a.lastMiss!.submitted!);
  const daily = attempts.find(
    (a) => a.activity === "daily" && day(a.created) === day(now),
  );
  const draft = attempts.find(
    (a) =>
      a.activity === "revision" && a.name === "Smart revision" && !a.submitted,
  );
  const descriptions = {
    smart: !queue.length
      ? "Revisit missed questions over time"
      : due.length +
        " due today · " +
        (queue.length - due.length) +
        " scheduled",
    notebook: mistakes.length
      ? mistakes.filter((r) => !r.streak).length +
        " to retry · " +
        mistakes.filter((r) => r.streak).length +
        " corrected"
      : "Review missed marks and add notes",
    heatmap: "See your latest marks across all five subjects",
    mocks: "Timed CBSE sample papers with marking schemes",
    formulas: "Maths and Science by chapter",
  };
  async function launch() {
    setBusy(true);
    fail("");
    try {
      const hash = location.hash;
      const items = await dailyQuestions(records);
      if (location.hash === hash)
        await start("Daily quiz", items, "Practice", 0, "daily");
    } catch {
      fail("Questions couldn’t load. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  switch (page) {
    case "formulas":
      return <Formula />;
    case "mocks":
      return <Mocks attempts={attempts} start={start} />;
    case "heatmap":
      return <Heatmap records={records} current={subject} />;
    case "notebook":
      return (
        <Notebook
          mistakes={mistakes}
          notes={notes}
          saveNote={saveNote}
          start={start}
        />
      );
    case "smart":
      return (
        <div className="stack">
          <p>
            Missed marks come back tomorrow. After a full score, review again in
            3, 7 and 14 days. Four full scores in a row clear the question.
          </p>
          {draft && (
            <a className="notice" href={attemptLink(draft)}>
              Resume {draft.name}
              <ChevronRight size={18} className="ml-auto" />
            </a>
          )}
          {!queue.length ? (
            <Empty
              title="Nothing due"
              body="Your missed and partially correct answers will appear here after marking."
            />
          ) : (
            <>
              <h2>
                {due.length
                  ? due.length + " due today"
                  : "Next review · " +
                    new Date(queue[0].due!).toLocaleDateString()}
              </h2>
              {!draft && (
                <button
                  className="button primary self-start"
                  onClick={() =>
                    start(
                      "Smart revision",
                      (due.length ? due : queue).slice(0, 10).map((r) => r.q),
                      "Practice",
                      0,
                      "revision",
                    )
                  }
                >
                  {due.length ? "Revise now" : "Practise early"} ·{" "}
                  {Math.min(10, due.length || queue.length)} <ArrowRight />
                </button>
              )}
              <div className="rows">
                {queue.map(({ q, due: date, score, attempt }) => (
                  <a href={"#/results/" + attempt.id} key={q.id}>
                    <span className="chapterText">
                      <strong>{q.chapter}</strong>
                      <small>
                        {q.id} · {score.value} / {q.marks} marks
                      </small>
                    </span>
                    <b className="ml-auto">
                      {date! <= now
                        ? "Due"
                        : new Date(date!).toLocaleDateString()}
                    </b>
                    <ChevronRight size={16} />
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
      );
  }
  return (
    <div className="stack">
      <section className="stack">
        <div className="line flex-wrap">
          <h2 className="line">
            <CalendarCheck size={23} />
            Daily quiz
          </h2>
          <small>
            {new Date(now).toLocaleDateString(undefined, {
              weekday: "long",
              day: "numeric",
              month: "short",
            })}
          </small>
        </div>
        <p>
          {daily?.submitted
            ? "Today’s quiz is complete. Come back tomorrow for a new set."
            : records.length
              ? "Five questions based on your reviews, weaker chapters and past successes."
              : "Start with one question from each subject. Your marks shape future quizzes."}
        </p>
        {daily ? (
          <a className="button primary self-start" href={attemptLink(daily)}>
            {daily.submitted ? "See results" : "Resume daily quiz"}{" "}
            <ArrowRight />
          </a>
        ) : (
          <button
            disabled={busy}
            className="button primary self-start"
            onClick={launch}
          >
            {busy ? "Preparing quiz…" : "Start daily quiz"}
            <ArrowRight />
          </button>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
      <div className="rows revisionLinks">
        {links.map(([id, label, Icon]) => (
          <a key={id} href={"#/revision/" + id}>
            <Icon size={21} />
            <span className="chapterText">
              <strong>{label}</strong>
              <small>{descriptions[id]}</small>
            </span>
            <ChevronRight size={17} className="ml-auto" />
          </a>
        ))}
      </div>
    </div>
  );
}

function Notebook({
  mistakes,
  notes,
  saveNote,
  start,
}: Pick<Props, "notes" | "saveNote" | "start"> & { mistakes: Review[] }) {
  const [filter, set] = useState("All");
  const [query, search] = useState("");
  const [expanded, expand] = useState<string>();
  const [editing, edit] = useState<string>();
  const matches = mistakes.filter(
    ({ q, streak }) =>
      editing === q.id ||
      ((filter === "All" || (filter === "Corrected") === !!streak) &&
        [q.subject, q.chapter, q.id, q.text, notes[q.id]]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );
  if (!mistakes.length)
    return (
      <Empty
        title="No mistakes yet"
        body="After marking, any chapter question that lost marks appears here. You can keep notes even after correcting it."
      />
    );
  return (
    <div className="stack">
      <label>
        Search mistakes
        <input
          type="search"
          placeholder="Chapter, question or note"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="segments">
        {["All", "To retry", "Corrected"].map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => set(f)}>
            {f}
          </button>
        ))}
      </div>
      {!matches.length && (
        <p role="status">No matches. Try another search or filter.</p>
      )}
      <h2 className="sr-only">Review saved mistakes</h2>
      <div className="sheetList">
        {matches.map(({ q, lastMiss, streak }) => {
          const a = lastMiss!;
          const score = a.scores[q.id];
          return (
            <details
              key={q.id}
              name="notebook"
              onToggle={(event) => {
                if (event.currentTarget.open) expand(q.id);
                else
                  expand((current) => (current === q.id ? undefined : current));
              }}
            >
              <summary>
                <span className="chapterText">
                  <strong>{q.chapter}</strong>
                  <small>
                    {q.id} · {score.value} / {q.marks} marks
                    {streak ? " · Corrected" : ""}
                  </small>
                </span>
              </summary>
              {expanded === q.id && (
                <div className="stack noteBody">
                  <small>
                    {new Date(a.submitted!).toLocaleDateString()} ·{" "}
                    {q.marks - score.value}{" "}
                    {q.marks - score.value === 1 ? "mark" : "marks"} lost
                    {score.via !== "Local" ? " · Unverified" : ""}
                  </small>
                  {q.context && <blockquote>{q.context}</blockquote>}
                  {q.parts ? (
                    <CaseSheet
                      q={q}
                      draft={a.cases?.[q.id]}
                      hasPhotos={!!a.photos?.[q.id]?.length}
                    />
                  ) : (
                    <>
                      <PrintedQuestion q={q} review />
                      <p className="answer">
                        {a.answers[q.id]?.trim() ||
                          (a.photos?.[q.id]?.length
                            ? "Photo answer"
                            : "Unanswered")}
                      </p>
                    </>
                  )}
                  <Pages pages={a.photos?.[q.id]} />
                  <Paper q={q} review />
                  {!q.reference && notebookExplanations[q.id] && (
                    <p>{notebookExplanations[q.id]}</p>
                  )}
                  {!q.reference && !q.options && (
                    <p>
                      {q.source.kind === "bank"
                        ? "Check your answer against the text. Which quotation or detail supports your point?"
                        : q.parts
                          ? "Check each part against the marking scheme. Include the option you chose when reviewing your marks."
                          : "Compare your answer with the linked marking scheme. Which steps or key points did you miss?"}
                    </p>
                  )}
                  <label>
                    My notes
                    <small className="block">
                      Saved automatically in this browser
                    </small>
                    <textarea
                      rows={3}
                      placeholder="What would you change next time?"
                      onFocus={() => edit(q.id)}
                      onBlur={() => edit(undefined)}
                      value={notes[q.id] ?? ""}
                      onChange={(e) => saveNote(q.id, e.target.value)}
                    />
                  </label>
                  <div className="line flex-wrap">
                    <a className="textLink" href={attemptLink(a)}>
                      Original attempt
                    </a>
                    <button
                      className="button ghost"
                      onClick={() =>
                        start("Notebook retry", [q], "Practice", 0, "revision")
                      }
                    >
                      Retry question <ArrowRight />
                    </button>
                  </div>
                </div>
              )}
            </details>
          );
        })}
      </div>
    </div>
  );
}

function Heatmap({ records, current }: { records: Review[]; current: string }) {
  const [subject, set] = useState(current);
  const totals = mastery(records);
  const [compact, layout] = useState(true);
  return (
    <div className="stack">
      <label>
        Subject
        <select value={subject} onChange={(e) => set(e.target.value)}>
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <p>
        Each question counts once, using its latest mark. Includes unverified
        marks. Choose a chapter to practise.
      </p>
      <div className="segments">
        <button aria-pressed={compact} onClick={() => layout(true)}>
          Heatmap
        </button>
        <button aria-pressed={!compact} onClick={() => layout(false)}>
          Chapter list
        </button>
      </div>
      <div className="heatKey">
        {["Unmarked", "Below 50%", "50–79%", "80–100%"].map((name, i) => (
          <span key={name}>
            <i data-level={i} />
            {name}
          </span>
        ))}
      </div>
      {books(subject).map((book) => (
        <section key={book} className="panel">
          <h2>{book}</h2>
          <div className={compact ? "heatGrid" : "rows"}>
            {chapters
              .filter((c) => c.subject === subject && c.book === book)
              .map((c) => {
                const t = totals.get(c.id);
                const pct = t ? Math.round((100 * t.earned) / t.max) : null;
                const level =
                  pct === null ? 0 : pct < 50 ? 1 : pct < 80 ? 2 : 3;
                const href =
                  (c.regularCount ? "#/chapter/" : "#/extra/") + c.id;
                if (compact)
                  return (
                    <a
                      className="heatCell"
                      data-level={level}
                      href={href}
                      key={c.id}
                      title={c.title}
                    >
                      <span>{c.title}</span>
                      <strong>{pct === null ? "Unmarked" : pct + "%"}</strong>
                    </a>
                  );
                return (
                  <a href={href} key={c.id}>
                    <b className="heatCell" data-level={level}>
                      {pct === null ? "—" : pct + "%"}
                    </b>
                    <span className="chapterText">
                      <strong>{c.title}</strong>
                      <small>
                        {t
                          ? t.count +
                            " marked · " +
                            t.earned +
                            " / " +
                            t.max +
                            " marks"
                          : "Unmarked"}
                      </small>
                    </span>
                    <ChevronRight size={16} className="ml-auto" />
                  </a>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}

function Mocks({ attempts, start }: Pick<Props, "attempts" | "start">) {
  return (
    <div className="stack">
      <p>
        Open the full CBSE 2025–26 sample paper in another tab. Write answers
        here against the clock, then check them with the official marking
        scheme.
      </p>
      <small>
        The timer keeps running if you leave. When time runs out, answers lock
        and submit on this screen or when you return. Mock scores stay in
        Progress, separate from XP and chapter marks.
      </small>
      <div className="sheetList">
        {papers.map((plan) => {
          const { name, minutes, items, total } = mockPaper(plan);
          const draft = attempts.find(
            (a) =>
              a.activity === "mock" &&
              !a.submitted &&
              a.items[0].subject === plan.subject,
          );
          return (
            <details key={plan.file}>
              <summary>
                <span className="chapterText">
                  <strong>
                    {plan.subject === "Mathematics"
                      ? "Mathematics Standard"
                      : plan.subject}
                  </strong>
                  <small>
                    {minutes / 60} hours · {total} marks
                    {draft ? " · In progress" : ""}
                  </small>
                </span>
              </summary>
              <div className="stack noteBody">
                <div>
                  {plan.sections.map(([label, marks]) => (
                    <p key={label} className="line">
                      <span>{label}</span>
                      <strong>{marks.reduce((s, m) => s + m, 0)}</strong>
                    </p>
                  ))}
                </div>
                <p>
                  Follow the choices in the paper. Group subparts in one
                  response and label each one. For diagrams or handwritten
                  answers, enter “On paper”.
                </p>
                <div className="line flex-wrap">
                  <a
                    className="textLink line"
                    href={supplement(items[0])!.pdf}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open paper · PDF <ExternalLink size={16} />
                  </a>
                  {draft ? (
                    <a className="button primary" href={attemptLink(draft)}>
                      {Date.now() >= draft.created + draft.limit * 1000
                        ? "Finish expired exam"
                        : "Resume exam"}
                    </a>
                  ) : (
                    <button
                      className="button primary"
                      onClick={() =>
                        start(name, items, "Exam", minutes, "mock")
                      }
                    >
                      Start timed exam <ArrowRight />
                    </button>
                  )}
                </div>
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
