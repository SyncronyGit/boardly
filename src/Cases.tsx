import { ChevronRight, Map, ArrowUpRight } from "lucide-react";
import { chapters, subjects, subtitle } from "./content";
import { Bar } from "./ui";
import type { Question, CaseDraft } from "./engine";

export function MapsLink() {
  return (
    <a href="https://mapsy-maps.vercel.app/" aria-label="Maps">
      <span>
        <Map size={21} />
      </span>
      Maps
      <ArrowUpRight className="ml-auto" size={16} />
    </a>
  );
}

export function Cases({ covered }: { covered: Set<string> }) {
  const list = chapters.filter((c) => c.caseIds.length);
  return (
    <div className="stack directory">
      <p>
        Choose a chapter. Read each passage once and answer its parts together.
        Each case counts as one question.
      </p>
      {subjects.map((subject) => {
        const group = list.filter((c) => c.subject === subject);
        if (!group.length) return null;
        return (
          <section key={subject}>
            <h2>{subject}</h2>
            <div className="panel rows">
              {group.map((c) => {
                const done = c.caseIds.filter((id) => covered.has(id)).length;
                return (
                  <a href={"#/cases/" + c.id} key={c.id}>
                    <span className="flex-1">
                      <small className="block">{subtitle(c)}</small>
                      <strong>{c.title}</strong>
                      <Bar value={(100 * done) / c.caseIds.length} />
                    </span>
                    <small>
                      {done} / {c.caseIds.length} done
                    </small>
                    <ChevronRight size={18} />
                  </a>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function CaseSheet({
  q,
  draft = {},
  edit,
  disabled,
  hasPhotos,
}: {
  q: Question;
  draft?: CaseDraft;
  edit?: (d: CaseDraft) => void;
  disabled?: boolean;
  hasPhotos?: boolean;
}) {
  const H = edit ? "h2" : "h3";
  return (
    <div className="caseSheet">
      <section className="casePassage">
        <small>Case study · {q.marks} marks</small>
        <H>{q.text}</H>
        {q.passage!.split("\n\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>
      {q.parts!.map(({ label, text, alternative, marks }) => {
        const part = draft[label] ?? { first: "", second: "", useAlt: false };
        const key = part.useAlt ? "second" : "first";
        const change = (patch: Partial<typeof part>) =>
          edit?.({ ...draft, [label]: { ...part, ...patch } });
        const option = (body: string, alt: boolean) => (
          <label className="caseOption">
            {edit ? (
              <input
                type="radio"
                disabled={disabled}
                name={q.id + label}
                checked={alt === part.useAlt}
                onChange={() => change({ useAlt: alt })}
              />
            ) : alt === part.useAlt ? (
              <strong>Selected</strong>
            ) : null}
            <span>{body}</span>
          </label>
        );
        return (
          <section className="casePart" key={label}>
            <div className="line">
              <strong>{label}</strong>
              <small className="ml-auto">
                {marks} {marks === 1 ? "mark" : "marks"}
              </small>
            </div>
            {alternative ? (
              <fieldset>
                <legend>Answer either option</legend>
                {option(text, false)}
                <div className="caseOr">OR</div>
                {option(alternative, true)}
              </fieldset>
            ) : (
              <p>{text}</p>
            )}
            {edit ? (
              <label className="answerField">
                Your answer
                <textarea
                  aria-label={"Your answer " + label}
                  rows={marks + 2}
                  value={part[key]}
                  disabled={disabled}
                  onChange={(e) => change({ [key]: e.target.value })}
                />
              </label>
            ) : (
              <p className="answer">
                {part[key].trim() ||
                  (hasPhotos ? "See attached pages" : "Unanswered")}
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
