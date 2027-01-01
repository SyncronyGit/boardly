import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  Layers,
  Trees,
  Waves,
  Wheat,
  Mountain,
  Factory,
  Bridge,
  Flag,
  Landmark,
  Globe2,
  Newspaper,
  Scale,
  Users,
  Vote,
  Banknote,
  ChartColumn,
  Triangle,
  Circle,
  Dice5,
  Sigma,
  FlaskConical,
  Atom,
  Leaf,
  Cpu,
  NotebookPen,
  ScrollText,
  BookText,
  Calculator,
  Magnet,
  Eye,
  Zap,
  Pyramid,
  Radical,
  Percent,
  Dna,
  TestTube,
  ListOrdered,
  Axis3D,
  Shapes,
  Sun,
  Coins,
  Handshake,
  ShoppingBag,
  Earth,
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
import { SubjectTabs } from "./Maxx";
import { Bar, Empty } from "./ui";
import type { Attempt, Question } from "./engine";
export type Start = (
  name: string,
  items: Question[],
  mode?: Attempt["mode"],
  minutes?: number,
  activity?: Attempt["activity"],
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
const chapterIcons: Record<string, typeof BookOpen> = {
  G1: Layers,
  G2: Trees,
  G3: Waves,
  G4: Wheat,
  G5: Mountain,
  G6: Factory,
  G7: Bridge,
  H1: Flag,
  H2: Landmark,
  H3: Globe2,
  H4: Factory,
  H5: Newspaper,
  C1: Handshake,
  C2: Landmark,
  C3: Users,
  C4: Vote,
  C5: Scale,
  E1: ChartColumn,
  E2: Factory,
  E3: Banknote,
  E4: Earth,
  E5: ShoppingBag,
  M1: Calculator,
  M2: Sigma,
  M3: Axis3D,
  M4: Radical,
  M5: ListOrdered,
  M6: Triangle,
  M7: Axis3D,
  M8: Triangle,
  M9: Shapes,
  M10: Circle,
  M11: Percent,
  M12: Pyramid,
  M13: ChartColumn,
  M14: Dice5,
  S1: FlaskConical,
  S2: TestTube,
  S3: Coins,
  S4: Atom,
  S5: Leaf,
  S6: Zap,
  S7: Trees,
  S8: Dna,
  S9: Sun,
  S10: Eye,
  S11: Zap,
  S12: Magnet,
  S13: Earth,
  S14: Atom,
  F: BookOpen,
  V: ScrollText,
  B: BookText,
  W: NotebookPen,
  L: NotebookPen,
  U: Users,
  A: Cpu,
};
export function ChapterList({
  current,
  choose,
  browse = choose,
  preview,
  covered,
}: Selection & {
  preview?: (c?: Chapter) => void;
  browse?: Selection["choose"];
  covered: Set<string>;
}) {
  const [query, search] = useState<string | null>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<number>(undefined);
  function clearPreview() {
    clearTimeout(hoverTimer.current);
    preview?.();
  }
  useEffect(() => {
    return () => {
      clearTimeout(hoverTimer.current);
      preview?.();
    };
  }, [preview, current.book, query]);
  const active = !!query?.trim();
  const list = active ? findChapters(query!) : group(current);
  return (
    <section className="catalog">
      <SubjectTabs current={current} directory={!preview} />
      <div className="line chapterHead">
        {preview ? (
          <div className="libraryTitle">
            <h1 aria-label="Practice by chapter">
              {current.book}
              {books(current.subject).length > 1 && (
                <>
                  <ChevronDown size={22} />
                  <select
                    aria-label="Book"
                    value={current.book}
                    onChange={(e) =>
                      choose(
                        chapters.find(
                          (c) =>
                            c.subject === current.subject &&
                            c.book === e.target.value,
                        )!,
                      )
                    }
                  >
                    {books(current.subject).map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </>
              )}
            </h1>
            <p className="subtitle">
              CBSE Class 10 ·{" "}
              {group(current).reduce((n, c) => n + c.ids.length, 0)} total
              questions
            </p>
          </div>
        ) : (
          <h2>Practice by chapter</h2>
        )}
        <button
          className="icon"
          ref={searchButton}
          aria-expanded={query !== null}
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
            if (e.key === "Escape") {
              search(null);
              searchButton.current?.focus();
            }
          }}
        />
      ) : (
        !preview && <Selectors current={current} choose={browse} />
      )}
      {active && (
        <small role="status" className="block">
          {list.length
            ? list.length + " matching chapter" + (list.length === 1 ? "" : "s")
            : "No matches. Try a chapter title or subject."}
        </small>
      )}
      <div className="chapterList" key={current.book}>
        {list.map((c) => {
          const Icon = chapterIcons[c.id] ?? chapterIcons[c.id[0]] ?? BookOpen;
          const primary = c.regularCount
            ? c.ids.slice(0, c.regularCount)
            : c.ids;
          const pct = Math.round(
            (100 * primary.filter((id) => covered.has(id)).length) /
              primary.length,
          );
          return (
            <div
              key={c.id}
              className="chapterItem"
              onPointerEnter={(e) => {
                if (preview && e.pointerType === "mouse")
                  hoverTimer.current = window.setTimeout(() => preview(c), 100);
              }}
              onPointerLeave={clearPreview}
              onKeyDown={(e) => {
                if (e.key === "Escape") clearPreview();
              }}
            >
              {preview && (
                <button
                  className="pin icon"
                  aria-label={"Preview " + c.title}
                  title={"Select " + c.title + " for practice"}
                  aria-pressed={c.id === current.id}
                  onClick={() => {
                    choose(c);
                    clearPreview();
                    document
                      .querySelector(".canvas")
                      ?.scrollIntoView({ block: "nearest" });
                  }}
                >
                  <Icon />
                </button>
              )}
              <a
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) preview?.(c);
                }}
                onBlur={() => preview?.()}
                href={"#/chapter/" + c.id}
                className="chapterRow"
                onClick={() => choose(c)}
              >
                {!preview && (
                  <span className="thumb">
                    <Icon size={26} />
                  </span>
                )}
                <span className="chapterText">
                  <strong>{c.title}</strong>
                  <small>
                    {active ? c.book + " · " : ""}
                    {c.regularCount > 0 &&
                      c.regularCount +
                        " question" +
                        (c.regularCount === 1 ? "" : "s") +
                        " · "}
                    {c.extraCount} extras{pct > 0 && " · " + pct + "% done"}
                  </small>
                  {c.note && <small>{c.note}</small>}
                  {pct > 0 && <Bar value={pct} />}
                </span>
                <ChevronRight size={16} />
              </a>
            </div>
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
        Question totals include optional extras. Chapter bars track regular
        practice where available.
      </p>
      {subjects.map((s) => {
        const list = chapters.filter((c) => c.subject === s);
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
              className="button primary self-start"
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
                  {q.context && <small className="block">{q.context}</small>}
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
