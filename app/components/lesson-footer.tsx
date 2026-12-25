import { useEffect } from "react";
import { Link, useFetcher, useNavigate } from "react-router";
import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "~/components/ui/button";

type LessonLink = { id: number; title: string };

export function LessonCompletion({
  lessonId,
  courseSlug,
  nextLesson,
  alreadyCompleted,
}: {
  lessonId: number;
  courseSlug: string;
  nextLesson: LessonLink | null;
  alreadyCompleted: boolean;
}) {
  const fetcher = useFetcher({ key: `mark-complete-${lessonId}` });
  const navigate = useNavigate();

  const isMarking =
    fetcher.state !== "idle" &&
    fetcher.formData?.get("intent") === "mark-complete";

  const justCompleted = fetcher.data?.success;
  const isCompleted = alreadyCompleted || justCompleted;

  // Navigate to next lesson after marking complete
  useEffect(() => {
    if (justCompleted && nextLesson) {
      navigate(`/courses/${courseSlug}/lessons/${nextLesson.id}`);
    }
  }, [justCompleted, nextLesson, courseSlug, navigate]);

  if (isCompleted) {
    return <CompletedLesson courseSlug={courseSlug} nextLesson={nextLesson} />;
  }

  return (
    <div className="mb-8">
      <fetcher.Form method="post">
        <input type="hidden" name="intent" value="mark-complete" />
        <Button disabled={isMarking}>
          <MarkCompleteLabel nextLesson={nextLesson} isMarking={isMarking} />
        </Button>
      </fetcher.Form>
    </div>
  );
}

function MarkCompleteLabel({
  nextLesson,
  isMarking,
}: {
  nextLesson: LessonLink | null;
  isMarking: boolean;
}) {
  if (!nextLesson) {
    return (
      <>
        <CheckCircle2 className="mr-2 size-4" />
        {isMarking ? "Marking..." : "Mark as Complete"}
      </>
    );
  }
  if (isMarking) return "Completing...";
  return (
    <>
      Up next: {nextLesson.title}
      <ChevronRight className="ml-1 size-4" />
    </>
  );
}

function CompletedLesson({
  courseSlug,
  nextLesson,
}: {
  courseSlug: string;
  nextLesson: LessonLink | null;
}) {
  return (
    <div className="mb-8 flex items-center gap-3">
      <div className="flex items-center gap-2 text-green-600">
        <CheckCircle2 className="size-5" />
        <span className="font-medium">Lesson completed</span>
      </div>
      {nextLesson && (
        <Link to={`/courses/${courseSlug}/lessons/${nextLesson.id}`}>
          <Button variant="outline" size="sm">
            Up next: {nextLesson.title}
            <ChevronRight className="ml-1 size-4" />
          </Button>
        </Link>
      )}
    </div>
  );
}

export function LessonPager({
  course,
  prevLesson,
  nextLesson,
}: {
  course: { title: string; slug: string };
  prevLesson: LessonLink | null;
  nextLesson: LessonLink | null;
}) {
  return (
    <div className="flex items-center justify-between border-t pt-6">
      {prevLesson ? (
        <PagerLink
          to={`/courses/${course.slug}/lessons/${prevLesson.id}`}
          label="Previous"
          title={prevLesson.title}
          direction="back"
        />
      ) : (
        <div />
      )}
      {nextLesson ? (
        <PagerLink
          to={`/courses/${course.slug}/lessons/${nextLesson.id}`}
          label="Next"
          title={nextLesson.title}
          direction="forward"
          alignRight
        />
      ) : (
        <PagerLink
          to={`/courses/${course.slug}`}
          label="Back to"
          title={course.title}
          direction="forward"
        />
      )}
    </div>
  );
}

function PagerLink({
  to,
  label,
  title,
  direction,
  alignRight = false,
}: {
  to: string;
  label: string;
  title: string;
  direction: "back" | "forward";
  alignRight?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground${alignRight ? " text-right" : ""}`}
    >
      {direction === "back" && <ChevronLeft className="size-4" />}
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="font-medium text-foreground">{title}</div>
      </div>
      {direction === "forward" && <ChevronRight className="size-4" />}
    </Link>
  );
}
