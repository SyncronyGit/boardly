import { CaseSheet } from "./Cases";
import { Paper, PrintedQuestion } from "./Paper";
import { useState } from "react";
import {
  ArrowRight,
  CircleCheck,
  CircleX,
  Info,
  Bookmark,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import { motion } from "motion/react";
import {
  chatLink,
  makeCode,
  parseCode,
  promptFor,
  tally,
  type Attempt,
} from "./engine";
import { receive } from "./store";
import { duration } from "./stats";
import { Back, Bar, go } from "./ui";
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
    <div className="stack">
      <label>
        Result code or return link
        <input
          value={input}
          onChange={(e) => set(e.target.value)}
          placeholder="Paste the B1 code here"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button
        disabled={!input.trim()}
        className="button primary self-start"
        onClick={load}
      >
        Import marks
      </button>
    </div>
  );
}
function Batch({
  a,
  i,
  refresh,
}: {
  a: Attempt;
  i: number;
  refresh: () => Promise<void>;
}) {
  const [values, set] = useState<Record<string, string>>({});
  const [error, fail] = useState("");
  const ids = a.batches[i];
  const p = promptFor(a, i, location.href);
  const url = chatLink(p);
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
  return (
    <div className="stack batch">
      <h3>
        Batch {i + 1} of {a.batches.length} · {ids.join(", ")}
      </h3>
      <details>
        <summary>Preview evaluation prompt</summary>
        <textarea
          aria-label="Prompt"
          readOnly
          rows={7}
          value={p}
          onFocus={(e) => e.currentTarget.select()}
        />
      </details>
      <div className="flex gap-2 flex-wrap">
        {url.length <= 5200 ? (
          <a
            className="button primary"
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            Evaluate with ChatGPT <ExternalLink />
          </a>
        ) : (
          <p>
            This prompt is long. Copy it or download it, then paste or attach it
            in{" "}
            <a
              className="textLink"
              href="https://chatgpt.com/"
              target="_blank"
              rel="noreferrer"
            >
              ChatGPT
            </a>
            .
          </p>
        )}
        <CopyText label="Copy prompt" text={p} />
        <PromptFile prompt={p} />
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
              <label key={id}>
                {id} · {q.text}
                <Paper q={q} review />
                <small>Out of {q.marks} · half marks allowed</small>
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
}: {
  a: Attempt;
  refresh: () => Promise<void>;
  start: Start;
  mark: (id: string) => void;
  saved: string[];
}) {
  const { total, earned, pending, percent } = tally(a);
  const missed = a.items.filter((q) => a.scores[q.id]?.value < q.marks);
  return (
    <div className="stack">
      <Back />
      <div className="panel pad stack resultHead">
        <small>{a.items[0].book} · Chapter practice</small>
        <h2>{a.items[0].chapter}</h2>
        <motion.div
          className="score"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {pending
            ? earned + (earned === 1 ? " mark" : " marks") + " so far"
            : earned + " / " + total + " · " + percent + "%"}
        </motion.div>
        <Bar value={percent} />
        <p>
          {duration(a.elapsed)} · {a.items.length} question
          {a.items.length !== 1 ? "s" : ""} ·{" "}
          {pending
            ? pending + " awaiting marks"
            : a.items.length - missed.length + " fully correct"}
        </p>
        <div className="flex flex-wrap gap-3">
          {!pending && missed.length > 0 && (
            <button
              className="button primary"
              onClick={() => start("Retry mistakes", missed)}
            >
              <RotateCcw /> Retry missed questions
            </button>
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
          <p>
            Detailed AI feedback stays in ChatGPT. Only scores are stored here.
          </p>
          {a.batches.map((_, i) => (
            <Batch key={i} a={a} i={i} refresh={refresh} />
          ))}
        </details>
      )}
      {!!pending && (
        <section className="panel pad stack">
          <h2>Written evaluation</h2>
          {!!pending && (
            <>
              <p>
                AI marks are estimates. The official marking scheme and figures
                stay out of the prompt. ChatGPT receives your answers,
                questions, source details, attempt ID and return link. Remove
                personal details before sharing. Prompts may appear in browser
                history.
              </p>
              <p>
                Press Send if needed, then open the return link in this browser.
                Only marks return. If the prompt is cut off, copy it manually.
              </p>
            </>
          )}
          {a.batches.map((_, i) => (
            <Batch key={i} a={a} i={i} refresh={refresh} />
          ))}
          {!!pending && (
            <details>
              <summary>Paste a result code</summary>
              <ImportCode id={a.id} refresh={refresh} />
            </details>
          )}
          <small>
            AI-assisted and manual marks are unverified practice scores. Each
            batch can be saved once.
          </small>
        </section>
      )}
      <h2>Answer review</h2>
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
                : "" + q.marks + " marks"}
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
              {" "}
              <PrintedQuestion q={q} review />
              <p className="answer">
                {a.answers[q.id]?.trim() || "Unanswered"}
              </p>
            </>
          )}

          <Paper q={q} review />
        </article>
      ))}
      <small>
        Chapter practice · {a.items[0].book} · {a.items[0].chapter}
      </small>
    </div>
  );
}
