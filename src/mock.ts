import type { Question } from "./engine.ts";

// CBSE Class X 2025–26 SQPs. Each row gives the section, marks per response
// and the PDF page where each question begins. Keep internal choices together.
type Section = [string, number[], number[]];
type PaperPlan = { subject: string; file: string; sections: Section[] };
const repeat = (n: number, value: number) => Array<number>(n).fill(value);
export const papers: PaperPlan[] = [
  {
    subject: "Mathematics",
    file: "MathsStandard",
    sections: [
      [
        "A · Objective questions",
        repeat(20, 1),
        [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4],
      ],
      ["B · Very short answers", repeat(5, 2), repeat(5, 4)],
      ["C · Short answers", repeat(6, 3), repeat(6, 5)],
      ["D · Long answers", repeat(4, 5), repeat(4, 6)],
      ["E · Case studies", [4, 4, 4], [7, 7, 8]],
    ],
  },
  {
    subject: "Science",
    file: "Science",
    sections: [
      [
        "A · Biology",
        [...repeat(9, 1), 2, 2, 2, 3, 3, 4, 5],
        [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 4],
      ],
      [
        "B · Chemistry",
        [...repeat(8, 1), 2, 3, 3, 4, 5],
        [4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6, 7, 8],
      ],
      [
        "C · Physics",
        [1, 1, 1, 2, 2, 3, 3, 3, 4, 5],
        [10, 10, 10, 11, 11, 12, 13, 13, 13, 14],
      ],
    ],
  },
  {
    subject: "Social Science",
    file: "SocialScience",
    sections: [
      ["A · History", [1, 1, 1, 1, 2, 3, 5, 4, 2], [1, 2, 2, 2, 3, 3, 3, 3, 4]],
      [
        "B · Geography",
        [1, 1, 1, 1, 1, 1, 2, 5, 4, 3],
        [4, 4, 5, 5, 5, 5, 5, 5, 6, 6],
      ],
      [
        "C · Political Science",
        [1, 1, 1, 1, 2, 2, 3, 5, 4],
        [7, 7, 8, 8, 9, 9, 9, 9, 9],
      ],
      [
        "D · Economics",
        [1, 1, 1, 1, 1, 1, 3, 3, 3, 5],
        [9, 10, 10, 10, 10, 11, 11, 11, 11, 11],
      ],
    ],
  },
  {
    subject: "English",
    file: "EnglishL",
    sections: [
      ["A · Reading", [10, 10], [1, 3]],
      ["B · Grammar and writing", [10, 5, 5], [5, 7, 7]],
      ["C · Literature", [5, 5, 12, 6, 6, 6], [8, 10, 11, 11, 12, 12]],
    ],
  },
  {
    subject: "AI (417)",
    file: "AI",
    sections: [
      ["A · Objective questions", [4, 5, 5, 5, 5], [3, 4, 4, 6, 7]],
      ["B · Written answers", [6, 8, 12], [8, 8, 9]],
    ],
  },
];
const choices = [
  "1 · Any 4 parts",
  "2 · Any 5 parts",
  "3 · Any 5 parts",
  "4 · Any 5 parts",
  "5 · Any 5 parts",
  "6–10 · Answer any 3",
  "11–16 · Answer any 4",
  "17–21 · Answer any 3",
];
export function mockPaper(plan: PaperPlan) {
  const { subject, file } = plan;
  const items: Question[] = [];
  for (const [section, marks, pages] of plan.sections) {
    marks.forEach((value, i) => {
      const n = items.length + 1;
      const number = file === "AI" ? choices[n - 1] : String(n);
      items.push({
        id: `Mock26-${file}-${n}`,
        subject,
        chapterId: "mock-" + file,
        book: "Section " + section,
        chapter: subject,
        marks: value,
        text: "Question " + number,
        source: { kind: "sample", file, page: pages[i], number },
      });
    });
  }
  return {
    name:
      (subject === "Mathematics" ? "Maths Standard" : subject) + " mock exam",
    minutes: file === "AI" ? 120 : 180,
    items,
    total: items.reduce((s, q) => s + q.marks, 0),
  };
}
