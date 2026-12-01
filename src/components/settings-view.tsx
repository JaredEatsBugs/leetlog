"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import useSWR from "swr";
import type { MeResponse } from "@/contracts/me";
import { toDayKey } from "@/lib/day";
import { timeZoneOptions, utcOffsetLabel } from "@/lib/timezone";
import { browserTimeZone, updateMe } from "./api";
import { formatDayWithWeekday } from "./format";
import { Button, Card } from "./ui";

const INPUT =
  "rounded-[9px] border border-control bg-card px-3 text-sm focus:outline-2 focus:-outline-offset-1 focus:outline-brand";

/** Day start hours offered in the picker. The API accepts 0–23; later than noon makes no sense. */
const DAY_START_HOURS = Array.from({ length: 13 }, (_, h) => h);

export function SettingsView() {
  const { data: me, error } = useSWR<MeResponse>("/api/me");

  return (
    <>
      <div>
        <h1 className="text-[28px] font-bold tracking-tight">设置</h1>
        <p className="mt-1 text-[13px] text-muted">每日目标，以及「一天」怎么算</p>
      </div>
      {error ? (
        <p className="text-sm text-hard">加载失败：{String(error.message ?? error)}</p>
      ) : !me ? (
        <div
          aria-busy="true"
          aria-label="加载中"
          className="h-96 max-w-[720px] animate-pulse rounded-xl bg-border/60"
        />
      ) : (
        // Remount when saved values change so the form starts from them.
        <SettingsForm key={`${me.dailyGoal}|${me.timezone}|${me.dayStartHour}`} me={me} />
      )}
    </>
  );
}

function SettingsForm({ me }: { me: MeResponse }) {
  const ids = useId();
  const [dailyGoal, setDailyGoal] = useState(String(me.dailyGoal));
  const [timezone, setTimezone] = useState(me.timezone);
  const [dayStartHour, setDayStartHour] = useState(me.dayStartHour);
  const [status, setStatus] = useState<{ saving?: boolean; error?: string }>({});
  // Read once: the clock only feeds the previews below.
  const [now] = useState(() => new Date());
  const [browserTz] = useState(browserTimeZone);
  const [zones] = useState(() => timeZoneOptions(me.timezone));

  const goal = Number(dailyGoal);
  const goalValid = Number.isInteger(goal) && goal >= 1 && goal <= 50;
  const changed =
    goal !== me.dailyGoal || timezone !== me.timezone || dayStartHour !== me.dayStartHour;

  const localTime = new Intl.DateTimeFormat("zh-CN", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const countsAs = formatDayWithWeekday(toDayKey(now, { timezone, dayStartHour }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!goalValid || !changed) return;
    setStatus({ saving: true });
    try {
      // On success the parent remounts this form with the saved values.
      await updateMe({ dailyGoal: goal, timezone, dayStartHour });
    } catch (err) {
      setStatus({ error: err instanceof Error ? err.message : String(err) });
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex max-w-[720px] flex-col gap-4">
      <Card>
        <Field
          id={`${ids}-goal`}
          label="每日目标"
          hint="每天想做几道题。Today 页的进度条和热力图的颜色都按它来算。"
        >
          <div className="flex items-center gap-2">
            <input
              id={`${ids}-goal`}
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              required
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
              aria-invalid={!goalValid}
              className={`${INPUT} h-10 w-24 font-mono`}
            />
            <span className="text-sm text-muted">题</span>
          </div>
          {!goalValid && <p className="mt-1.5 text-xs text-hard">请填 1–50 之间的整数</p>}
        </Field>

        <Field id={`${ids}-tz`} label="时区" hint="「今天」、连续打卡和复习日期都按这个时区算。">
          <select
            id={`${ids}-tz`}
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className={`${INPUT} h-10 w-full max-w-sm`}
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted">
            {utcOffsetLabel(timezone, now)} · 当地现在{" "}
            <span className="font-mono">{localTime}</span>
            {timezone !== browserTz && (
              <>
                {" · "}这台设备在 {browserTz}{" "}
                <button
                  type="button"
                  onClick={() => setTimezone(browserTz)}
                  className="cursor-pointer font-semibold text-brand hover:underline"
                >
                  改用它
                </button>
              </>
            )}
          </p>
        </Field>

        <Field
          id={`${ids}-start`}
          label="一天从几点开始"
          hint="熬夜刷题时，凌晨的记录仍然算前一天，连续打卡不会断。"
        >
          <select
            id={`${ids}-start`}
            value={dayStartHour}
            onChange={(e) => setDayStartHour(Number(e.target.value))}
            className={`${INPUT} h-10 w-40`}
          >
            {/* Keep a value set through the API selectable even if it is past noon. */}
            {[...new Set([...DAY_START_HOURS, me.dayStartHour])].map((h) => (
              <option key={h} value={h}>
                {h === 0 ? "0 点（午夜）" : `${h} 点`}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted">
            按这个设置，现在算作 <span className="font-semibold text-ink">{countsAs}</span>
          </p>
        </Field>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" disabled={!changed || !goalValid || status.saving}>
          {status.saving ? "保存中…" : "保存"}
        </Button>
        {status.error ? (
          <span role="alert" className="text-sm text-hard">
            保存失败：{status.error}
          </span>
        ) : (
          !changed && <span className="text-sm text-muted">已是最新设置</span>
        )}
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-divider px-5 py-5 last:border-b-0 sm:flex-row sm:gap-6">
      <div className="sm:w-56 sm:shrink-0">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        <p className="mt-1 text-xs text-muted">{hint}</p>
      </div>
      <div className="min-w-0 grow">{children}</div>
    </div>
  );
}
