"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Settings2,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Money } from "@/components/money";
import { Reveal } from "@/components/reveal";
import { BarSeriesChart, TrendChart } from "@/components/charts";
import { DonutBreakdown } from "@/components/donut-breakdown";
import { cn } from "@/lib/utils";
import { hueColor, fmtMoney, monthAxisLabels } from "@/lib/format";
import type { BudgetStatus } from "@/lib/calc";

function barColor(pct: number): string {
  if (pct > 1) return "var(--negative)";
  if (pct >= 0.85) return "var(--warning)";
  return "var(--positive)";
}

function Bar({ pct, className }: { pct: number; className?: string }) {
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-muted ring-1 ring-border/60", className)}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${Math.max(2, Math.min(100, pct * 100))}%`, background: barColor(pct) }}
      />
    </div>
  );
}

const ChartLegend = ({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) => (
  <div className="flex items-center gap-3 text-xs text-muted-foreground">
    {items.map((it) => (
      <span key={it.label} className="flex items-center gap-1.5">
        {it.dashed ? (
          <span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: it.color }} />
        ) : (
          <span className="size-2.5 rounded-full" style={{ background: it.color }} />
        )}
        {it.label}
      </span>
    ))}
  </div>
);

export function BudgetView({
  statuses,
  currentMonth,
  daysLeft,
  earnedByMonth,
}: {
  statuses: BudgetStatus[];
  currentMonth: string;
  daysLeft: number;
  earnedByMonth: Record<string, number>;
}) {
  const currentIdx = statuses.findIndex((s) => s.month === currentMonth);
  const [idx, setIdx] = React.useState(currentIdx === -1 ? statuses.length - 1 : currentIdx);
  const status = statuses[idx];

  if (!status) {
    return (
      <Card className="surface">
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Wallet className="size-5" />
          </span>
          <p className="text-sm font-medium">No spending data yet</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            Once you log a few expenses, budgets are learned automatically from your recent months.
          </p>
        </CardContent>
      </Card>
    );
  }

  const isCurrent = status.month === currentMonth;
  const left = status.totalBudget - status.totalSpent;
  const pct = status.totalBudget > 0 ? status.totalSpent / status.totalBudget : 0;
  const daily = left > 0 && daysLeft > 0 ? left / daysLeft : 0;
  const over = left < 0;
  const monthShort = status.label.split(" ")[0];

  // One level above the month switcher: a year switcher. The month arrows stay
  // within the selected year; the year arrows jump between years.
  const curYear = status.month.slice(0, 4);
  const isCurrentYear = curYear === currentMonth.slice(0, 4);
  const years = [...new Set(statuses.map((s) => s.month.slice(0, 4)))];
  const yearIdx = years.indexOf(curYear);
  const yearStatusIdxs = statuses.map((_, i) => i).filter((i) => statuses[i].month.slice(0, 4) === curYear);
  const posInYear = yearStatusIdxs.indexOf(idx);
  const firstIdxOfYear = (y: string) => statuses.findIndex((s) => s.month.slice(0, 4) === y);
  const lastIdxOfYear = (y: string) => {
    for (let i = statuses.length - 1; i >= 0; i--) if (statuses[i].month.slice(0, 4) === y) return i;
    return -1;
  };

  const donut = status.categories
    .filter((c) => c.spent > 0)
    .map((c) => ({ name: c.name, value: c.spent, color: hueColor(c.hue) }));

  const byCatBars = status.categories
    .filter((c) => c.budget > 0 || c.spent > 0)
    .slice(0, 7)
    .map((c) => ({ label: c.name.split(" ")[0], Budget: c.budget, Spent: c.spent }));
  const monthlyAxis = monthAxisLabels(statuses.map((s) => s.month));
  const monthly = statuses.map((s, i) => ({
    label: monthlyAxis[i],
    fullLabel: s.label,
    Income: earnedByMonth[s.month] ?? 0,
    Budget: s.totalBudget,
    Spent: s.totalSpent,
  }));

  // Doubling gridlines (0, 1k, 2k, 4k, 8k, 16k, ...) paired with a symlog axis:
  // income can dwarf budget/spend, so a linear scale flattens the smaller two.
  // The log-style spacing keeps every line readable while still sharing one axis.
  const trendMax = Math.max(0, ...monthly.flatMap((m) => [m.Income, m.Budget, m.Spent]));
  const trendTicks = [0];
  for (let t = 1000; ; t *= 2) {
    trendTicks.push(t);
    if (t >= trendMax) break;
  }

  return (
    <div className="space-y-4">
      {/* Year switcher, then month switcher within that year */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setIdx(lastIdxOfYear(years[yearIdx - 1]))}
            disabled={yearIdx <= 0}
            aria-label="Previous year"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-base font-bold tracking-tight">
            {curYear}
            {isCurrentYear ? <span className="ml-2 text-xs font-normal text-muted-foreground">this year</span> : null}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setIdx(firstIdxOfYear(years[yearIdx + 1]))}
            disabled={yearIdx === years.length - 1}
            aria-label="Next year"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setIdx(yearStatusIdxs[posInYear - 1])}
            disabled={posInYear <= 0}
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm font-semibold">
            {monthShort}
            {isCurrent ? <span className="ml-2 text-xs font-normal text-muted-foreground">this month</span> : null}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setIdx(yearStatusIdxs[posInYear + 1])}
            disabled={posInYear === yearStatusIdxs.length - 1}
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {/* Headline. Inline padding so it can't be stripped by class merging. */}
      <Reveal key={`h-${status.month}`}>
        <Card className="surface sheen overflow-hidden" style={{ padding: "1.5rem" }}>
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {over ? "Over budget" : isCurrent ? "Left to spend" : "Under budget"} · {status.label}
                </p>
                <Money
                  value={Math.abs(left)}
                  cents
                  className={cn("block text-4xl font-bold tnum sm:text-5xl", over ? "text-negative" : "grad-text")}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {isCurrent
                    ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} left${!over ? ` · about ${fmtMoney(daily, { cents: true })}/day` : ""}`
                    : `${Math.round(pct * 100)}% of your budget used`}
                </p>
              </div>
              <div className="shrink-0 space-y-1 text-right text-sm tnum">
                <div className="text-muted-foreground">
                  Spent <Money value={status.totalSpent} cents className="ml-1 font-semibold text-foreground" />
                </div>
                <div className="text-muted-foreground">
                  Budget <Money value={status.totalBudget} cents className="ml-1 font-semibold text-foreground" />
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{Math.round(pct * 100)}% used</span>
                <span className={over ? "font-medium text-negative" : "font-medium text-positive"}>
                  {over ? `${fmtMoney(-left, { cents: true })} over` : `${fmtMoney(left, { cents: true })} left`}
                </span>
              </div>
              <Bar pct={pct} className="h-2.5" />
            </div>
          </div>
        </Card>
      </Reveal>

      {/* Each month's own budget vs what was spent, across all months */}
      <Reveal delay={60}>
        <Card className="surface">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Income, budget & spent</CardTitle>
            <ChartLegend
              items={[
                { label: "Income", color: "var(--chart-2)" },
                { label: "Spent", color: "var(--chart-1)" },
                { label: "Budget", color: "var(--chart-3)", dashed: true },
              ]}
            />
          </CardHeader>
          <CardContent>
            {/* One shared (symlog) scale so the gap tells the story: green line
                above the purple fill = earned more than spent; purple rising above
                green = a deficit month. Spent is the filled area; income and budget
                ride on top as lines. Doubling ticks keep the smaller two readable. */}
            <TrendChart
              data={monthly}
              series={[
                { key: "Spent", name: "Spent", color: "var(--chart-1)" },
                { key: "Budget", name: "Budget", color: "var(--chart-3)", dashed: true, fillOpacity: 0 },
                { key: "Income", name: "Income", color: "var(--chart-2)", fillOpacity: 0 },
              ]}
              height={260}
              yScale="symlog"
              yTicks={trendTicks}
              dots
            />
          </CardContent>
        </Card>
      </Reveal>

      {/* Per-month bars + this month's breakdown */}
      <Reveal delay={120}>
        <div className="grid gap-4 lg:grid-cols-5">
          <Card className="surface lg:col-span-3">
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Budget vs spent by category · {monthShort}</CardTitle>
              <ChartLegend
                items={[
                  { label: "Budget", color: "var(--chart-3)" },
                  { label: "Spent", color: "var(--chart-1)" },
                ]}
              />
            </CardHeader>
            <CardContent>
              <BarSeriesChart
                data={byCatBars}
                series={[
                  { key: "Budget", name: "Budget", color: "var(--chart-3)" },
                  { key: "Spent", name: "Spent", color: "var(--chart-1)" },
                ]}
                height={260}
              />
            </CardContent>
          </Card>
          <Card className="surface lg:col-span-2">
            <CardHeader>
              <CardTitle>Where it went · {monthShort}</CardTitle>
            </CardHeader>
            <CardContent>
              <DonutBreakdown data={donut} height={200} centerLabel="Spent" emptyText="No spending this month." />
            </CardContent>
          </Card>
        </div>
      </Reveal>

      {/* Adaptive note */}
      <div className="flex items-start gap-2 rounded-xl border border-border bg-card/50 px-3.5 py-2.5 text-xs text-muted-foreground backdrop-blur-sm">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <p>
          Your budget is based on what you typically spend, about {fmtMoney(status.expected)} a month,
          plus a little headroom. It stays steady even when your income swings, so a big paycheck month
          never inflates it. Pin a category or mark a catch-all as one-off in{" "}
          <Link href="/settings" className="text-primary underline-offset-2 hover:underline">Settings</Link>.
        </p>
      </div>

      {/* Per-category */}
      <Reveal delay={160}>
        <Card className="surface">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>By category · {monthShort}</CardTitle>
            <Link
              href="/settings"
              className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <Settings2 className="size-3.5" /> Edit budgets
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {status.categories.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No spending this month.</p>
            ) : (
              status.categories.map((c) => {
                const cpct = c.budget > 0 ? c.spent / c.budget : c.spent > 0 ? 1 : 0;
                return (
                  <div key={c.id}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2 font-medium">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: hueColor(c.hue) }} />
                        <span className="truncate">{c.name}</span>
                        {c.trend === "up" ? (
                          <TrendingUp className="size-3.5 shrink-0 text-negative" />
                        ) : c.trend === "down" ? (
                          <TrendingDown className="size-3.5 shrink-0 text-positive" />
                        ) : null}
                        {!c.isAuto ? (
                          <span className="shrink-0 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                            pinned
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 tnum text-muted-foreground">
                        <Money value={c.spent} cents className="font-semibold text-foreground" /> /{" "}
                        {c.budget > 0 ? <Money value={c.budget} cents /> : <span>no budget</span>}
                      </span>
                    </div>
                    <Bar pct={cpct} className="mt-1.5 h-2" />
                    <p
                      className="mt-1 text-xs tnum"
                      style={{ color: c.remaining < 0 ? "var(--negative)" : "var(--muted-foreground)" }}
                    >
                      {c.budget <= 0
                        ? "one-off / no budget"
                        : c.remaining >= 0
                          ? `${fmtMoney(c.remaining, { cents: true })} left`
                          : `${fmtMoney(-c.remaining, { cents: true })} over`}
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
