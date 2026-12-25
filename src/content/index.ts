import chapters from "./catalog.json" with { type: "json" };
import type { Question } from "../engine.ts";
export { chapters };
export type Chapter = (typeof chapters)[number];
export const subjects = [...new Set(chapters.map((c) => c.subject))];
export const books = (subject: string) => [
  ...new Set(chapters.filter((c) => c.subject === subject).map((c) => c.book)),
];
export const byId = (id?: string) =>
  chapters.find((c) => c.id === id) ?? chapters[0];
export const group = (current: Chapter) =>
  chapters.filter(
    (c) => c.subject === current.subject && c.book === current.book,
  );
export const subtitle = (c: Chapter) =>
  c.book + " · " + (c.unit ? "Unit " : "Chapter ") + c.number;
export const total = chapters.reduce((n, c) => n + c.ids.length, 0);
export function findChapters(input: string) {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const words = clean(input).split(/\s+/);
  const aliases: Record<string, string> = {
    Mathematics: "maths math",
    "Political Science": "civics",
    "Social Science": "sst",
    English: "language and literature",
    "AI (417)": "artificial intelligence",
  };
  return chapters.filter((c) => {
    const name = clean(
      [
        c.title,
        subtitle(c),
        c.subject,
        aliases[c.book],
        aliases[c.subject],
      ].join(" "),
    );
    return words.every((w) =>
      /^\d+$/.test(w) || w === "ai"
        ? name.split(" ").includes(w)
        : name.includes(w),
    );
  });
}
export async function questions(c: Chapter): Promise<Question[]> {
  const list = await import(`./generated/${c.id}.json`, {
    with: { type: "json" },
  });
  return list.default.map((q: Question) => ({
    ...q,
    context:
      c.subject === "English" && [3, 6].includes(q.marks)
        ? q.marks === 6
          ? "100–120 words"
          : "40–50 words"
        : undefined,
    chapterId: c.id,
    chapter: c.title,
    book: c.book,
    subject: c.subject,
  }));
}
export const curriculum = [
  [
    "Social Science",
    "CurriculumMain27/SecPart1/SocialScience_SecP1X_2026-27.pdf",
  ],
  ["Mathematics", "CurriculumMain27/SecPart1/Maths_SecP1X_2026-27.pdf"],
  ["Science", "CurriculumMain27/SecPart1/Science_SecP1_2026-27.pdf"],
  [
    "English Language and Literature",
    "CurriculumMain27/SecPart1/English_LL_SecP1_2026-27.pdf",
  ],
  ["Artificial Intelligence", "Curriculum27/Sec/417-AI-X.pdf"],
  ["Employability Skills", "Curriculum27/Sec/EmployabilitySkills-X.pdf"],
].map(([name, url]) => ({
  name,
  url: "https://cbseacademic.nic.in/web_material/" + url,
}));

// Filenames follow the official CBSE archive, including its spelling of AI.
export const papers = [
  ["Social Science", "2026/X/Social_Science.zip", "55 MB"],
  [
    "Mathematics · Basic and Standard",
    "2026/X/Mathematics_Standard.zip",
    "62 MB",
  ],
  ["Science", "2026/X/Science.zip", "30 MB"],
  [
    "English Language and Literature",
    "2026/X/English_Language_Literature.zip",
    "15 MB",
  ],
  ["AI (417)", "2026/X/Artificial_Intelleigence.zip", "698 KB"],
  ["Social Science", "2025/X/087_Social_Science.zip", "55 MB"],
  ["Mathematics · Basic", "2025/X/241_Mathematics_Basic.zip", "50 MB"],
  ["Mathematics · Standard", "2025/X/041_Mathematics_Standard.zip", "55 MB"],
  ["Science", "2025/X/086_Science.zip", "44 MB"],
  [
    "English Language and Literature",
    "2025/X/184_English_Language_and_Literature.zip",
    "26 MB",
  ],
  ["AI (417)", "2025/X/104_Artificial_Intelleigence_NEW.pdf", "451 KB"],
].map(([subject, path, size]) => ({
  subject,
  year: path.split("/")[0],
  format: path.endsWith(".pdf") ? "PDF" : "ZIP",
  url: "https://www.cbse.gov.in/cbsenew/question-paper/" + path,
  size,
}));

const schemes: Record<number, Record<string, string>> = {
  2025: {
    "Social Science": "Social%20Science",
    English: "English",
    Mathematics: "Math",
  },
  2026: {
    "Social Science": "087_SOCIAL_SCIENCE",
    English: "184_ENGLISH_LANGUAGE_AND_LITERATURE",
    Mathematics: "041_MATHEMATICS_STANDARD",
    Science: "086_SCIENCE",
    "AI (417)": "417_ARTIFICIAL_INTELLIGENCE",
  },
};
export function archives(q: Question) {
  const { year } = q.source;
  const paper = papers.find(
    (p) =>
      p.year === String(year) &&
      p.subject.startsWith(q.subject) &&
      !p.subject.endsWith("Basic"),
  );
  const name = schemes[year]?.[q.subject];
  if (!name || !paper) throw Error("Missing CBSE archive for " + q.id);
  const dir = year === 2025 ? "Marking-Scheme" : "marking-scheme";
  return {
    paper,
    scheme:
      "https://www.cbse.gov.in/cbsenew/" +
      dir +
      "/" +
      year +
      "/X/" +
      name +
      ".zip",
  };
}
export function citation(q: Question) {
  const { year, paper, number, page } = q.source;
  return (
    "CBSE " +
    year +
    " · " +
    paper +
    " · Set " +
    paper.slice(-1) +
    " · Q" +
    number +
    " · p. " +
    page
  );
}
