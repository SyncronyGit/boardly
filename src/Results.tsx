import { CaseSheet } from "./Cases";
import { Paper, PrintedQuestion } from "./Paper";
import { useState } from "react";
import {
  ArrowRight,
  CircleCheck,
  CircleHelp,
  CircleX,
  Info,
  Bookmark,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import {
  evaluationLink,
  makeCode,
  parseCode,
  promptFor,
  tally,
  type Attempt,
} from "./engine";
import { receive } from "./store";
import { duration } from "./stats";
import { Bar, go, Modal } from "./ui";
import type { Start } from "./Chapters";

function PromptFile({ prompt }: { prompt: string }) {
  return (
    <a
      className="button ghost"
      href={
        "data:text/plain;charset=utf-8," +
        encodeURIComponent(prompt.toWellFormed())
      }
      download="boardly-evaluation.txt"
    >
      <Download /> Download prompt
    </a>
  );
}
function CopyText({ text, label }: { text: string; label: string }) {
  const [status, set] = useState("");
  return (
    <button
      className="button ghost"
      onClick={() =>
        navigator.clipboard
          ?.writeText(text)
          .then(() => set("Copied"))
          .catch(() => set("Select and copy instead")) ??
        set("Select and copy instead")
      }
    >
      <Copy />
      {status || label}
    </button>
  );
}
export function ImportCode({
  id,
  refresh,
}: {
  id?: string;
  refresh: () => Promise<void>;
}) {
  const [input, set] = useState("");
  const [error, fail] = useState("");
  async function load() {
    try {
      if (id && parseCode(input).id !== id)
        throw Error("The code belongs to a different attempt.");
      const saved = await receive(input);
      await refresh();
      go("results/" + saved.id);
      set("");
      fail("");
    } catch (e) {
      fail((e as Error).message);
    }
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        void load();
      }}
    >
      <label>
        Result code or return link
        <input
          value={input}
          onChange={(e) => {
            set(e.target.value);
            fail("");
          }}
          placeholder="Paste a B1 code or link"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={!input.trim()} className="button primary self-start">
        Import marks
      </button>
    </form>
  );
}

function PromptPreview({ prompt }: { prompt: string }) {
  return (
    <details>
      <summary>Preview evaluation prompt</summary>
      <small>Official marking schemes and diagrams aren’t included.</small>
      <textarea
        aria-label="Prompt"
        readOnly
        rows={7}
        value={prompt}
        onFocus={(e) => e.currentTarget.select()}
      />
    </details>
  );
}

function EvaluationGuide({
  prompt,
  close,
  onContinue,
}: {
  prompt?: string;
  close: () => void;
  onContinue: () => void;
}) {
  const url = prompt ? evaluationLink(prompt) : undefined;
  return (
    <Modal title="How evaluation works" close={close}>
      <div className="stack guide">
        <ol>
          <li>
            <strong>
              {url !== null
                ? "Check what you’re sharing"
                : "Copy or download the prompt"}
            </strong>
            <p>
              {url !== null
                ? "Check your questions and answers for personal details. Opening ChatGPT shares the prompt in a new tab."
                : "This prompt is too long for a link. Check it for personal details, then paste it or attach the file in ChatGPT."}
            </p>
            {prompt && <PromptPreview prompt={prompt} />}
            {prompt && !url && (
              <div className="flex flex-wrap gap-2 mt-3">
                <CopyText text={prompt} label="Copy prompt" />
                <PromptFile prompt={prompt} />
              </div>
            )}
          </li>
          <li>
            <strong>Send the prompt in ChatGPT</strong>
            <p>
              {url !== null &&
                "If the prompt is missing or cut off, copy it from Boardly. "}
              Read the feedback and check the estimated marks.
            </p>
          </li>
          <li>
            <strong>Save your marks in Boardly</strong>
            <p>
              Use the return link in this browser or paste the B1 code here.
              Only marks come back. Feedback stays in ChatGPT.
            </p>
          </li>
        </ol>
        {prompt ? (
          <a
            className="button primary"
            href={url ?? "https://chatgpt.com/"}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              onContinue();
              close();
            }}
          >
            Open ChatGPT <ExternalLink />
          </a>
        ) : (
          <button className="button primary" onClick={close}>
            Got it
          </button>
        )}
      </div>
    </Modal>
  );
}

