import { MapsLink } from "./Cases";
import { PrintedQuestion } from "./Paper";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  ChevronLeft,
  ChevronDown,
  Maximize2,
  PenLine,
  NotebookPen,
  Pencil,
  Shuffle,
  Zap,
  Check,
} from "lucide-react";
import {
  chapters,
  subjects,
  questions,
  citation,
  subtitle,
  type Chapter,
} from "./content";
import {
  answered,
  interleaveExtras,
  tally,
  type Question,
  type Attempt,
} from "./engine";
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
        <div className="goalRing" aria-hidden>
          <svg viewBox="0 0 90 90">
            <circle
              cx="45"
              cy="45"
              r="38"
              fill="none"
              stroke="var(--track)"
              strokeWidth="6"
            />
            <circle
              cx="45"
              cy="45"
              r="38"
              fill="none"
              stroke="var(--ink)"
              strokeWidth="6"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={1 - pct}
              strokeLinecap={pct ? "round" : "butt"}
              transform="rotate(-90 45 45)"
            />
          </svg>
          <svg className="bolt" viewBox="0 0 42 46" aria-hidden>
            <path
              d="M25 3L5 27H18L15 43 37 18H23Z"
              stroke="currentColor"
              strokeWidth="2.8"
              fill="currentColor"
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
              <span className="sr-only">
                {dt.toLocaleDateString()}, {count} answered
              </span>
              <span aria-hidden>{d}</span>
              <i aria-hidden className={count ? "active" : ""}>
                {count ? <Check size={16} /> : dt.getDate()}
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
function Sample({ q }: { q: Question }) {
  return (
    <>
      <div className="line sampleMeta">
        <strong>
          {q.extra && "Extra · "}
          {q.parts
            ? "Case study"
            : q.options
              ? "Multiple choice"
              : "Written answer"}
        </strong>
        <small>
          {q.marks} {q.marks === 1 ? "mark" : "marks"}
        </small>
      </div>
      {q.context && <p className="context">{q.context}</p>}
      <PrintedQuestion q={q} review />
      {q.figure && <img src={asset(q.figure)} alt="Question diagram" />}
      {q.passage && <p>{q.passage}</p>}
      {q.parts?.map((part) => (
        <p key={part.label}>
          <strong>{part.label}</strong> {part.text}
          {part.alternative && " OR " + part.alternative}
        </p>
      ))}
      {q.options?.map((o, i) => (
        <p key={i}>
          <strong>{"ABCD"[i]}.</strong> {o}
        </p>
      ))}
    </>
  );
}

function QuestionSheet({
  chapter,
  index,
}: {
  chapter: Chapter;
  index: number;
}) {
  const [items, setItems] = useState<Question[]>([]);
  const [failed, fail] = useState(false);
  const [expanded, expand] = useState(false);
  useEffect(() => {
    let live = true;
    questions(chapter)
      .then((list) => {
        if (live)
          setItems(
            list.filter((q) => (chapter.regularCount ? !q.extra : q.extra)),
          );
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [chapter]);
  const q = items[index];
  const source = q && citation(q);
  return (
    <article className="sheet">
      <small>{subtitle(chapter)}</small>
      <h2>{chapter.title}</h2>
      {q ? (
        <>
          <div
            className="sample"
            key={q.id}
            tabIndex={0}
            role="region"
            aria-label="Question preview"
          >
            <Sample q={q} />
          </div>
          <div className="line source">
            <small title={source}>
              <span className="fullCitation">{source}</span>
              <span className="shortCitation">
                {q.source.kind
                  ? source.split(" · ")[0]
                  : "CBSE " + q.source.year + " · Q" + q.source.number}
              </span>
            </small>
            <button
              className="expand"
              aria-haspopup="dialog"
              onClick={() => expand(true)}
            >
              <Maximize2 size={16} /> Full question
            </button>
          </div>
          {expanded && (
            <Modal title={chapter.title} close={() => expand(false)}>
              <div className="sample">
                <Sample q={q} />
              </div>
              <small className="source">{source}</small>
            </Modal>
          )}
        </>
      ) : (
        <p role="status">
          {failed
            ? "Preview unavailable. Check your connection."
            : "Loading preview…"}
        </p>
      )}
    </article>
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
    (a) => !a.activity && !a.submitted && a.items[0].chapterId === current.id,
  );
  const pending = stats.done.find((a) => tally(a).pending);
  const [loading, busy] = useState(false);
  const [error, fail] = useState(false);
  const [preview, show] = useState<Chapter>();
  const visible = preview ?? current;
  const [pages, setPages] = useState<Record<string, number>>({});
  const index = pages[visible.id] ?? 0;
  const count = visible.regularCount || visible.extraCount;
  function turn(page: number) {
    setPages({ ...pages, [visible.id]: page });
  }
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
        if (a.activity === "mock") continue;
        for (const q of a.items)
          if (
            q.chapterId === current.id &&
            answered(a, q) &&
            !lastSeen.has(q.id)
          )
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
      <section className="canvas" aria-label="Chapter preview">
        <div className="previewTools line">
          <div className="caption">
            <BookOpen size={18} />
            {current.subject}
            <ChevronDown size={16} />
            <select
              aria-label="Subject"
              value={current.subject}
              onChange={(e) =>
                choose(chapters.find((c) => c.subject === e.target.value)!)
              }
            >
              {subjects.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="pager">
            <button
              className="icon"
              aria-label="Previous preview"
              disabled={!index}
              onClick={() => turn(index - 1)}
            >
              <ChevronLeft />
            </button>
            <output aria-label="Preview number">
              {index + 1} / {count}
            </output>
            <button
              className="icon"
              aria-label="Next preview"
              disabled={index + 1 >= count}
              onClick={() => turn(index + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <QuestionSheet key={visible.id} chapter={visible} index={index} />
      </section>
      <div className="library">
        <div className="chapterPicker">
          <ChapterList
            key={current.subject}
            current={current}
            choose={choose}
            covered={stats.covered}
            preview={show}
          />
          <div className="launch">
            <div id="selectedChapter">
              <strong title={current.title}>{current.title}</strong>
              <small>
                {resume
                  ? "Question " +
                    (resume.index + 1) +
                    " of " +
                    resume.items.length
                  : total
                    ? total + (total === 1 ? " question" : " questions")
                    : "Extras only"}
              </small>
            </div>
            <button
              disabled={loading}
              className="button primary"
              aria-describedby="selectedChapter"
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
            <ClipboardCheck /> Finish marking ·{" "}
            {pending.activity ? pending.name : pending.items[0].chapter}
            <ChevronRight className="ml-auto" />
          </a>
        )}
        <aside aria-label="Daily practice" className="stack">
          <Goal stats={stats} goal={goal} setGoal={setGoal} />
          <section className="panel quick">
            <h2>Quick practice</h2>
            <a href="#/revision">
              <span>
                <NotebookPen size={19} />
              </span>
              Revision <ChevronRight />
            </a>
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
              <span>
                Extra questions · +{current.extraCount}
                <small className="block">{current.title}</small>
              </span>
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
