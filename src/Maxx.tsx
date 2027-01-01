import { PhotoInput, PhotoReview } from "./Photos";

import { useState } from "react";
import { CircleCheck, CircleX, Clock3 } from "lucide-react";
import type { Selection } from "./Chapters";
import { Bar } from "./ui";
import { byId } from "./content";
import items from "./content/maxx/realNumbers.json";

type TabsProps = Pick<Selection, "current"> & {
  directory: boolean;
  active?: boolean;
  choose?: Selection["choose"];
};

export function SubjectTabs({ current, directory, active, choose }: TabsProps) {
  return (
    <nav
      className="segments subjectTabs"
      aria-label={current.subject + " practice"}
    >
      <a
        className="button"
        href={directory ? "#/subjects/" + current.book : "#/"}
        aria-current={!active ? "page" : undefined}
        onClick={() => choose?.(current)}
      >
        Chapters
      </a>
      <a
        className="button"
        href={"#/maxx/" + current.id + (directory ? "?directory" : "")}
        aria-current={active ? "page" : undefined}
      >
        Boardly Maxx
      </a>
    </nav>
  );
}

export function Maxx(props: Selection & { directory: boolean }) {
  const chapter = byId("M1");
  return (
    <>
      <SubjectTabs {...props} active />
      {props.current.subject === chapter.subject ? (
        <section className="stack">
          <div>
            <small>
              {chapter.subject} · Chapter {chapter.number}
            </small>
            <h2>{chapter.title}</h2>
          </div>
          <p>54 MCQs · 48 written questions including a case study</p>
          <Quiz items={items} />
        </section>
      ) : (
        <section className="panel empty">
          <Clock3 size={32} aria-hidden />
          <h2>Coming soon</h2>
          <p>Boardly Maxx for {props.current.subject}</p>
        </section>
      )}
    </>
  );
}

type MCQ = {
  source: string;
  text: string;
  options: string[];
  correct: number;
  explanation: string;
};

function Quiz({ items }: { items: MCQ[] }) {
  const [index, jump] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [pages, savePages] = useState<Record<number, Blob[]>>({});
  const question = items[index];
  const choice = answers[index];
  const answered = Object.keys(answers).length;
  const score = items.filter((q, i) => answers[i] === q.correct).length;
  const total = items.filter((q) => q.correct >= 0).length;
  const graded = question.correct >= 0;
  const written = !question.options.length;
  const done = answered === items.length;
  const letter = "ABCD"[question.correct];

  return (
    <div className="stack">
      <div>
        <div className="line mb-2">
          <select
            aria-label="Question"
            value={index}
            onChange={(e) => jump(Number(e.target.value))}
          >
            {items.map((q, i) => (
              <option key={i} value={i}>
                Q{i + 1} ·{" "}
                {q.options.length
                  ? "MCQ"
                  : i === 101
                    ? "Case study"
                    : "Written"}
              </option>
            ))}
          </select>
          <small>
            {answered} / {items.length} reviewed
          </small>
        </div>
        <Bar value={(answered / items.length) * 100} />
      </div>
      <small>
        {question.source} · MCQ score {score} / {total}
      </small>
      <h3 className="boardText" id="maxx-prompt" aria-live="polite">
        {question.text}
      </h3>
      {written && (
        <div key={index} className="grid gap-2">
          <PhotoInput
            pages={pages[index]}
            change={(p) =>
              savePages((previous) => ({ ...previous, [index]: p }))
            }
          />
          {pages[index]?.length ? (
            <>
              <small>These photos leave the quiz when you exit.</small>
              <PhotoReview
                question={"Mathematics: " + question.text}
                pages={pages[index]}
              />
            </>
          ) : null}
        </div>
      )}
      {written && (
        <button
          className="button"
          aria-expanded={choice !== undefined}
          onClick={() => setAnswers({ ...answers, [index]: 0 })}
          disabled={choice !== undefined}
        >
          Show worked solution
        </button>
      )}
      <div className="choices" role="group" aria-labelledby="maxx-prompt">
        {question.options.map((text, i) => {
          const right = choice !== undefined && i === question.correct;
          const wrong = graded && choice === i && !right;
          return (
            <button
              key={i}
              aria-pressed={choice === i}
              disabled={choice !== undefined}
              className={right ? "right" : wrong ? "wrong" : ""}
              onClick={() => {
                setAnswers({ ...answers, [index]: i });
              }}
            >
              <b>{"ABCD"[i]}</b>
              {text}
              {right && <CircleCheck className="ml-auto" size={20} />}
              {wrong && <CircleX className="ml-auto" size={20} />}
            </button>
          );
        })}
      </div>
      <div role="status">
        {choice !== undefined && (
          <div className="answer">
            <strong>
              {written
                ? "Worked solution"
                : !graded
                  ? "Unscored · See source note"
                  : choice === question.correct
                    ? "Correct!"
                    : "The correct answer is " + letter + "."}
            </strong>{" "}
            {question.explanation}
            {done && (
              <strong className="block mt-2">
                MCQ score · {score} / {total}
              </strong>
            )}
          </div>
        )}
      </div>
      <div className="line">
        <button
          className="button"
          disabled={index === 0}
          onClick={() => jump(index - 1)}
        >
          Previous
        </button>
        {index + 1 < items.length ? (
          <button
            className="button primary"
            disabled={choice === undefined}
            onClick={() => jump(index + 1)}
          >
            Next
          </button>
        ) : (
          <button
            className="button primary"

            onClick={() => {
              if (!done) {
                jump(items.findIndex((_, i) => answers[i] === undefined));
                return;
              }
              setAnswers({});
              jump(0);
            }}
          >
            {done ? "Try again" : "First skipped"}
          </button>
        )}
      </div>
    </div>
  );
}
