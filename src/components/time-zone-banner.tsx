"use client";

import { useState } from "react";
import type { MeResponse } from "@/contracts/me";
import { browserTimeZone, updateMe } from "./api";

const DISMISS_KEY = "leetlog:tz-banner-dismissed";

function readDismissed(): string | null {
  try {
    return localStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

/**
 * Offers to switch the saved time zone to this device's when they differ, e.g. a user created
 * by GitHub sign-in still has the default "UTC". Never changes it silently: someone travelling
 * may want to keep their home time zone. "Keep" is remembered per pair of zones in this browser.
 */
export function TimeZoneBanner({ me }: { me: MeResponse }) {
  const [browserTz] = useState(browserTimeZone);
  const [dismissed, setDismissed] = useState(readDismissed);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pair = `${me.timezone}>${browserTz}`;
  if (me.timezone === browserTz || dismissed === pair) return null;

  async function switchZone() {
    setSaving(true);
    setError(null);
    try {
      await updateMe({ timezone: browserTz });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }

  function keep() {
    try {
      localStorage.setItem(DISMISS_KEY, pair);
    } catch {
      // Storage blocked: hide it for this page view only.
    }
    setDismissed(pair);
  }

  return (
    <div role="status" className="border-b border-[#fde68a] bg-[#fffbeb]">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm text-warn-ink sm:px-6">
        <p className="grow">
          时区设置是 <b>{me.timezone}</b>，但这台设备在 <b>{browserTz}</b>
          。「今天」和连续打卡按设置里的时区算。
          {error && <span className="ml-2 text-hard">保存失败：{error}</span>}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={switchZone}
            disabled={saving}
            className="h-8 cursor-pointer rounded-lg bg-brand px-3 text-[13px] font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {saving ? "保存中…" : `改用 ${browserTz}`}
          </button>
          <button
            type="button"
            onClick={keep}
            className="h-8 cursor-pointer rounded-lg border border-[#fcd34d] px-3 text-[13px] font-medium hover:bg-[#fef3c7]"
          >
            保持 {me.timezone}
          </button>
        </div>
      </div>
    </div>
  );
}
