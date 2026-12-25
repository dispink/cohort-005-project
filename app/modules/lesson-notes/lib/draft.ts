import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraftStatus =
  | { kind: "saving" }
  | { kind: "error"; message: string }
  | { kind: "too-long" }
  | { kind: "cleared" }
  | { kind: "unsaved" }
  | { kind: "saved"; updatedAt: string }
  | { kind: "empty" };

export type SavedNote = { body: string; updatedAt: string };

export type NoteDraftInput = {
  draft: string;
  saved: SavedNote | null;
  saving: boolean;
  // The server's error from the last save, and the draft that save sent.
  error?: { message: string; draft: string };
};

export type NoteDraft = {
  length: number;
  max: number;
  tooLong: boolean;
  canSave: boolean;
  status: NoteDraftStatus;
};

export function describeDraft({
  draft,
  saved,
  saving,
  error,
}: NoteDraftInput): NoteDraft {
  // The server trims before it stores and checks the limit on trimmed text,
  // so count and compare trimmed text: trailing whitespace alone is neither
  // an unsaved change nor what makes a note too long.
  const trimmed = draft.trim();
  const tooLong = trimmed.length > MAX_NOTE_LENGTH;
  const changed = trimmed !== (saved?.body ?? "");
  const blank = trimmed.length === 0;
  const canSave = !saving && !tooLong && changed && !blank;

  return {
    length: trimmed.length,
    max: MAX_NOTE_LENGTH,
    tooLong,
    canSave,
    status: statusOf({
      saving,
      // An error describes the draft that was sent; once the Student edits
      // it, the error no longer applies.
      error: error?.draft === draft ? error.message : undefined,
      tooLong,
      cleared: blank && saved !== null,
      changed,
      saved,
    }),
  };
}

function statusOf({
  saving,
  error,
  tooLong,
  cleared,
  changed,
  saved,
}: {
  saving: boolean;
  error?: string;
  tooLong: boolean;
  cleared: boolean;
  changed: boolean;
  saved: NoteDraftInput["saved"];
}): NoteDraftStatus {
  if (saving) return { kind: "saving" };
  if (error) return { kind: "error", message: error };
  if (tooLong) return { kind: "too-long" };
  if (cleared) return { kind: "cleared" };
  if (changed) return { kind: "unsaved" };
  if (saved) return { kind: "saved", updatedAt: saved.updatedAt };
  return { kind: "empty" };
}
