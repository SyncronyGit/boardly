import { chapters } from "./content/index.ts";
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
const boardIds = new Set(chapters.flatMap((c) => c.ids));
function active(a: Attempt) {
  return (
    a.items.length > 0 && a.items.every((q) => q.source && boardIds.has(q.id))
  );
}
export async function all(includeArchive = false) {
  return (await (await db).getAll("attempts"))
    .filter((a) => includeArchive || active(a))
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
  if (!a || !active(a))
    throw Error(
      "Attempt not found. Open the link in the browser and device you used to answer, or paste the code there.",
    );
  const next = importMarks(a, code, manual ? "Manual" : "AI-assisted");
  await tx.store.put(next);
  await tx.done;
  return next;
}
export async function clearData() {
  await (await db).clear("attempts");
}
