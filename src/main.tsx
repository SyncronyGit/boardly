import { BatchMismatch } from "./engine";
import { Restore } from "./Restore";
import { defaults, exportAttempts } from "./backup";
import { Revision, revisionTitle } from "./Revision";
import { Cases, MapsLink } from "./Cases";
declare const __VERSION__: string;
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion, MotionConfig } from "motion/react";
import {
  BookOpen,
  BookText,
  Bookmark,
  ChartNoAxesColumn,
  CircleHelp,
  Flame,
  Globe2,
  Calculator,
  FlaskConical,
  Cpu,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Sun,
  Zap,
  Dumbbell,
  NotebookPen,
} from "lucide-react";
import { Maxx } from "./Maxx";
import { Dashboard } from "./Dashboard";
import { Bookmarks, Subjects, type Start } from "./Chapters";
import { Practice } from "./Practice";
import {
  chapters,
  subjects,
  byId,
  curriculum,
  papers,
  type Chapter,
} from "./content";
import { Study } from "./Study";
import { Results, ImportCode } from "./Results";
import { Streak, XP } from "./Activity";
import { Progress } from "./Progress";
import { newAttempt, type Attempt } from "./engine";
import { details } from "./stats";
import { all, clearData, save, receive } from "./store";
import { go, toggle, Modal, Back } from "./ui";
import "./style.css";
const subjectIcons: Record<string, typeof BookOpen> = {
  "Social Science": Globe2,
  Science: FlaskConical,
  Mathematics: Calculator,
  English: BookOpen,
  "AI (417)": Cpu,
};
const nav = [
  ["", "Dashboard", LayoutDashboard],
  ["subjects", "Subjects", BookOpen],
  ["practice", "Practice", Dumbbell],
  ["revision", "Revision", NotebookPen],
  ["cases", "Case studies", BookText],
  ["bookmarks", "Bookmarks", Bookmark],
  ["progress", "Progress", ChartNoAxesColumn],
  ["settings", "Settings", Settings],
  ["help", "Help & info", CircleHelp],
] as const;
function read() {
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.getItem("boardly-prefs") || "{}"),
    } as typeof defaults;
  } catch {
    return defaults;
  }
}
const media = matchMedia("(prefers-color-scheme: dark)");
function App() {
  const [hash, route] = useState(location.hash);
  const [routeName = "", id] = decodeURIPath(hash.split("?")[0]).split("/");
  const page = routeName.toLowerCase() === "results" ? "results" : routeName;
  const [prefs, set] = useState(read);
  const [system, dark] = useState(media.matches);
  const night = prefs.theme === "Dark" || (prefs.theme === "System" && system);
  const [attempts, load] = useState<Attempt[]>();
  const [showStreak, setShowStreak] = useState(false);
  const [menu, open] = useState(false);
  const [confirm, reset] = useState(false);
  const [failure, fail] = useState("");
  const [invalid, problem] = useState<Error>();
  const [importing, wait] = useState(false);
  const [starting, lock] = useState(false);
  const today = details(attempts || []);
  const current = attempts?.find((a) => a.id === id);
  const isStudy = page === "study" && current && !current.submitted;
  const title =
    (page === "revision" && revisionTitle(id)) ||
    nav.find(([p]) => page === p)?.[1] ||
    (
      {
        maxx: "Boardly Maxx",
        xp: "XP statistics",
        extra: "Practice",
        chapter: "Practice",
        results: "Results",
        study: "Practice",
      } as Record<string, string>
    )[page] ||
    "Dashboard";
  const dashboardBack =
    ["chapter", "extra", "xp", "revision"].includes(page) ||
    (["study", "results"].includes(page) && !!current?.submitted);
  const refresh = async () => load(await all());
  function update(p: Partial<typeof prefs>) {
    const next = { ...prefs, ...p };
    try {
      localStorage.setItem("boardly-prefs", JSON.stringify(next));
      set(next);
    } catch {
      fail("Unable to save settings. Check browser storage.");
    }
  }
  function mark(key: string) {
    update({ saved: toggle(prefs.saved, key) });
  }
  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", night ? "#151515" : "#ffffff");
    document.documentElement.dataset.size = String(prefs.font);
    document.documentElement.dataset.theme = night ? "dark" : "light";
    document.documentElement.style.fontSize = prefs.font + "px";
    document.documentElement.classList.toggle("reduce", prefs.reduce);
  }, [prefs, night]);
  useEffect(() => {
    function change() {
      route(location.hash);
      setShowStreak(false);
      open(false);
    }
    function updateMedia() {
      dark(media.matches);
    }
    function sync() {
      set(read());
      refresh().catch(() =>
        fail("Storage unavailable. Enable site data and reload."),
      );
    }
    window.addEventListener("hashchange", change);
    window.addEventListener("focus", sync);
    media.addEventListener("change", updateMedia);
    sync();
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("focus", sync);
      media.removeEventListener("change", updateMedia);
    };
  }, []);
  useEffect(() => {
    document.title = title + " · Boardly";
    window.scrollTo(0, 0);
    problem(undefined);
    if (page === "results" && hash.includes("?")) {
      wait(true);
      receive(hash)
        .then(async (a) => {
          await refresh();
          location.replace("#/results/" + a.id);
        })
        .catch((e) => problem(e))
        .finally(() => wait(false));
    }
  }, [hash]);
  const start: Start = async (name, items, mode, minutes, activity) => {
    if (starting) return;
    lock(true);
    try {
      const a = newAttempt(name, items, mode, minutes, activity);
      if (!activity) update({ chapterId: items[0].chapterId });
      await save(a);
      await refresh();
      go("study/" + a.id);
    } catch {
      fail("Unable to start. Allow browser storage and try again.");
    } finally {
      lock(false);
    }
  };
  const currentChapter = byId(
    ["chapter", "extra", "cases", "maxx"].includes(page) ? id : prefs.chapterId,
  );
  const casePractice =
    page === "cases" &&
    currentChapter.id === id &&
    currentChapter.caseIds.length > 0;
  const [extras, setExtras] = useState<Record<string, boolean>>({});
  const selection = {
    extra: extras[currentChapter.id] ?? page === "extra",
    setExtra: (enabled: boolean) =>
      setExtras((prev) => ({ ...prev, [currentChapter.id]: enabled })),
    current: currentChapter,
    choose: (c: Chapter) => update({ chapterId: c.id }),
  };
  const dash = {
    ...selection,
    attempts: attempts || [],
    start,
    goal: prefs.goal,
    setGoal: (goal: number) => update({ goal }),
  };
  const common = { mark, saved: prefs.saved, refresh };
  function screen() {
    if (!attempts || importing)
      return (
        <p role="status">
          {importing ? "Checking marks…" : "Loading your practice…"}
        </p>
      );
    switch (page) {
      case "revision":
        return (
          <Revision
            page={id}
            attempts={attempts}
            start={start}
            subject={currentChapter.subject}
            notes={prefs.notes}
            saveNote={(key, value) => {
              const notes = { ...prefs.notes };
              if (value) notes[key] = value;
              else delete notes[key];
              update({ notes });
            }}
          />
        );
      case "cases":
        if (!casePractice) return <Cases covered={today.covered} />;
        return (
          <Practice
            key={hash}
            {...selection}
            start={start}
            full
            preset="cases"
          />
        );
      case "extra":
      case "chapter":
        if (currentChapter.id !== id)
          return (
            <div className="stack">
              <p role="alert">
                This chapter is unavailable. Choose another chapter from the
                dashboard.
              </p>
            </div>
          );
        return <Practice key={hash} {...selection} start={start} full />;
      case "maxx":
        return (
          <Maxx
            current={currentChapter}
            directory={hash.endsWith("?directory")}
            choose={selection.choose}
          />
        );
      case "subjects":
        return (
          <Subjects
            section={id}
            choose={selection.choose}
            covered={today.covered}
          />
        );
      case "practice":
        return <Practice key={hash} {...selection} start={start} preset={id} />;
      case "bookmarks":
        return <Bookmarks {...common} start={start} />;
      case "xp":
        return <XP stats={today} />;
      case "progress":
        return <Progress attempts={attempts} refresh={refresh} start={start} />;
      case "study":
      case "results":
        if (current?.submitted)
          return (
            <Results
              key={id}
              a={current}
              start={start}
              evaluationIntroSeen={prefs.evaluationIntroSeen}
              onContinue={() => update({ evaluationIntroSeen: true })}
              {...common}
            />
          );
        if (current) return <Study key={id} attempt={current} {...common} />;
        return (
          <div className="panel pad stack">
            <Back path="progress" title="Progress" />
            <p role="alert">
              {invalid?.message ||
                "This attempt is unavailable in this browser."}
            </p>
            <ImportCode
              key={hash}
              initial={
                invalid instanceof BatchMismatch
                  ? invalid.suggestion
                  : undefined
              }
              refresh={refresh}
            />
          </div>
        );
      case "settings":
        return (
          <div className="panel pad stack">
            <h2>Study preferences</h2>
            <div className="formgrid">
              <fieldset className="wide">
                <legend>Theme</legend>
                <div className="segments">
                  {["System", "Light", "Dark"].map((theme) => (
                    <button
                      type="button"
                      key={theme}
                      aria-pressed={prefs.theme === theme}
                      onClick={() => update({ theme })}
                    >
                      {theme}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label>
                Text size
                <select
                  value={prefs.font}
                  onChange={(e) => update({ font: Number(e.target.value) })}
                >
                  <option value="16">Default</option>
                  <option value="18">Large</option>
                  <option value="20">Extra large</option>
                </select>
              </label>
              <label className="checkLine">
                <input
                  type="checkbox"
                  checked={prefs.reduce}
                  onChange={(e) => update({ reduce: e.target.checked })}
                />
                Reduce motion
              </label>
            </div>
            <h2>Local data</h2>
            <p>
              Drafts, marks, notes and bookmarks live in this browser. Clearing
              site data removes them. Only active questions count toward
              progress. Your download includes answer photos, typed answers and
              archived attempts from earlier versions. Keep it private.
            </p>
            <div className="flex gap-3 flex-wrap">
              <button
                className="button ghost"
                onClick={async () => {
                  try {
                    const link = document.createElement("a");
                    link.download = "boardly-progress.json";
                    link.href = URL.createObjectURL(
                      new Blob(
                        [
                          JSON.stringify({
                            version: 1,
                            attempts: await exportAttempts(await all(true)),
                            prefs,
                          }),
                        ],
                        { type: "application/json" },
                      ),
                    );
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
                  } catch {
                    fail("Export failed. Check your browser storage.");
                  }
                }}
              >
                Export progress
              </button>
              <Restore read={read} set={set} refresh={refresh} />
              <button className="button ghost" onClick={() => reset(true)}>
                Clear local data
              </button>
            </div>
            {confirm && (
              <Modal title="Clear all Boardly data?" close={() => reset(false)}>
                <p>
                  All attempts, scores, notes, bookmarks and preferences in this
                  browser will be permanently deleted.
                </p>
                <button
                  className="button primary mt-5"
                  onClick={async () => {
                    await clearData();
                    localStorage.removeItem("boardly-prefs");
                    set(defaults);
                    await refresh();
                    reset(false);
                    go("");
                  }}
                >
                  Delete everything
                </button>
              </Modal>
            )}
          </div>
        );
      case "help":
        return (
          <div className="panel pad stack">
            <h2>Boardly · Class 10 CBSE</h2>
            <p>
              Quick quiz picks up to three questions from one chapter. Check
              Extra questions to mix in past exams and earlier Boardly
              exercises. The archive contains original practice, with suggested
              answers. Use Practice to choose a chapter, timer, exam year and
              marks. Resume any draft from Progress.
            </p>
            <h3>Can I photograph my working?</h3>
            <p>
              Use Camera or Add photo for up to three pages per written answer.
              Label case parts and leave out personal details. After submission,
              Upload photos for ChatGPT creates 15-minute links. Anyone with a
              link can view that page. If ChatGPT cannot read it, save the photo
              from its preview and attach it directly.
            </p>
            <h3>How do I mark written work?</h3>
            <p>
              Submit a set, preview the evaluation prompt and choose Evaluate
              with ChatGPT. If the prompt does not load, copy it and press Send
              in ChatGPT. You may need an account and usage limits apply. Never
              include personal details. Read the feedback there and follow the
              return link in the original browser. If it fails, paste the B1
              code under Progress. You can also mark your work yourself using
              Answer review and the linked marking scheme where available. Find
              the paper code and question number in the downloaded archive.
            </p>
            <h3>What counts toward progress?</h3>
            <p>
              Chapter bars count distinct questions answered in submitted sets.
              Study on consecutive days to build a streak. Each day counts once
              and every new question earns 10 XP, regardless of marks.
            </p>
            <h3>Content and privacy</h3>
            <p>
              Version {__VERSION__} includes selected questions from CBSE Class
              10 board papers from 2023–2026, sample papers, the CBSE English
              question bank and labelled Boardly originals. Select Board exams
              under Source for past papers only. Only chapters with available
              questions appear in practice. Each side of a printed choice can be
              practised separately. Higher marks come first by default. Choose
              Challenge set where available for questions selected by Boardly
              for analysis, application or multi-step work. CBSE does not assign
              these labels. Boardly is independent of CBSE and NCERT. Marks are
              estimates for revision. Your attempts stay in this browser unless
              you share or export them.
            </p>
            <h3>What should I revise for Science?</h3>
            <p>
              CBSE lists heredity in Unit II and gives Unit IV (Effects of
              Current) 13 marks. The teacher note also excludes “Heredity and
              Evolution” and “Electric Effects of Electric Current” from
              year-end assessment. Check with your teacher for the latest
              clarification. Periodic classification, evolution, motors,
              induction and generators are marked for formative assessment.
            </p>
            <h3>CBSE 2026–27 syllabuses</h3>
            {curriculum.map(({ name, url }) => (
              <a
                key={name}
                className="textLink"
                target="_blank"
                rel="noreferrer"
                href={url}
              >
                {name} ↗
              </a>
            ))}
            <h3>Official CBSE question papers</h3>
            <p>
              These are complete papers hosted by CBSE. Earlier exams may
              include material outside the current assessment scope.
            </p>
            {["2026", "2025", "2024", "2023"].map((year) => (
              <details key={year}>
                <summary>Class 10 papers · {year}</summary>
                <div className="stack mt-4">
                  {papers
                    .filter((p) => p.year === year)
                    .map((p) => (
                      <a
                        key={p.url}
                        href={p.url}
                        className="textLink"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {p.subject} · {p.format} · {p.size}
                      </a>
                    ))}
                </div>
              </details>
            ))}
          </div>
        );
      default:
        return <Dashboard {...dash} />;
    }
  }
  const links = nav.map(([path, label, Icon]) => (
    <a
      key={path}
      onClick={() => open(false)}
      href={"#/" + path}
      aria-current={
        (page === "chapter" || page === "extra" ? "subjects" : page) === path
          ? "page"
          : undefined
      }
    >
      <Icon size={21} />
      {label}
    </a>
  ));
  return (
    <MotionConfig reducedMotion={prefs.reduce ? "always" : "user"}>
      {failure && <div role="alert">{failure}</div>}
      {isStudy ? (
        screen()
      ) : (
        <>
          <header>
            <a className="brand" href="#/">
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M1 4Q8 3 15 7V29Q8 25 1 26ZM31 4Q24 3 17 7V29Q24 25 31 26Z"
                />
              </svg>
              Boardly
            </a>
            <nav className="subjects" aria-label="Subjects">
              {subjects.map((subject) => {
                const active = currentChapter.subject === subject;
                const first = chapters.find((c) => c.subject === subject)!;
                const Icon = subjectIcons[subject] ?? BookOpen;
                return (
                  <a
                    href={
                      page === "maxx"
                        ? active
                          ? hash
                          : "#/maxx/" + first.id
                        : "#/"
                    }
                    key={subject}
                    aria-current={active ? "true" : undefined}
                    onClick={() => {
                      if (!active) selection.choose(first);
                      else if (page) selection.choose(currentChapter);
                    }}
                  >
                    <Icon size={18} />
                    {subject === "Mathematics"
                      ? "Maths"
                      : subject === "AI (417)"
                        ? "AI"
                        : subject}
                    {active && (
                      <motion.span
                        className="underlineTab"
                        layoutId="subject"
                        transition={{
                          duration: 0.29,
                          ease: [0.22, 0.8, 0.25, 1],
                        }}
                      />
                    )}
                  </a>
                );
              })}
            </nav>
            <div className="tools">
              <button
                className="metric streak"
                aria-haspopup="dialog"
                onClick={() => setShowStreak(true)}
                aria-label={today.streak + " day streak"}
              >
                <Flame size={17} />
                {today.streak}
              </button>
              <a className="metric" href="#/xp">
                <Zap size={16} />
                {today.xp} XP
              </a>
              <button
                className="icon theme"
                aria-label={night ? "Light mode" : "Dark mode"}
                onClick={() => update({ theme: night ? "Light" : "Dark" })}
              >
                {night ? <Sun /> : <Moon />}
              </button>
              <a className="icon" href="#/settings" aria-label="Preferences">
                <Settings />
              </a>
              <button
                className="icon"
                aria-label="Menu"
                aria-haspopup="dialog"
                onClick={() => open(true)}
              >
                <Menu />
              </button>
            </div>
          </header>
          {showStreak && (
            <Streak stats={today} close={() => setShowStreak(false)} />
          )}
          {menu && (
            <Modal title="Boardly" close={() => open(false)}>
              <nav className="rows" aria-label="Study">
                {links}
                <MapsLink />
              </nav>
              <small>Class 10 · CBSE · Boardly v{__VERSION__}</small>
            </Modal>
          )}
          <main
            key={page + "/" + id}
            className={page ? "content" : "workspace"}
          >
            {page && (
              <div className="line pageTitle">
                <h1>{casePractice ? "Practice" : title}</h1>
                {page === "revision" && id ? (
                  <Back path="revision" title="Revision" />
                ) : casePractice ? (
                  <Back path="cases" title="Case studies" />
                ) : (
                  dashboardBack && <Back />
                )}
              </div>
            )}
            {screen()}
          </main>
        </>
      )}
    </MotionConfig>
  );
}
function decodeURIPath(hash: string) {
  try {
    return decodeURIComponent(hash.replace(/^#\/?/, ""));
  } catch {
    return "";
  }
}
createRoot(document.getElementById("root")!).render(<App />);
