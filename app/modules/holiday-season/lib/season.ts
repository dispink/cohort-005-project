export type Occasion = "christmas" | "new-year";

export type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export type Countdown = {
  label: string;
  target: Date;
  timeLeft: TimeLeft;
};

export type HolidaySeason =
  | { active: false }
  | {
      active: true;
      occasion: Occasion;
      headline: string;
      subheadline: string;
      countdown: Countdown | null;
    };

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const DECEMBER = 11;
const JANUARY = 0;
const CHRISTMAS_DAY = 25;
// Epiphany: the season ends at local midnight on 7 January.
const LAST_DAY_OF_JANUARY_SEASON = 6;

function timeLeftBetween(now: Date, target: Date): TimeLeft {
  const ms = target.getTime() - now.getTime();
  return {
    days: Math.floor(ms / DAY),
    hours: Math.floor((ms % DAY) / HOUR),
    minutes: Math.floor((ms % HOUR) / MINUTE),
    seconds: Math.floor((ms % MINUTE) / SECOND),
  };
}

function countdownTo(now: Date, target: Date, label: string): Countdown {
  return { label, target, timeLeft: timeLeftBetween(now, target) };
}

// One shared value, so a caller holding it in React state skips the re-render
// when nothing changed.
const INACTIVE: HolidaySeason = { active: false };

// Every date is built with the local-time Date constructor, so the season
// follows the browser's own calendar, not the server's.
export function seasonAt(now: Date): HolidaySeason {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();

  if (month === DECEMBER && day < CHRISTMAS_DAY) {
    return {
      active: true,
      occasion: "christmas",
      headline: "Merry Christmas,",
      subheadline: "unwrap a new skill",
      countdown: countdownTo(
        now,
        new Date(year, DECEMBER, CHRISTMAS_DAY),
        "until Christmas"
      ),
    };
  }

  if (month === DECEMBER) {
    const nextYear = year + 1;
    return {
      active: true,
      occasion: "christmas",
      headline:
        day === CHRISTMAS_DAY ? "Merry Christmas," : "Season's greetings,",
      subheadline: `get ready for ${nextYear}`,
      countdown: countdownTo(
        now,
        new Date(nextYear, JANUARY, 1),
        `until ${nextYear}`
      ),
    };
  }

  if (month === JANUARY && day <= LAST_DAY_OF_JANUARY_SEASON) {
    return {
      active: true,
      occasion: "new-year",
      headline: "Happy New Year,",
      subheadline: `start ${year} with a new skill`,
      countdown: null,
    };
  }

  return INACTIVE;
}
