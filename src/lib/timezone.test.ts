import { describe, expect, it } from "vitest";
import { isValidTimeZone, timeZoneOptions, utcOffsetLabel } from "./timezone";

describe("isValidTimeZone", () => {
  it("accepts IANA zones and UTC", () => {
    expect(isValidTimeZone("Asia/Shanghai")).toBe(true);
    expect(isValidTimeZone("America/Los_Angeles")).toBe(true);
    expect(isValidTimeZone("UTC")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isValidTimeZone("")).toBe(false);
    expect(isValidTimeZone("Mars/Olympus_Mons")).toBe(false);
    expect(isValidTimeZone("not a zone")).toBe(false);
  });
});

describe("timeZoneOptions", () => {
  it("puts UTC first and includes the current zone", () => {
    const options = timeZoneOptions("Asia/Shanghai");
    expect(options[0]).toBe("UTC");
    expect(options).toContain("Asia/Shanghai");
    expect(new Set(options).size).toBe(options.length);
  });
});

describe("utcOffsetLabel", () => {
  const winter = new Date("2026-01-15T12:00:00Z");
  const summer = new Date("2026-07-15T12:00:00Z");

  it("formats whole and fractional offsets", () => {
    expect(utcOffsetLabel("UTC", winter)).toBe("UTC");
    expect(utcOffsetLabel("Asia/Shanghai", winter)).toBe("UTC+8");
    expect(utcOffsetLabel("Asia/Kolkata", winter)).toBe("UTC+5:30");
  });

  it("follows daylight saving time", () => {
    expect(utcOffsetLabel("America/Los_Angeles", winter)).toBe("UTC−8");
    expect(utcOffsetLabel("America/Los_Angeles", summer)).toBe("UTC−7");
  });
});
