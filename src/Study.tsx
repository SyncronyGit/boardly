import { PhotoInput } from "./Photos";
import { CaseSheet } from "./Cases";
import { caseAnswer } from "./engine";
import { Paper, PrintedQuestion } from "./Paper";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CircleCheck,
  CircleX,
  Clock,
  Flag,
  Maximize,
  Minimize,
  Pause,
  Play,
  X,
} from "lucide-react";
import {
  acceptsPhotos,
  answered,
  explanation,
  submit,
  type Attempt,
} from "./engine";
import { duration } from "./stats";
import { Bar, Modal, go, toggle } from "./ui";
import { save } from "./store";
export function Study({
  attempt,
  saved,
  mark,
  refresh,
}: {
  attempt: Attempt;
  saved: string[];
  mark: (id: string) => void;
  refresh: () => Promise<void>;
}) {
  const mock = attempt.activity === "mock";
  const elapsedTime = () =>
    Math.min(
      attempt.limit,
      Math.max(
        attempt.elapsed,
        Math.floor((Date.now() - attempt.created) / 1000),
      ),
    );
  const [a, set] = useState(() =>
    mock ? { ...attempt, elapsed: elapsedTime() } : attempt,
  );
  const [pause, paused] = useState(false);
  const [confirm, ask] = useState(false);
  const [full, fullscreen] = useState(false);
  const [status, report] = useState("Saved");
  const [error, fail] = useState("");
  const latest = useRef(a);
  const busy = useRef(false);
  const saveSequence = useRef(0);
  const field = useRef<HTMLTextAreaElement>(null);
  const q = a.items[a.index];
  const count = a.items.filter((t) => answered(a, t)).length;
  const answer = a.answers[q.id] || "";
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const checked = a.checked.includes(q.id);
  const canCheck = a.mode === "Practice" && q.options && !checked && !!answer;
  const correct = q.options?.[q.correct!];
  const last = a.index === a.items.length - 1;
  const expired = !!a.limit && a.elapsed >= a.limit;
  function update(patch: Partial<Attempt>) {
    if (busy.current) return;
    if (mock && elapsedTime() >= attempt.limit)
      patch = { elapsed: attempt.limit };
    const next = { ...latest.current, ...patch };
    set(next);
    latest.current = next;
    if (mock && patch.elapsed !== undefined) return; // The deadline survives reloads via created.
    const sequence = ++saveSequence.current;
    report("Saving…");
    save(next)
      .then(() => {
        if (saveSequence.current === sequence) report("Saved");
      })
      .catch(() => {
        if (saveSequence.current === sequence)
          report("Save failed. Keep this tab open.");
      });
  }
  async function finish() {
    if (busy.current) return;
    busy.current = true;
    try {
      const result = submit(
        mock ? { ...latest.current, elapsed: elapsedTime() } : latest.current,
        location.href,
      );
      await save(result);
      if (document.fullscreenElement)
        await document.exitFullscreen().catch(() => {});
      go("results/" + result.id);
      await refresh();
    } catch (e) {
      busy.current = false;
      fail(String(e));
      ask(false);
    }
  }
  useEffect(() => {
    function sync() {
      fullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  useEffect(() => {
    if (pause || expired) return;
    const initial = latest.current.elapsed,
      start = Date.now();
    const interval = setInterval(() => {
      const elapsed = mock
        ? elapsedTime()
        : initial + Math.floor((Date.now() - start) / 1000);
      if (elapsed !== latest.current.elapsed)
        update({ elapsed: a.limit ? Math.min(a.limit, elapsed) : elapsed });
    }, 500);
    return () => clearInterval(interval);
  }, [pause, expired]);
  useEffect(() => {
    if (expired) void finish();
  }, [expired]);
  useEffect(() => {
    const el = field.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = el.scrollHeight + 4 + "px";
    }
  }, [answer, a.index]);
  function move(index: number) {
    if (index >= 0 && index < a.items.length) {
      update({ index });
      window.scrollTo(0, 0);
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        pause ||
        confirm ||
        document.querySelector("dialog[open]") ||
        !e.altKey
      )
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        move(a.index + (e.key === "ArrowRight" ? 1 : -1));
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  async function leave() {
    if (document.fullscreenElement)
      await document.exitFullscreen().catch(() => {});
    await refresh();
    go("");
  }
  return (
    <div role="main" className="study stack">
      <div className="line">
        <button className="icon" aria-label="Save and exit" onClick={leave}>
          <X />
        </button>
        <h1 className="studytitle">
          {a.activity ? a.name : a.items[0].chapter}
        </h1>
        <span className="clock">
          <Clock size={18} />
          {duration(a.limit ? a.limit - a.elapsed : a.elapsed)}
        </span>
        {!mock && (
          <button
            className="icon"
            onClick={() => paused(true)}
            aria-label="Pause"
          >
            <Pause size={20} />
          </button>
        )}
        {document.fullscreenEnabled && (
          <button
            className="icon"
            aria-label="Toggle fullscreen"
            onClick={() => {
              (full
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
              ).catch(() => fail("Fullscreen unavailable."));
            }}
          >
            {full ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>
        )}
      </div>
      <Bar value={(count / a.items.length) * 100} />
      <div className="line flex-wrap">
        <strong>
          {mock ? "Response" : "Question"} {a.index + 1} of {a.items.length}
        </strong>
        <small>
          {a.mode} · {count} answered · {status}
        </small>
      </div>
      {error && <p role="alert">{error}</p>}
      <article key={q.id} className="panel pad stack">
        <div className="questionMeta">
          <div className="line">
            <span className="flex-1">
              {a.activity && !mock && (
                <small className="block">
                  {q.subject} · {q.chapter}
                </small>
              )}
              {q.book} · {q.marks} mark{q.marks !== 1 ? "s" : ""}
              {q.challenge && q.source.kind !== "original" && (
                <small className="block">Boardly challenge</small>
              )}
            </span>
            <button
              aria-label="Flag for review"
              aria-pressed={a.flags.includes(q.id)}
              className="icon"
              onClick={() => update({ flags: toggle(a.flags, q.id) })}
            >
              <Flag size={20} />
            </button>
            {!mock && (
              <button
                aria-label="Bookmark"
                aria-pressed={saved.includes(q.id)}
                className="icon"
                onClick={() => mark(q.id)}
              >
                <Bookmark size={20} />
              </button>
            )}
          </div>
          <Paper q={q} />
        </div>
        {q.context && <blockquote>{q.context}</blockquote>}
        {q.parts ? (
          <CaseSheet
            q={q}
            disabled={expired}
            draft={a.cases?.[q.id]}
            edit={(draft) =>
              update({
                cases: { ...a.cases, [q.id]: draft },
                answers: { ...a.answers, [q.id]: caseAnswer(q, draft) },
              })
            }
          />
        ) : (
          <>
            <PrintedQuestion q={q} />
            {mock && (
              <p>
                Use the linked paper above. Label each part and any option you
                chose.{" "}
                {acceptsPhotos(a, q) &&
                  "You can photograph your work for self-marking."}
              </p>
            )}
            {q.options ? (
              <div className="choices">
                {q.options.map((o, i) => (
                  <button
                    key={o}
                    disabled={checked || expired}
                    className={
                      checked && o === correct
                        ? "right"
                        : checked && o === answer
                          ? "wrong"
                          : ""
                    }
                    aria-pressed={answer === o}
                    onClick={() =>
                      update({ answers: { ...a.answers, [q.id]: o } })
                    }
                  >
                    <b>{"ABCD"[i]}</b>
                    {o}
                    {checked && o === correct ? (
                      <CircleCheck className="ml-auto" size={20} />
                    ) : checked && o === answer ? (
                      <CircleX className="ml-auto" size={20} />
                    ) : (
                      answer === o && (
                        <Check className="ml-auto shrink-0" size={18} />
                      )
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="answerField">
                <div className="line">
                  <label htmlFor="written">Your answer</label>
                  <small>
                    {words} {words === 1 ? "word" : "words"}
                  </small>
                </div>
                <textarea
                  id="written"
                  aria-describedby="question"
                  disabled={expired}
                  ref={field}
                  rows={6}
                  placeholder="Write your answer here…"
                  value={answer}
                  onChange={(e) =>
                    update({
                      answers: { ...a.answers, [q.id]: e.target.value },
                    })
                  }
                />
              </div>
            )}
          </>
        )}
        {acceptsPhotos(a, q) && !expired && !pause && (
          <PhotoInput
            pages={a.photos?.[q.id]}
            caseStudy={!!q.parts}
            change={(pages) => {
              const photos = { ...latest.current.photos };
              if (pages.length) photos[q.id] = pages;
              else delete photos[q.id];
              update({ photos });
            }}
          />
        )}
        {checked && (
          <div className="feedback" role="status">
            <b>
              {answer === correct ? "Correct!" : "Correct answer · " + correct}
            </b>
            {explanation(q) && <p>{explanation(q).replace(/^— /, "")}</p>}
          </div>
        )}
        <div className="line flex-wrap studyActions">
          <button
            className="button ghost"
            disabled={!a.index}
            onClick={() => move(a.index - 1)}
          >
            <ArrowLeft /> Previous
          </button>
          {canCheck && (
            <button
              className="button primary"
              onClick={() => update({ checked: [...a.checked, q.id] })}
            >
              Check answer
            </button>
          )}
          <button
            className={canCheck ? "button ghost" : "button primary"}
            onClick={() => (last ? ask(true) : move(a.index + 1))}
          >
            {last ? "Submit" : "Next"} <ArrowRight />
          </button>
        </div>
      </article>
      <div className="flex gap-2 flex-wrap">
        {a.items.map((t, i) => (
          <button
            key={t.id}
            aria-current={a.index === i ? "step" : undefined}
            aria-label={
              "Question " +
              (i + 1) +
              (answered(a, t) ? " answered" : " unanswered") +
              (a.flags.includes(t.id) ? " flagged" : "")
            }
            className={
              "num " +
              (answered(a, t) ? "done " : "") +
              (a.index === i ? "current" : "")
            }
            onClick={() => move(i)}
          >
            {i + 1}
            {a.flags.includes(t.id) && <Flag size={12} />}
          </button>
        ))}
      </div>
      <div className="line">
        <small className="shortcuts">Alt + ← / → to navigate</small>
        <button className="textLink" onClick={() => ask(true)}>
          {mock ? "Finish exam" : "Finish practice"}
        </button>
      </div>
      {pause && !expired && (
        <Modal title="Practice paused" close={() => paused(false)}>
          <div className="stack">
            <p>
              {count} of {a.items.length} answered · {status}
            </p>
            <button className="button primary" onClick={() => paused(false)}>
              <Play /> Resume
            </button>
            <button className="button ghost" onClick={leave}>
              Save and exit
            </button>
          </div>
        </Modal>
      )}
      {confirm && !expired && (
        <Modal title="Submit your answers?" close={() => ask(false)}>
          <div className="stack">
            <p>
              {a.items.length - count} unanswered · {a.flags.length} flagged.
              Blank answers score zero. You can review your work after
              submission.
            </p>
            <button className="button primary" onClick={finish}>
              Submit answers
            </button>
            <button className="button ghost" onClick={() => ask(false)}>
              Keep working
            </button>
          </div>
        </Modal>
      )}
      {expired && error && (
        <button className="button primary" onClick={finish}>
          Retry submission
        </button>
      )}
    </div>
  );
}
