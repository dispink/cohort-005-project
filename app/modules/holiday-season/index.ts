import { seasonAt, type HolidaySeason } from "./lib/season";

export type {
  HolidaySeason,
  Countdown,
  TimeLeft,
  Occasion,
} from "./lib/season";

/**
 * The festive state of the landing page at `now`, read in the local time zone
 * of whoever calls it. Runs 1 December to 6 January: a countdown to Christmas,
 * then to the New Year, then a greeting with no countdown.
 */
export function getHolidaySeason(now: Date): HolidaySeason {
  return seasonAt(now);
}