function Batch({
  a,
  i,
  refresh,
  showGuide,
}: {
  a: Attempt;
  i: number;
  showGuide?: (prompt: string) => void;
  refresh: () => Promise<void>;
}) {
  const [values, set] = useState<Record<string, string>>({});
  const [error, fail] = useState("");
  const ids = a.batches[i];
  async function apply() {
    try {
      await receive(makeCode(a, i, values), true);
      await refresh();
    } catch (e) {
      fail((e as Error).message);
    }
  }
  if (a.scores[ids[0]]) {
    const code = makeCode(
      a,
      i,
      Object.fromEntries(ids.map((id) => [id, String(a.scores[id].value)])),
    );
    return (
      <details>
        <summary>
          Batch {i + 1} · {a.scores[ids[0]].via} · Saved
        </summary>
        <code>{code}</code>
        <CopyText label="Copy result code" text={code} />
      </details>
    );
  }
  const prompt = promptFor(a, i, location.href);
  const url = evaluationLink(prompt);
  return (
    <div className="batch">
      {a.batches.length > 1 && (
        <h3>
          Batch {i + 1} of {a.batches.length} ·{" "}
          {ids
            .map((id) => "Q" + (a.items.findIndex((q) => q.id === id) + 1))
            .join(", ")}
        </h3>
      )}
      <PromptPreview prompt={prompt} />
      {!url && (
        <p>
          This prompt is too long for a link. Copy it or download it first, then
          paste it or attach the file in ChatGPT.
        </p>
      )}
      <div className="evaluationActions">
        <a
          className="button primary"
          href={url ?? "https://chatgpt.com/"}
          target="_blank"
          rel="noreferrer"
          aria-haspopup={showGuide ? "dialog" : undefined}
          onClick={(e) => {
            if (showGuide) {
              e.preventDefault();
              showGuide(prompt);
            }
          }}
        >
          {url ? "Evaluate with ChatGPT" : "Open ChatGPT"} <ExternalLink />
        </a>
        <CopyText label="Copy prompt" text={prompt} />
        <PromptFile prompt={prompt} />
      </div>
      <details>
        <summary>Enter marks manually</summary>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void apply();
          }}
        >
          {ids.map((id) => {
            const q = a.items.find((t) => t.id === id)!;
            return (
              <div key={id} className="manualMark">
                <strong>{q.text}</strong>
                <Paper q={q} review />
                <label>
                  Marks for Q{a.items.indexOf(q) + 1}
                  <small className="block">
                    Out of {q.marks} · half marks allowed
                  </small>
                  <input
                    value={values[id] ?? ""}
                    onChange={(e) => set({ ...values, [id]: e.target.value })}
                    type="number"
                    step=".5"
                    required
                    min="0"
                    max={q.marks}
                  />
                </label>
              </div>
            );
          })}
          {error && <p role="alert">{error}</p>}
          <button className="button primary">Save manual marks</button>
        </form>
      </details>
    </div>
  );
}
export function Results({
  a,
  refresh,
  start,
  mark,
  saved,
  evaluationIntroSeen,
  onContinue,
}: {
  a: Attempt;
  evaluationIntroSeen: boolean;
  onContinue: () => void;
  refresh: () => Promise<void>;
  start: Start;
  mark: (id: string) => void;
  saved: string[];
}) {
  const [guide, showGuide] = useState<string | null>();
  const help = (
    <button
      className="icon"
      aria-label="How evaluation works"
      title="How evaluation works"
      aria-haspopup="dialog"
      onClick={() => showGuide(null)}
    >
      <CircleHelp />
    </button>
  );
  const { total, earned, pending, percent } = tally(a);
  const missed = a.items.filter((q) => a.scores[q.id]?.value < q.marks);
  return (
    <div className="stack">
      <div className="panel stack resultHead">
        <div className="chapterSummary">
          <h2>{a.items[0].chapter}</h2>
          <small>
            {a.items[0].book} · {duration(a.elapsed)} · {a.items.length}{" "}
            question{a.items.length !== 1 ? "s" : ""}
          </small>
        </div>
        {!pending && (
          <>
            <div className="score">
              {earned}
              <span>
                {" "}
                / {total} · {percent}%
              </span>
            </div>
            <Bar value={percent} />
            <p>{a.items.length - missed.length} fully correct</p>
          </>
        )}
        <div className="line flex-wrap resultActions">
          {pending ? (
            <div>
              <strong>
                {pending} {pending === 1 ? "answer" : "answers"} awaiting marks
              </strong>
              {pending < a.items.length && (
                <small className="block">
                  {earned} {earned === 1 ? "mark" : "marks"} so far
                </small>
              )}
            </div>
          ) : (
            missed.length > 0 && (
              <button
                className="button primary"
                onClick={() => start("Retry mistakes", missed)}
              >
                <RotateCcw /> Retry missed questions
              </button>
            )
          )}
          <button
            className="button ghost"
            onClick={() => start(a.name, a.items, a.mode, a.limit / 60)}
          >
            Retry set <ArrowRight />
          </button>
        </div>
      </div>
      {!!a.batches.length && !pending && (
        <details className="panel savedCodes">
          <summary>Written marks saved · Unverified practice</summary>
          <p>These are practice scores. Any AI feedback stays in ChatGPT.</p>
          {a.batches.map((_, i) => (
            <Batch key={i} a={a} i={i} refresh={refresh} />
          ))}
        </details>
      )}
      {!!pending && (
        <section className="panel evaluation">
          <div className="flex items-center gap-2">
            <h2>Written evaluation</h2>
            {help}
          </div>
          <p>
            ChatGPT estimates marks from your questions and answers. The prompt
            includes sources, an attempt ID and a return link. Check for
            personal details first. The prompt may appear in browser history.
          </p>
          {a.batches.map((_, i) => (
            <Batch
              key={i}
              a={a}
              i={i}
              refresh={refresh}
              showGuide={evaluationIntroSeen ? undefined : showGuide}
            />
          ))}
          <details>
            <summary>Paste a result code</summary>
            <ImportCode id={a.id} refresh={refresh} />
          </details>
          <small>
            Open the return link in this browser or paste the B1 code. AI and
            manual marks are unverified and can only be saved once per batch.
          </small>
        </section>
      )}
      <div className="flex items-center gap-2">
        <h2>Answer review</h2>
        {!pending && help}
      </div>
      {guide !== undefined && (
        <EvaluationGuide
          prompt={guide ?? undefined}
          close={() => showGuide(undefined)}
          onContinue={onContinue}
        />
      )}
      {a.items.map((q, i) => (
        <article className="panel pad review" key={q.id}>
          <div className="line">
            <small className="mr-auto">
              Q{i + 1} · {q.id}
            </small>{" "}
            <strong className="line">
              {!a.scores[q.id] ? (
                <Info size={18} aria-label="Pending" />
              ) : a.scores[q.id].value === q.marks ? (
                <CircleCheck size={18} aria-label="Full marks" />
              ) : a.scores[q.id].value === 0 ? (
                <CircleX size={18} aria-label="No marks" />
              ) : (
                <Info size={18} aria-label="Partial marks" />
              )}
              {a.scores[q.id]
                ? (a.scores[q.id].via === "Local"
                    ? "Automatic"
                    : a.scores[q.id].via) +
                  " · " +
                  a.scores[q.id].value +
                  " / " +
                  q.marks
                : "Pending · " + q.marks + (q.marks === 1 ? " mark" : " marks")}
            </strong>
            <button
              className="icon"
              aria-label="Bookmark"
              aria-pressed={saved.includes(q.id)}
              onClick={() => mark(q.id)}
            >
              <Bookmark size={20} />
            </button>
          </div>
          {q.context && <blockquote>{q.context}</blockquote>}
          {q.parts ? (
            <CaseSheet q={q} draft={a.cases?.[q.id]} />
          ) : (
            <>
              <PrintedQuestion q={q} review />
              <p className="answer">
                {a.answers[q.id]?.trim() || "Unanswered"}
              </p>
            </>
          )}

          <Paper q={q} review />
        </article>
      ))}
    </div>
  );
}
