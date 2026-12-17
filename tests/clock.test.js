import {
    describe,
    it,
    expect
} from "vitest";

import {
    getCurrentTime,
    getCurrentISOString,
    getTimezone,
    isFuture,
    isPast,
    normalizeDate
} from "../src/core/clock.js";

describe("Application clock", () => {
    it("uses the simulated current time", () => {
        expect(getCurrentISOString())
            .toBe("2026-12-21T10:00:00+05:30");
    });

    it("uses the configured timezone", () => {
        expect(getTimezone())
            .toBe("Asia/Kolkata");
    });

    it("converts the simulated time to UTC correctly", () => {
        expect(getCurrentTime().toISOString())
            .toBe("2026-12-21T04:30:00.000Z");
    });

    it("identifies a future session", () => {
        expect(
            isFuture("2026-12-22T18:00:00+05:30")
        ).toBe(true);
    });

    it("identifies an expired scheduled session", () => {
        expect(
            isPast("2026-12-15T17:00:00+05:30")
        ).toBe(true);
    });

    it("correctly compares UTC and IST timestamps", () => {
        expect(
            isFuture("2026-12-21T06:00:00Z")
        ).toBe(true);
    });

    it("does not treat the current instant as future", () => {
        expect(
            isFuture("2026-12-21T10:00:00+05:30")
        ).toBe(false);
    });

    it("normalizes DD/MM/YYYY dates", () => {
        expect(normalizeDate("17/12/2026"))
            .toBe("2026-12-17");
    });

    it("preserves ISO dates", () => {
        expect(normalizeDate("2026-12-17"))
            .toBe("2026-12-17");
    });

    it("handles missing dates", () => {
        expect(normalizeDate(null))
            .toBeNull();
    });
});
