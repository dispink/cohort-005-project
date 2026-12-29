import { describe, it, expect } from "vitest";
import { getHolidaySeason } from "../index";

// An ISO string with no offset parses as local time, so the tests hold in any
// time zone.
function at(localDateTime: string) {
  return new Date(localDateTime);
}

describe("getHolidaySeason", () => {
  describe("outside the season", () => {
    it.each([
      ["the last moment of November", at("2026-11-30T23:59:59")],
      ["7 January", at("2027-01-07T00:00:00")],
      ["midsummer", at("2026-07-01T12:00:00")],
      ["the first of a month that is not December", at("2026-03-01T00:00:00")],
    ])("is inactive on %s", (_, now) => {
      expect(getHolidaySeason(now)).toEqual({ active: false });
    });

    it("returns the same value every time, so React state can skip a re-render", () => {
      expect(getHolidaySeason(at("2026-07-01T12:00:00"))).toBe(
        getHolidaySeason(at("2026-07-01T12:00:01"))
      );
    });
  });

  describe("1 to 24 December", () => {
    it("starts at local midnight on 1 December, counting to Christmas", () => {
      const season = getHolidaySeason(at("2026-12-01T00:00:00"));
      expect(season).toEqual({
        active: true,
        occasion: "christmas",
        headline: "Merry Christmas,",
        subheadline: "unwrap a new skill",
        countdown: {
          label: "until Christmas",
          target: at("2026-12-25T00:00:00"),
          timeLeft: { days: 24, hours: 0, minutes: 0, seconds: 0 },
        },
      });
    });

    it("splits the time left into days, hours, minutes and seconds", () => {
      const season = getHolidaySeason(at("2026-12-22T10:15:30"));
      expect(season.active && season.countdown?.timeLeft).toEqual({
        days: 2,
        hours: 13,
        minutes: 44,
        seconds: 30,
      });
    });

    it("is one second from Christmas on the last second of Christmas Eve", () => {
      const season = getHolidaySeason(at("2026-12-24T23:59:59"));
      expect(season.active && season.countdown?.timeLeft).toEqual({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 1,
      });
    });
  });

  describe("25 to 31 December", () => {
    it("counts down to the New Year from Christmas Day", () => {
      const season = getHolidaySeason(at("2026-12-25T00:00:00"));
      expect(season).toEqual({
        active: true,
        occasion: "christmas",
        headline: "Merry Christmas,",
        subheadline: "get ready for 2027",
        countdown: {
          label: "until 2027",
          target: at("2027-01-01T00:00:00"),
          timeLeft: { days: 7, hours: 0, minutes: 0, seconds: 0 },
        },
      });
    });

    it("says season's greetings once Christmas Day is over", () => {
      const season = getHolidaySeason(at("2026-12-26T00:00:00"));
      expect(season.active && season.headline).toBe("Season's greetings,");
    });

    it("has three days left on 29 December at midnight", () => {
      const season = getHolidaySeason(at("2026-12-29T00:00:00"));
      expect(season.active && season.countdown?.timeLeft.days).toBe(3);
    });

    it("rounds a part-second down", () => {
      const now = new Date(at("2026-12-31T23:59:59").getTime() + 500);
      const season = getHolidaySeason(now);
      expect(season.active && season.countdown?.timeLeft).toEqual({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
      });
    });
  });

  describe("1 to 6 January", () => {
    it("greets the New Year with no countdown", () => {
      expect(getHolidaySeason(at("2027-01-01T00:00:00"))).toEqual({
        active: true,
        occasion: "new-year",
        headline: "Happy New Year,",
        subheadline: "start 2027 with a new skill",
        countdown: null,
      });
    });

    it("lasts until the end of 6 January", () => {
      const season = getHolidaySeason(at("2027-01-06T23:59:59"));
      expect(season.active && season.occasion).toBe("new-year");
    });
  });
});
