import { describe, expect, it } from "vitest";

import { addMonths, formatDate } from "./date";

describe("addMonths", () => {
  it("adds months within a year", () => {
    expect(addMonths("2026-01-10", 6)).toBe(
      "2026-07-10"
    );
  });

  it("moves into the next year", () => {
    expect(addMonths("2026-01-10", 12)).toBe(
      "2027-01-10"
    );

    expect(addMonths("2026-12-31", 1)).toBe(
      "2027-01-31"
    );
  });

  it("uses the last day of a shorter month", () => {
    expect(addMonths("2026-01-31", 1)).toBe(
      "2026-02-28"
    );
  });

  it("handles leap years", () => {
    expect(addMonths("2028-01-31", 1)).toBe(
      "2028-02-29"
    );

    expect(addMonths("2028-02-29", 12)).toBe(
      "2029-02-28"
    );
  });

  it("returns nothing for unusable input", () => {
    expect(addMonths("", 12)).toBe("");
    expect(addMonths("10 January", 12)).toBe("");
    expect(addMonths("2026-01-10", -1)).toBe("");
    expect(addMonths("2026-01-10", 1.5)).toBe("");
  });
});

describe("formatDate", () => {
  it("writes the date in words", () => {
    expect(formatDate("2026-01-10")).toBe(
      "10 Jan 2026"
    );
  });

  it("keeps text that is not a real date", () => {
    expect(formatDate("2026-13-45")).toBe(
      "2026-13-45"
    );
  });
});
