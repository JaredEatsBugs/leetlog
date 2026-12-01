/** Whether `tz` is an IANA time zone this runtime knows, e.g. "Asia/Shanghai" or "UTC". */
export function isValidTimeZone(tz: string): boolean {
  if (!tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The time zones to offer in a picker, always including `current`. */
export function timeZoneOptions(current: string): string[] {
  const zones: string[] = Intl.supportedValuesOf("timeZone");
  const set = new Set(["UTC", ...zones]);
  if (current) set.add(current);
  return [...set].sort((a, b) => (a === "UTC" ? -1 : b === "UTC" ? 1 : a.localeCompare(b)));
}

/** "UTC+8", "UTC−7", "UTC+5:30" for `tz` at `at`. */
export function utcOffsetLabel(tz: string, at: Date): string {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value;
  // Intl gives "GMT", "GMT+0" (some runtimes), "GMT+8", "GMT-7", "GMT+5:30".
  if (!name || name === "GMT" || name === "GMT+0") return "UTC";
  return name.replace("GMT", "UTC").replace("-", "−");
}
