import { archives, citation, supplement } from "./content";
import type { Question } from "./engine";
import { asset } from "./ui";

export function Paper({
  q,
  review = false,
}: {
  q: Question;
  review?: boolean;
}) {
  if (q.source.kind) {
    const links = supplement(q);
    return (
      <div className="paperInfo">
        {links ? (
          <a target="_blank" rel="noopener noreferrer" href={links.pdf}>
            {citation(q)}
          </a>
        ) : (
          <strong>{citation(q)}</strong>
        )}
        {q.source.kind === "bank" && (
          <small>Boardly practice marks · No official rubric included</small>
        )}
        {review && links?.scheme && (
          <a target="_blank" rel="noopener noreferrer" href={links.scheme}>
            CBSE sample marking scheme · PDF
          </a>
        )}
        {review && q.options && (
          <strong>Correct answer · {q.options[q.correct!]}</strong>
        )}
        {review && q.reference && <p>{q.reference}</p>}
      </div>
    );
  }
  const { paper, scheme } = archives(q);
  return (
    <div className="paperInfo">
      <a href={paper.url} target="_blank" rel="noopener noreferrer">
        {citation(q)}
      </a>
      <small>
        Question paper · {paper.format} · {paper.size}
        {review && <span className="block">{q.source.file}</span>}
      </small>
      {q.figure && (
        <img
          className="diagram"
          src={asset(q.figure)}
          alt="Circle centred at O. A lies on PQ and B lies on PR. Tangent AB meets OP at C between O and P."
        />
      )}
      {review && (
        <>
          <a href={scheme} target="_blank" rel="noopener noreferrer">
            CBSE marking scheme · ZIP
          </a>
          <small>
            Open {q.source.schemeFile} and find Q{q.source.number} for paper{" "}
            {q.source.paper}.
          </small>
        </>
      )}
    </div>
  );
}

export function PrintedQuestion({
  q,
  review = false,
}: {
  q: Question;
  review?: boolean;
}) {
  const Heading = review ? "h3" : "h2";
  const id = review ? undefined : "question";
  const [intro, intervals, frequencies, end] = q.text.split("\n");
  const groups = intervals?.match(/\d+ – \d+/g);
  const values = frequencies?.replace(/^Frequency\s*:?\s*/, "").split(" ");
  if (q.chapterId !== "M13" || !groups || groups.length !== values?.length)
    return (
      <Heading id={id} className="boardText">
        {q.text}
      </Heading>
    );
  return (
    <div id={id}>
      <Heading className="boardText">{intro}</Heading>
      <table className="distribution">
        <thead>
          <tr>
            <th scope="col">{intervals.split(/\d/)[0]}</th>
            <th scope="col">Frequency</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g, i) => (
            <tr key={g}>
              <th scope="row">{g}</th>
              <td>{values[i]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {end && <p className="boardText">{end}</p>}
    </div>
  );
}
