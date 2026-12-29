import { useEffect, useId, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { ArrowRight, Gift, Snowflake, TreePine } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  getHolidaySeason,
  type Countdown,
  type HolidaySeason,
} from "~/modules/holiday-season";

const TICK_MS = 1000;

/**
 * The season at the browser's local time, ticking every second. `null` until
 * the first effect runs: the server cannot know the browser's date, so the
 * server render and the first client render both show the everyday page.
 */
function useHolidaySeason(): HolidaySeason | null {
  const [season, setSeason] = useState<HolidaySeason | null>(null);

  useEffect(() => {
    const update = () => setSeason(getHolidaySeason(new Date()));
    update();
    const id = window.setInterval(update, TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  return season;
}

export function LandingHero() {
  const season = useHolidaySeason();
  const festive = season?.active ? season : null;

  return (
    <section
      className={
        festive
          ? "festive festive-hero relative overflow-hidden"
          : "relative overflow-hidden"
      }
    >
      {festive && <Snowfall />}
      <div className="relative mx-auto max-w-6xl px-6 py-24 text-center">
        {festive && (
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1 text-sm font-medium text-primary">
            {festive.occasion === "christmas" ? (
              <TreePine className="festive-green size-4" />
            ) : (
              <Gift className="size-4" />
            )}
            Holiday season at Cadence
          </p>
        )}
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
          {festive ? festive.headline : "Learn to code,"}
          <br />
          <span className={festive ? "text-primary" : "text-muted-foreground"}>
            {festive ? festive.subheadline : "at your own pace"}
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Structured courses built by experienced instructors. Track your
          progress, take quizzes, and build real-world skills.
        </p>
        {festive?.countdown && <CountdownClock countdown={festive.countdown} />}
        <div className="mt-10 flex items-center justify-center gap-4">
          <Button asChild size="lg">
            <Link to="/courses">
              Browse Courses
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function CountdownClock({ countdown }: { countdown: Countdown }) {
  const labelId = useId();
  const { days, hours, minutes, seconds } = countdown.timeLeft;
  const units = [
    { label: "days", value: days },
    { label: "hours", value: hours },
    { label: "minutes", value: minutes },
    { label: "seconds", value: seconds },
  ];

  return (
    <div className="mt-10" role="timer" aria-labelledby={labelId}>
      <div className="flex items-center justify-center gap-3 sm:gap-4">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="w-20 rounded-xl border border-primary/20 bg-card/80 px-2 py-3 shadow-sm backdrop-blur sm:w-24"
          >
            <p
              className="text-3xl font-bold tabular-nums text-primary sm:text-4xl"
              data-testid={`countdown-${unit.label}`}
            >
              {String(unit.value).padStart(2, "0")}
            </p>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {unit.label}
            </p>
          </div>
        ))}
      </div>
      <p
        id={labelId}
        className="mt-3 text-sm font-medium text-muted-foreground"
      >
        {countdown.label}
      </p>
    </div>
  );
}

const FLAKE_COUNT = 28;

// Spread by index rather than Math.random, so every render places the
// flakes the same way.
const FLAKES = Array.from({ length: FLAKE_COUNT }, (_, i) => ({
  id: `flake-${i}`,
  left: `${(i * 37) % 100}%`,
  size: 10 + ((i * 7) % 14),
  duration: `${9 + ((i * 5) % 9)}s`,
  delay: `-${(i * 3) % 13}s`,
  drift: `${((i % 5) - 2) * 20}px`,
}));

function Snowfall() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {FLAKES.map((flake) => (
        <Snowflake
          key={flake.id}
          className="snowflake"
          style={
            {
              left: flake.left,
              width: flake.size,
              height: flake.size,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              "--drift": flake.drift,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
