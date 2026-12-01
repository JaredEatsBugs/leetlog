"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import useSWR from "swr";
import type { ProblemDetailResponse } from "@/contracts/problem-detail";
import { ApiError } from "./api";
import { useLogAttempt } from "./app-shell";
import {
  daysAgo,
  daysAhead,
  formatDay,
  formatDayWithWeekday,
  problemNumber,
  RESULT_COLOR,
  RESULT_LABEL,
} from "./format";
import { Button, Card, CardHeader, DifficultyBadge, EmptyRow } from "./ui";

export function ProblemView({ id }: { id: string }) {
  const { data, error } = useSWR<ProblemDetailResponse>(`/api/problems/${encodeURIComponent(id)}`);
  const logAttempt = useLogAttempt();

  if (error instanceof ApiError && error.status === 404) {
    return (
      <Card>
        <EmptyRow>
          题库里没有这道题。
          <Link href="/log" className="text-brand hover:underline">
            回到记录
          </Link>
        </EmptyRow>
      </Card>
    );
  }
  if (error) return <p className="text-sm text-hard">加载失败：{String(error.message ?? error)}</p>;
  if (!data) return <ProblemSkeleton />;

  const { problem, stats, review, today } = data;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[13px] font-medium text-muted">
            {problemNumber(problem.frontendId)}
            <DifficultyBadge difficulty={problem.difficulty} />
          </div>
          <h1 className="mt-1.5 text-[28px] font-bold tracking-tight">{problem.title}</h1>
          {problem.tags.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Tags">
              {problem.tags.map((t) => (
                <li key={t} className="rounded-md bg-track px-2 py-0.5 text-xs text-muted">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex gap-2">
          <a
            href={problem.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-[9px] border border-control bg-card px-4 text-sm font-medium hover:bg-page"
          >
            在 LeetCode 打开
            <span aria-hidden="true">↗</span>
          </a>
          <Button variant="primary" onClick={() => logAttempt(problem)}>
            {stats.attempts === 0 ? "记一次" : "再做一次"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="做过"
          value={stats.attempts}
          unit="次"
          sub={stats.firstDay ? `第一次 ${formatDay(stats.firstDay)}` : "还没做过"}
        />
        <Stat
          label="独立 AC"
          value={stats.soloAttempts}
          unit="次"
          sub={
            stats.attempts === 0
              ? "—"
              : `占 ${Math.round((stats.soloAttempts / stats.attempts) * 100)}%`
          }
        />
        <Stat
          label="最快独立 AC"
          value={stats.bestSoloMinutes ?? "—"}
          unit={stats.bestSoloMinutes === null ? undefined : "分钟"}
          sub={stats.lastDay ? `上次 ${daysAgo(stats.lastDay, today)}` : "—"}
        />
        <Stat
          label="复习"
          value={
            review === null ? (
              <span className="font-sans text-xl">{stats.attempts === 0 ? "—" : "已掌握"}</span>
            ) : review.overdueDays >= 0 ? (
              <span className="font-sans text-xl text-hard">到期</span>
            ) : (
              <span className="font-sans text-xl">{daysAhead(review.dueDay, today)}</span>
            )
          }
          sub={
            review === null
              ? stats.attempts === 0
                ? "做过之后才会安排"
                : "上次独立做出，不再复习"
              : review.overdueDays > 0
                ? `第 ${review.reviewNumber} 次复习 · 逾期 ${review.overdueDays} 天`
                : `第 ${review.reviewNumber} 次复习 · ${formatDay(review.dueDay)}`
          }
        />
      </div>

      <Card>
        <CardHeader title="做题记录" aside="按时间倒序" />
        {data.attempts.length === 0 ? (
          <EmptyRow>还没做过这道题</EmptyRow>
        ) : (
          <ol>
            {data.attempts.map((a, i) => (
              <li
                key={a.id}
                className="flex gap-4 border-b border-divider px-5 py-4 last:border-b-0"
              >
                <div className="w-28 shrink-0">
                  <div className="text-sm font-semibold">{formatDayWithWeekday(a.day)}</div>
                  <div className="mt-0.5 text-xs text-muted">
                    第 {data.attempts.length - i} 次 · {daysAgo(a.day, today)}
                  </div>
                </div>
                <div className="min-w-0 grow">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className={`text-sm font-semibold ${RESULT_COLOR[a.result]}`}>
                      {RESULT_LABEL[a.result]}
                    </span>
                    <span className="font-mono text-xs text-muted">
                      {a.durationMinutes ? `${a.durationMinutes}m` : "未记用时"}
                    </span>
                    {a.nextReviewDay && (
                      <span className="text-xs text-muted">
                        → {formatDay(a.nextReviewDay)} 复习
                      </span>
                    )}
                  </div>
                  {a.notes && (
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-ink/80">
                      {a.notes}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}

function Stat({
  label,
  value,
  unit,
  sub,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  sub: string;
}) {
  return (
    <Card className="px-5 py-[18px]">
      <div className="text-[13px] font-medium text-muted">{label}</div>
      <div className="mt-2 font-mono text-[30px] font-semibold leading-tight">
        {value}
        {unit && <span className="ml-1 font-sans text-sm font-medium text-muted">{unit}</span>}
      </div>
      <div className="mt-0.5 text-xs text-muted">{sub}</div>
    </Card>
  );
}

export function ProblemSkeleton() {
  return (
    <div aria-busy="true" aria-label="加载中" className="flex animate-pulse flex-col gap-6">
      <div className="h-20 w-96 max-w-full rounded-lg bg-border/60" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[118px] rounded-xl bg-border/60" />
        ))}
      </div>
      <div className="h-64 rounded-xl bg-border/60" />
    </div>
  );
}
