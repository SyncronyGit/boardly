import { Pages, PhotoReview, usePhotoLinks } from "./Photos";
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
import {
  evaluationLink,
  correctionPrompt,
  BatchMismatch,
  checkBatch,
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
      type="button"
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
  initial = "",
  attempt,
  batchIndex,
  repair,
  refresh,
}: {
  initial?: string;
  attempt?: Attempt;
  batchIndex?: number;
  repair?: string;
  refresh: () => Promise<void>;
}) {
  const [input, set] = useState(initial);
  const [error, fail] = useState("");
  const [mismatch, suggest] = useState<BatchMismatch>();
  async function load() {
    suggest(undefined);
    try {
      const parsed = parseCode(input);
      if (attempt && parsed.id !== attempt.id)
        throw Error("The code belongs to a different attempt.");
      if (attempt) checkBatch(attempt, parsed.index, parsed.pairs);
      if (batchIndex !== undefined && parsed.index !== batchIndex)
        throw Error(
          `This code is for batch ${parsed.index + 1}. Paste the code for batch ${batchIndex + 1} here.`,
        );
      const saved = await receive(input);
      await refresh();
      go("results/" + saved.id);
      set("");
      fail("");
    } catch (e) {
      if (e instanceof BatchMismatch) suggest(e);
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
        {batchIndex !== undefined && ` for batch ${batchIndex + 1}`}
        <textarea
          rows={2}
          autoCapitalize="none"
          spellCheck={false}
          value={input}
          onChange={(e) => {
            suggest(undefined);
            set(e.target.value);
            fail("");
          }}
          placeholder="Paste a B1 code, return link or reply"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {mismatch?.suggestion ? (
        <div className="grid gap-2">
          <code>{mismatch.suggestion}</code>
          {batchIndex === undefined || batchIndex === mismatch.target ? (
            <button
              type="button"
              className="button ghost"
              onClick={() => {
                set(mismatch.suggestion!);
                suggest(undefined);
                fail("");
              }}
            >
              Use batch {mismatch.target + 1} code for review
            </button>
          ) : (
            <CopyText
              label={"Copy code for batch " + (mismatch.target + 1)}
              text={mismatch.suggestion}
            />
          )}
        </div>
      ) : (
        error &&
        repair && (
          <div className="grid gap-2">
            <small>
              If ChatGPT changed the code, paste this request into the same chat
              to reformat the marks.
            </small>
            <CopyText label="Copy correction request" text={repair} />
          </div>
        )
      )}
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
  prompt: string;
  close: () => void;
  onContinue: () => void;
}) {
  const url = evaluationLink(prompt);
  return (
    <Modal title="How evaluation works" close={close}>
      <div className="stack guide">
        <ol>
          <li>
            <strong>
              {url
                ? "Check what you’re sharing"
                : "Copy or download the prompt"}
            </strong>
            <p>
              {url
                ? "Check your questions and answers for personal details. Opening ChatGPT shares the prompt in a new tab."
                : "This prompt is too long for a link. Check it for personal details, then paste it or attach the file in ChatGPT."}
            </p>
            <PromptPreview prompt={prompt} />
            {!url && (
              <div className="flex flex-wrap gap-2 mt-3">
                <CopyText text={prompt} label="Copy prompt" />
                <PromptFile prompt={prompt} />
              </div>
            )}
          </li>
          <li>
            <strong>Send the prompt in ChatGPT</strong>
            <p>
              {url &&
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
      </div>
    </Modal>
  );
}

function Batch({
  a,
  i,
  refresh,
  onGuide,
}: {
  a: Attempt;
  i: number;
  onGuide?: () => void;
  refresh: () => Promise<void>;
}) {
  const [values, set] = useState<Record<string, string>>({});
  const [error, fail] = useState("");
  const [guide, showGuide] = useState(false);
  const ids = a.batches[i];
  const photos = usePhotoLinks(a.photos?.[ids[0]]);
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
  const prompt = promptFor(a, i, location.href, photos.urls);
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
      {guide && onGuide && (
        <EvaluationGuide
          prompt={prompt}
          close={() => showGuide(false)}
          onContinue={onGuide}
        />
      )}
      <small>
        Batch {i + 1} · {ids.join(", ")}
      </small>
      {photos.controls}
      <PromptPreview prompt={prompt} />
      {!url && (
        <p>
          This prompt is too long for a link. Copy it or download it first, then
          paste it or attach the file in ChatGPT.
        </p>
      )}
      {!photos.busy && (
        <div className="evaluationActions">
          <a
            className="button primary"
            href={url ?? "https://chatgpt.com/"}
            target="_blank"
            rel="noreferrer"
            aria-haspopup={onGuide ? "dialog" : undefined}
            onClick={(e) => {
              if (onGuide) {
                e.preventDefault();
                showGuide(true);
              }
            }}
          >
            {photos.controls && !photos.urls
              ? "Attach manually in ChatGPT"
              : url
                ? "Evaluate with ChatGPT"
                : "Open ChatGPT"}{" "}
            <ExternalLink />
          </a>
          <CopyText label="Copy prompt" text={prompt} />
          <PromptFile prompt={prompt} />
        </div>
      )}
      <details>
        <summary>
          {a.batches.length > 1
            ? `Paste B1 code for batch ${i + 1}`
            : "Paste a result code"}
        </summary>
        <ImportCode
          attempt={a}
          batchIndex={i}
          refresh={refresh}
          repair={correctionPrompt(a, i)}
        />
      </details>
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
                <Pages pages={a.photos?.[q.id]} />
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
  const mock = a.activity === "mock";

  const { total, earned, pending, percent } = tally(a);
  const missed = a.items.filter((q) => a.scores[q.id]?.value < q.marks);
  return (
    <div className="stack">
      <div className="panel stack resultHead">
        <div className="chapterSummary">
          <h2>{a.activity ? a.name : a.items[0].chapter}</h2>
          <small>
            {a.activity ? a.mode : a.items[0].book} · {duration(a.elapsed)} ·{" "}
            {a.items.length} {mock ? "response" : "question"}
            {a.items.length !== 1 ? "s" : ""}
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
            !mock &&
            missed.length > 0 && (
              <button
                className="button primary"
                onClick={() =>
                  start(
                    "Retry mistakes",
                    missed,
                    "Practice",
                    0,
                    a.activity ? "revision" : undefined,
                  )
                }
              >
                <RotateCcw /> Retry missed questions
              </button>
            )
          )}
          <button
            className="button ghost"
            onClick={() =>
              start(
                a.activity === "daily" ? "Daily quiz retry" : a.name,
                a.items,
                a.mode,
                a.limit / 60,
                a.activity === "daily" ? "revision" : a.activity,
              )
            }
          >
            Retry set <ArrowRight />
          </button>
        </div>
      </div>
      {mock && (
        <p>
          Compare your work with the CBSE marking scheme below. Save each mark
          once, using half marks if needed. Manual scores are unverified and
          separate from chapter progress.
        </p>
      )}
      {!mock && !!missed.length && (
        <a className="textLink self-start" href="#/revision/notebook">
          Open mistake notebook
        </a>
      )}
      {!mock && !!a.batches.length && !pending && (
        <details className="panel savedCodes">
          <summary>Written marks saved · Unverified practice</summary>
          <p>These are practice scores. Any AI feedback stays in ChatGPT.</p>
          {a.batches.map((_, i) => (
            <Batch key={i} a={a} i={i} refresh={refresh} />
          ))}
        </details>
      )}
      {!mock && !!pending && (
        <section className="panel evaluation">
          <h2>Written evaluation</h2>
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
              onGuide={evaluationIntroSeen ? undefined : onContinue}
            />
          ))}
          <small>
            Open the return link in this browser or paste the B1 code. AI and
            manual marks are unverified and can only be saved once per batch.
          </small>
        </section>
      )}
      <h2>Answer review</h2>
      {a.items.map((q, i) => (
        <article className="panel pad review" key={q.id}>
          <div className="line">
            <small className="mr-auto">
              {mock ? (
                q.book
              ) : (
                <>
                  {a.activity && <span className="block">{q.chapter}</span>}Q
                  {i + 1} · {q.id}
                </>
              )}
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
            {!mock && (
              <button
                className="icon"
                aria-label="Bookmark"
                aria-pressed={saved.includes(q.id)}
                onClick={() => mark(q.id)}
              >
                <Bookmark size={20} />
              </button>
            )}
          </div>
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
                  (a.photos?.[q.id]?.length ? "Photo answer" : "Unanswered")}
              </p>
            </>
          )}

          <Pages pages={a.photos?.[q.id]} />
          {mock && a.photos?.[q.id]?.length ? (
            <PhotoReview
              pages={a.photos[q.id]}
              question={`CBSE ${q.subject}, ${q.book}, ${q.text}. The question is in a separate paper. Ask for it if missing before reviewing. Typed answer: ${a.answers[q.id] ?? ""}`}
            />
          ) : null}
          <Paper q={q} review />
          {mock && !a.scores[q.id] && (
            <MockMark a={a} index={i} refresh={refresh} />
          )}
        </article>
      ))}
    </div>
  );
}

function MockMark({
  a,
  index,
  refresh,
}: {
  a: Attempt;
  index: number;
  refresh: () => Promise<void>;
}) {
  const q = a.items[index];
  const [error, fail] = useState("");
  return (
    <form
      className="line flex-wrap"
      onSubmit={async (e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get("marks"));
        try {
          const batch = a.batches.findIndex((ids) => ids[0] === q.id);
          await receive(makeCode(a, batch, { [q.id]: value }), true);
          await refresh();
        } catch (err) {
          fail((err as Error).message);
        }
      }}
    >
      <label>
        Marks out of {q.marks}
        <input
          type="number"
          name="marks"
          required
          min={0}
          max={q.marks}
          step={0.5}
        />
      </label>
      <button className="button ghost self-end">Save mark</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
