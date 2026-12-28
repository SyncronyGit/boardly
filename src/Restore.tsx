import { useRef, useState } from "react";
import {
  mergePreferences,
  parseBackup,
  type Backup,
  type Preferences,
} from "./backup";
import { restore } from "./store";
import { Modal } from "./ui";

export function Restore({
  read,
  set,
  refresh,
}: {
  read: () => Preferences;
  set: (p: Preferences) => void;
  refresh: () => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [backup, preview] = useState<Backup>();
  const [busy, lock] = useState(false);
  const [error, fail] = useState("");
  const [message, status] = useState("");
  async function load(file: File) {
    lock(true);
    fail("");
    status("");
    try {
      preview(await parseBackup(await file.text()));
    } catch (e) {
      fail(
        e instanceof Error && e.message.startsWith("This backup")
          ? e.message
          : "Couldn’t read the backup. Check your connection and choose a Boardly JSON export.",
      );
    } finally {
      lock(false);
    }
  }
  async function apply(data: Backup) {
    lock(true);
    try {
      const next = mergePreferences(
        localStorage.getItem("boardly-prefs") ? read() : undefined,
        data.prefs,
      );
      const count = await restore(data.attempts, JSON.stringify(next));
      set(next);
      status(
        `Restore complete. Added ${count} of ${data.attempts.length} attempts. Existing attempts were kept.`,
      );
      try {
        await refresh();
      } catch {
        fail("Data restored. Reload to refresh your progress.");
      }
    } catch {
      fail(
        "Restore failed. Check your available browser storage and try again.",
      );
    } finally {
      preview(undefined);
      lock(false);
    }
  }
  return (
    <>
      <input
        hidden
        type="file"
        ref={input}
        accept=".json,application/json"
        aria-label="Progress file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void load(file);
        }}
      />
      <button
        className="button ghost"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? "Reading backup…" : "Restore progress"}
      </button>
      {error && (
        <p className="w-full" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="w-full" role="status">
          {message}
        </p>
      )}
      {backup && (
        <Modal
          title="Restore progress?"
          close={() => {
            if (!busy) preview(undefined);
          }}
        >
          <div className="stack">
            <strong>
              {backup.attempts.length} attempts · {backup.prefs.saved.length}{" "}
              bookmarks · {Object.keys(backup.prefs.notes).length} notes
            </strong>
            <p>
              Add missing attempts, bookmarks and notes. Existing drafts, marks,
              notes and preferences take priority. An empty browser also gets
              the saved preferences.
            </p>
            <button
              className="button primary"
              onClick={() => apply(backup)}
              disabled={busy}
            >
              {busy ? "Restoring…" : "Merge backup"}
            </button>
            <button
              className="button ghost"
              onClick={() => preview(undefined)}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
