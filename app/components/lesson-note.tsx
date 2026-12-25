import { useId, useState } from "react";
import { useFetcher } from "react-router";
import { Check, Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  describeNoteDraft,
  type NoteDraft,
  type NoteDraftStatus,
} from "~/modules/lesson-notes";

type SavedNote = { body: string; updatedAt: string } | null;

/**
 * The Student's private note for a lesson. Laid out like the Questions &
 * Discussion card so the two read as one set of lesson tools.
 */
export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const id = useId();
  const [draft, setDraft] = useState(note?.body ?? "");
  const [sentDraft, setSentDraft] = useState(draft);
  const error = fetcher.data?.error;
  const noteDraft = describeNoteDraft({
    draft,
    saved: note,
    saving: fetcher.state !== "idle",
    error:
      error === undefined ? undefined : { message: error, draft: sentDraft },
  });

  return (
    <Card className="mb-8 py-0">
      <CardContent className="p-6">
        <NoteHeader headingId={`${id}-heading`} />

        <fetcher.Form
          method="post"
          className="space-y-2"
          onSubmit={() => setSentDraft(draft)}
        >
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Jot down what you want to remember from this lesson..."
            aria-labelledby={`${id}-heading`}
            aria-describedby={`${id}-status ${id}-count`}
            aria-invalid={noteDraft.tooLong || undefined}
            className="min-h-32 resize-y"
          />

          <NoteActions noteDraft={noteDraft} id={id} />
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteHeader({ headingId }: { headingId: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <NotebookPen className="size-5 text-primary" />
      <h2 id={headingId} className="text-xl font-semibold">
        Your notes
      </h2>
      <span className="ml-auto flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
        <Lock className="size-3" />
        Only you can see these
      </span>
    </div>
  );
}

function NoteActions({ noteDraft, id }: { noteDraft: NoteDraft; id: string }) {
  const { length, max, tooLong, canSave, status } = noteDraft;
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" size="sm" disabled={!canSave}>
        {status.kind === "saving" ? "Saving..." : "Save note"}
      </Button>
      <output id={`${id}-status`} aria-live="polite">
        <NoteStatus status={status} />
      </output>
      <span
        id={`${id}-count`}
        className={cn(
          "ml-auto text-xs",
          tooLong ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {length} / {max}
      </span>
    </div>
  );
}

function NoteStatus({ status }: { status: NoteDraftStatus }) {
  switch (status.kind) {
    case "error":
      return (
        <span role="alert" className="text-sm text-destructive">
          {status.message}
        </span>
      );
    case "too-long":
      return <span className="text-xs text-destructive">Too long to save</span>;
    case "cleared":
      return (
        <span className="text-xs text-muted-foreground">
          Write something before saving your note
        </span>
      );
    case "unsaved":
      return (
        <span className="text-xs text-muted-foreground">Unsaved changes</span>
      );
    case "saved":
      return (
        <span
          suppressHydrationWarning
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Check className="size-3.5 text-green-600" />
          Saved · edited {formatRelativeTime(status.updatedAt)}
        </span>
      );
    case "saving":
    case "empty":
      return null;
  }
}
