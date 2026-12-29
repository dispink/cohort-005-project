import {
  describeDraft,
  type NoteDraft,
  type NoteDraftInput,
} from "./lib/draft";

export type {
  NoteDraft,
  NoteDraftInput,
  NoteDraftStatus,
  SavedNote,
} from "./lib/draft";

/**
 * What the note editor should show for the text the Student has typed:
 * whether Save is allowed, the character count, and one status line.
 */
export function describeNoteDraft(input: NoteDraftInput): NoteDraft {
  return describeDraft(input);
}
