import { useState } from "react";
import { useFetcher } from "react-router";
import { Check, Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  describeNoteDraft,
  type NoteDraftStatus,
} from "~/modules/lesson-notes";

type SavedNote = { body: string; updatedAt: string } | null;

/**
 * The Student's private note for a lesson. Laid out like the Questions &
 * Discussion card so the two read as one set of lesson tools.
 */
export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [draft, setDraft] = useState(note?.body ?? "");
  const { length, max, tooLong, canSave, status } = describeNoteDraft({
    draft,
    saved: note,
    saving: fetcher.state !== "idle",
    error: fetcher.data?.error,
  });

  return (
    <Card className="mb-8 py-0">
      <CardContent className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <NotebookPen className="size-5 text-primary" />
          <h2 className="text-xl font-semibold">Your notes</h2>
          <span className="ml-auto flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
            <Lock className="size-3" />
            Only you can see these
          </span>
        </div>

        <fetcher.Form method="post" className="space-y-2">
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Jot down what you want to remember from this lesson..."
            aria-label="Your notes"
            aria-invalid={tooLong || undefined}
            className="min-h-32 resize-y"
          />

          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" disabled={!canSave}>
              {status.kind === "saving" ? "Saving..." : "Save note"}
            </Button>
            <NoteStatus status={status} />
            <span
              className={cn(
                "ml-auto text-xs",
                tooLong ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {length} / {max}
            </span>
          </div>
        </fetcher.Form>
      </CardContent>
    </Card>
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
