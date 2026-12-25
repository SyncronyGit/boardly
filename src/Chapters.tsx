import unavailable from "./content/unavailable.json";
import { useEffect, useState } from "react";
import {
  BookOpen,
  ChevronRight,
  Search,
  X,
  GraduationCap,
  LibraryBig,
  Bookmark,
} from "lucide-react";
import {
  citation,
  chapters,
  subjects,
  books,
  group,
  subtitle,
  findChapters,
  byId,
  questions,
  type Chapter,
} from "./content";
import { Bar, Empty } from "./ui";
import type { Attempt, Question } from "./engine";
export type Start = (
  name: string,
  items: Question[],
  mode?: Attempt["mode"],
  minutes?: number,
) => void;
export type Selection = { current: Chapter; choose: (c: Chapter) => void };
export function Selectors({
  current,
  choose,
  chapter = false,
}: Selection & { chapter?: boolean }) {
  const sections = books(current.subject);
  return (
    <div
      className={
        "selectors" +
        (current.subject === "English" || current.subject === "AI (417)"
          ? " longBooks"
          : "")
      }
    >
      <label>
        <GraduationCap />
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
      </label>
      {sections.length > 1 && (
        <label>
          <LibraryBig />
          <select
            aria-label="Book"
            title={current.book}
            value={current.book}
            onChange={(e) =>
              choose(
                chapters.find(
                  (c) =>
                    c.book === e.target.value && c.subject === current.subject,
                )!,
              )
            }
          >
            {sections.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
      )}
      {chapter && (
        <label className="wide">
          <BookOpen />
          <select
            aria-label="Chapter"
            value={current.id}
            onChange={(e) => choose(byId(e.target.value))}
          >
            {group(current).map((c) => (
              <option key={c.id} value={c.id}>
                {c.number}. {c.title}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
export function ChapterList({
  current,
  choose,
  browse = choose,
  covered,
}: Selection & { browse?: Selection["choose"]; covered: Set<string> }) {
  const [query, search] = useState<string | null>(null);
  const active = !!query?.trim();
  const list = active ? findChapters(query!) : group(current);
  return (
    <section className="catalog">
      <div className="line chapterHead">
        <h2>Practice by chapter</h2>
        <button
          className="icon"
          aria-label={query === null ? "Search all chapters" : "Close search"}
          onClick={() => search(query === null ? "" : null)}
        >
          {query === null ? <Search size={20} /> : <X size={20} />}
        </button>
      </div>
      {query !== null ? (
        <input
          autoFocus
          className="findChapter"
          type="search"
          placeholder="Search all subjects and chapters"
          aria-label="Chapter search"
          value={query}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") search(null);
          }}
        />
      ) : (
        <Selectors current={current} choose={browse} />
      )}
      {active && (
        <small role="status" className="mb-3">
          {list.length
            ? list.length + " matching chapter" + (list.length === 1 ? "" : "s")
            : "No matches. Try a chapter title or subject."}
        </small>
      )}
      <div className="chapterList">
        {list.map((c) => {
          const pct = Math.round(
            (100 * c.ids.filter((id) => covered.has(id)).length) / c.ids.length,
          );
          return (
            <a
              key={c.id}
              href={"#/chapter/" + c.id}
              className="chapterRow"
              onClick={() => choose(c)}
            >
              <span className={"numberTile color" + ((c.number - 1) % 5)}>
                {String(c.number).padStart(2, "0")}
              </span>
              <span className="chapterText">
                <strong>{c.title}</strong>
                <small>
                  {active ? c.book + " · " : ""}
                  {c.ids.length} question{c.ids.length === 1 ? "" : "s"}
                  {c.mcqs > 0 &&
                    " · " + c.mcqs + " MCQ" + (c.mcqs === 1 ? "" : "s")}
                </small>
                {c.note && <small className="note">{c.note}</small>}
              </span>
              <span className="percent">
                <Bar value={pct} />
                {pct}%
              </span>
              <ChevronRight size={18} />
            </a>
          );
        })}
      </div>
    </section>
  );
}
export function Subjects({
  section,
  choose,
  covered,
}: {
  section?: string;
  choose: Selection["choose"];
  covered: Set<string>;
}) {
  const match = chapters.find(
    (c) => c.book === section || c.subject === section,
  );
  if (match)
    return (
      <div className="stack">
        <a href="#/subjects" className="back">
          All subjects <ChevronRight size={16} />
          {match.subject}
        </a>
        <ChapterList
          current={match}
          choose={choose}
          browse={(c) => {
            choose(c);
            location.hash = "/subjects/" + c.book;
          }}
          covered={covered}
        />
      </div>
    );
  return (
    <div className="stack directory">
      <p>
        CBSE exams, sample papers, question banks and Boardly originals.
        Chapters without questions are listed separately.
      </p>
      {subjects.map((s) => {
        const list = chapters.filter((c) => c.subject === s);
        const missing = unavailable.filter((c) => c.subject === s);
        const ids = list.flatMap((c) => c.ids);
        return (
          <section key={s}>
            <div className="line flex-wrap mb-3">
              <h2 className="m-0">{s}</h2>
              <small>
                {ids.filter((id) => covered.has(id)).length} / {ids.length}{" "}
                answered
              </small>
            </div>
            <div className="panel rows">
              {books(s).map((b) => {
                const batch = list.filter((c) => c.book === b);
                return (
                  <a
                    key={b}
                    href={"#/subjects/" + b}
                    onClick={() => choose(batch[0])}
                  >
                    <BookOpen />
                    {b === s ? "Available chapters" : b}
                    <small className="ml-auto">
                      {batch.length} {batch[0].unit ? "unit" : "chapter"}
                      {batch.length === 1 ? "" : "s"}
                      {b === s && <span className="sr-only"> in {s}</span>}
                    </small>
                    <ChevronRight size={18} />
                  </a>
                );
              })}
            </div>
            {!!missing.length && (
              <details className="mt-3">
                <summary>Without questions ({missing.length})</summary>
                <ul className="stack mt-3">
                  {missing.map((c) => (
                    <li key={c.id}>
                      {c.book} · {c.number}. {c.title}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
export function Bookmarks({
  saved,
  mark,
  start,
}: {
  saved: string[];
  mark: (id: string) => void;
  start: Start;
}) {
  const [items, set] = useState<Question[]>();
  const [error, fail] = useState(false);
  useEffect(() => {
    let ignore = false;
    Promise.all(
      chapters
        .filter((c) => c.ids.some((id) => saved.includes(id)))
        .map(questions),
    )
      .then((groups) => {
        if (!ignore) set(groups.flat().filter((q) => saved.includes(q.id)));
      })
      .catch(() => fail(true));
    return () => {
      ignore = true;
    };
  }, [saved]);
  if (error)
    return (
      <p role="alert">
        Bookmarks couldn’t load. Check your connection and reload.
      </p>
    );
  if (!items) return <p role="status">Loading bookmarks…</p>;
  return !items.length ? (
    <Empty
      title="Your saved questions will appear here"
      body="Bookmark questions in practice to revisit them by chapter."
    />
  ) : (
    <div className="stack">
      {chapters.map((c) => {
        const qs = items.filter((q) => q.chapterId === c.id);
        if (!qs.length) return null;
        return (
          <section key={c.id} className="stack">
            <small>{subtitle(c)}</small>
            <h2>{c.title}</h2>
            <button
              className="button gold self-start"
              onClick={() => start(c.title, qs)}
            >
              Practise saved questions ({qs.length})
            </button>
            {qs.map((q) => (
              <div className="panel pad flex items-start gap-3" key={q.id}>
                <button
                  className="flex-1 text-left"
                  onClick={() => start(c.title, [q])}
                >
                  <small className="block">{citation(q)}</small>
                  {q.text}
                </button>
                <button
                  className="icon"
                  aria-label="Remove bookmark"
                  onClick={() => mark(q.id)}
                >
                  <Bookmark fill="currentColor" />
                </button>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
