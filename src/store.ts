import { openDB, type DBSchema } from "idb";
import { importMarks, parseCode, type Attempt } from "./engine.ts";
interface BoardDB extends DBSchema {
  attempts: { key: string; value: Attempt };
}
const db = openDB<BoardDB>("boardly-0", 1, {
  upgrade(d) {
    d.createObjectStore("attempts", { keyPath: "id" });
  },
});
// v0.1 used mini-sets from Geography 1. Adapt metadata without changing saved
// answers, grading batches, IDs or timestamps.
export function restore(a: Attempt): Attempt {
  if (a.items[0]?.chapterId) return a;
  const chapter = "Resources and Development";
  return {
    ...a,
    name: chapter,
    items: a.items.map((q) => {
      const { topic: legacy, ...original } = q as typeof q & { topic?: string };
      return {
        ...original,
        chapter,
        chapterId: "G1",
        book: "Geography",
        subject: "Social Science",
      };
    }),
  };
}
export async function all() {
  return (await (await db).getAll("attempts"))
    .map(restore)
    .sort((a, b) => (b.submitted || b.created) - (a.submitted || a.created));
}
export async function save(a: Attempt) {
  const tx = (await db).transaction("attempts", "readwrite");
  const old = await tx.store.get(a.id);
  if (old?.submitted)
    throw Error("Already submitted. Open Progress to see the saved results.");
  await tx.store.put(a);
  await tx.done;
}
export async function receive(code: string, manual = false) {
  const parsed = parseCode(code);
  const tx = (await db).transaction("attempts", "readwrite");
  const a = await tx.store.get(parsed.id);
  if (!a)
    throw Error(
      "Attempt not found. Open the link in the browser and device you used to answer, or paste the code there.",
    );
  const next = importMarks(restore(a), code, manual ? "Manual" : "AI-assisted");
  await tx.store.put(next);
  await tx.done;
  return next;
}
export async function clearData() {
  await (await db).clear("attempts");
}
