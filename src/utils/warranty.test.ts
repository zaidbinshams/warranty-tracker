import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  formatDaysRemaining,
  getDaysRemaining,
  getWarrantyStatus,
} from "./warranty";

/*
 * The results depend on today's date, so the
 * tests pretend it is always 15 June 2026.
 */
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(
    new Date(2026, 5, 15, 12, 0)
  );
});

afterEach(() => {
  vi.useRealTimers();
});

describe("getDaysRemaining", () => {
  it("counts calendar days", () => {
    expect(getDaysRemaining("2026-06-14")).toBe(-1);
    expect(getDaysRemaining("2026-06-15")).toBe(0);
    expect(getDaysRemaining("2026-06-16")).toBe(1);
  });

  it("gives the same answer all day long", () => {
    vi.setSystemTime(
      new Date(2026, 5, 15, 0, 1)
    );
    expect(getDaysRemaining("2026-06-16")).toBe(1);

    vi.setSystemTime(
      new Date(2026, 5, 15, 23, 59)
    );
    expect(getDaysRemaining("2026-06-16")).toBe(1);
  });
});

describe("getWarrantyStatus", () => {
  it("is expired once the end date has passed", () => {
    expect(getWarrantyStatus("2026-06-14")).toBe(
      "expired"
    );
  });

  it("is expiring from 30 days before to the last day", () => {
    expect(getWarrantyStatus("2026-06-15")).toBe(
      "expiring"
    );

    expect(getWarrantyStatus("2026-07-15")).toBe(
      "expiring"
    );
  });

  it("is active with more than 30 days left", () => {
    expect(getWarrantyStatus("2026-07-16")).toBe(
      "active"
    );
  });
});

describe("formatDaysRemaining", () => {
  it("describes the time left", () => {
    expect(formatDaysRemaining(-1)).toBe("Expired");
    expect(formatDaysRemaining(0)).toBe("Ends today");
    expect(formatDaysRemaining(1)).toBe("1 day");
    expect(formatDaysRemaining(45)).toBe("45 days");
  });
});
