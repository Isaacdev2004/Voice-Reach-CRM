"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { growthReport } from "@/lib/growth/model";
type Report = ReturnType<typeof growthReport>;
const money = (v: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(v / 100);
export function GrowthHero() {
  return (
    <section className="grid overflow-hidden rounded-3xl bg-ivory shadow-sm md:grid-cols-[1.15fr_1fr]">
      <div className="flex flex-col justify-center px-6 py-7 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-gold-deep">
          Goals & Performance
        </p>
        <h1 className="mt-3 font-serif text-3xl text-ink md:text-4xl">
          Your Growth Journey
        </h1>
        <p className="mt-2 text-base text-taupe">
          Every milestone brings you closer to your vision.
        </p>
      </div>
      <div className="relative h-36 md:h-48">
        <Image
          src="/brand/heroes/campaign-library-interior.png"
          alt="Natural light and greenery in a refined coastal interior"
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover object-[65%_center]"
          priority
        />
      </div>
    </section>
  );
}
export function GoalInvitation({
  owner,
  year,
  canEdit,
  onBegin,
}: {
  owner: string;
  year: number;
  canEdit: boolean;
  onBegin: () => void;
}) {
  const key = `myari:growth-guide-dismissed:${owner}:${year}`,
    [skipped, S] = useState(false);
  useEffect(() => {
    try {
      S(localStorage.getItem(key) === "true");
    } catch {}
  }, [key]);
  return (
    <section className="rounded-2xl border border-outline-variant/20 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-rose-gold-deep">
            A thoughtful first step
          </p>
          <h2 className="mt-2 font-serif text-2xl">
            {skipped
              ? "Your vision is ready when you are."
              : "What does success look like for you?"}
          </h2>
          <p className="mt-2 max-w-[48rem] text-sm text-taupe">
            Set your income and closing goals. Add your own assumptions to see
            what each next milestone could look like—without assuming a
            commission rate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            disabled={!canEdit}
            onClick={onBegin}
            className="min-h-11 rounded-full bg-rose-gold-deep px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Start my growth plan
          </button>
          {!skipped && (
            <button
              onClick={() => {
                S(true);
                try {
                  localStorage.setItem(key, "true");
                } catch {}
              }}
              className="min-h-11 px-3 text-sm underline"
            >
              Skip for now
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
export function JourneyOverview({
  data,
  onPersonalize,
  canEdit,
}: {
  data: Report;
  onPersonalize: () => void;
  canEdit: boolean;
}) {
  const goal = data.goal?.payload,
    j = data.journey,
    target = goal?.incomeTargetCents ?? 0,
    earned =
      goal?.incomeBasis === "gross"
        ? data.annual.grossCents
        : data.annual.netCents,
    percent = data.annual.progress,
    circ = 2 * Math.PI * 48;
  return (
    <section
      aria-label="Annual growth progress"
      className="grid gap-5 rounded-3xl border border-outline-variant/20 bg-ivory p-5 shadow-sm lg:grid-cols-[auto_1fr] md:p-7"
    >
      <div className="relative mx-auto h-44 w-44 self-center">
        <svg
          viewBox="0 0 120 120"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label={
            percent === null
              ? "Set an annual goal to measure progress"
              : `${percent.toFixed(1)} percent of your annual goal`
          }
        >
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="#F3EBE0"
            strokeWidth="7"
          />
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="#A67C5B"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - (percent ?? 0) / 100)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <strong className="font-serif text-3xl">
            {percent === null ? "Your vision" : `${percent.toFixed(0)}%`}
          </strong>
          <span className="mt-1 text-sm text-taupe">
            {percent === null ? "Start with a goal" : "Annual goal progress"}
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-taupe">
              Actual {goal?.incomeBasis ?? "net"} commission earned
            </p>
            <h2 className="mt-1 font-serif text-3xl">
              {money(earned)}{" "}
              <span className="text-lg text-taupe">
                {target > 0 ? `of ${money(target)}` : "· set your annual goal"}
              </span>
            </h2>
          </div>
          <button
            disabled={!canEdit}
            onClick={onPersonalize}
            className="min-h-10 text-sm text-rose-gold-deep underline disabled:opacity-50"
          >
            Revisit my plan
          </button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[
            [
              "Income still to go",
              target > 0 ? money(j.remainingIncomeCents) : "Set your goal",
            ],
            [
              "Additional closings",
              j.estimatedAdditionalClosings === null
                ? "Add assumptions"
                : `≈ ${j.estimatedAdditionalClosings}`,
            ],
            [
              "Completed closings",
              `${data.annual.closings}${goal ? ` / ${goal.closingTarget}` : ""}`,
            ],
            ["Period sales volume", money(data.totals.salesVolumeCents)],
          ].map(([title, value]) => (
            <div key={title}>
              <p className="text-sm text-taupe">{title}</p>
              <p className="mt-1 break-words font-serif text-xl">{value}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-taupe">
          {j.closingEstimateSource
            ? `Closing estimate uses ${j.closingEstimateSource}. `
            : ""}
          Estimates are not earned or received income.
        </p>
        <div
          className="mt-5 flex flex-wrap gap-2"
          aria-label="Annual goal milestones"
        >
          {j.milestones.map((m) => (
            <span
              key={m.percent}
              className={`rounded-full px-3 py-1.5 text-sm ${m.achieved ? "bg-champagne font-medium text-ink" : "bg-white text-taupe"}`}
            >
              {m.achieved ? "✓ " : ""}
              {m.percent}% {m.achieved ? "achieved" : "milestone"}
            </span>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink">
          {!target
            ? "Personalize your plan to choose your next milestone."
            : j.nextMilestone
              ? `${money(j.nextMilestone.remainingCents)} to your ${j.nextMilestone.percent}% milestone.`
              : "Your annual income goal is achieved. Take a moment to recognize your progress."}
        </p>
      </div>
    </section>
  );
}
export function JourneyDetails({
  data,
  onReview,
}: {
  data: Report;
  onReview: (id: string) => void;
}) {
  const j = data.journey,
    max = Math.max(
      1,
      ...j.expectedMonths.map((m) => m.pendingNetCents + m.potentialNetCents),
    );
  const pace = {
    on_pace: "At or ahead of estimated pace",
    below_estimated_pace: "A clear opportunity for your next step",
    not_started: "Your selected period is still ahead",
    no_goal: "Choose a goal to see your pace",
    contact_scope: "Annual pace remains workspace-wide",
  }[j.pace.status];
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="font-serif text-2xl">Your next milestones</h2>
        <p className="mt-3 font-medium">{pace}</p>
        {j.pace.status !== "contact_scope" && data.goal && (
          <p className="mt-2 text-sm text-taupe">
            {money(j.pace.earnedCents)} earned in this period ·{" "}
            {money(j.pace.estimatedTargetToDateCents)} estimated pace to date.
          </p>
        )}
        <details className="mt-3 text-sm text-taupe">
          <summary className="cursor-pointer underline">
            How pace is estimated
          </summary>
          <p className="mt-2">
            Your annual goal is spread evenly across months, then adjusted for
            elapsed time in the selected period. This is a planning guide, not a
            forecast or a guarantee. Seasonality and individual transactions may
            change your actual pace.
          </p>
        </details>
        <div className="mt-5 space-y-4 border-t border-outline-variant/20 pt-4">
          {j.weekly && (
            <div>
              <h3 className="text-sm font-semibold">Your last seven days</h3>
              <p className="mt-1 text-sm text-taupe">
                {j.weekly.closings} confirmed closings ·{" "}
                {money(j.weekly.netCents)} net earned by actual closing date.
              </p>
            </div>
          )}
          <div>
            <h3 className="text-sm font-semibold">Personal best</h3>
            <p className="mt-1 text-sm text-taupe">
              {j.personalBest
                ? `Highest recorded month: ${j.personalBest.month} · ${money(j.personalBest.netCents)} net across ${j.personalBest.closings} closings.`
                : "Your first recorded closing will begin your performance history."}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold">
              Your own previous performance
            </h3>
            <p className="mt-1 text-sm text-taupe">
              {j.previousPeriod
                ? `${money(Math.abs(j.previousPeriod.netChangeCents))} ${j.previousPeriod.netChangeCents >= 0 ? "more" : "less"} net earned than the previous recorded period.`
                : "No closings recorded for the previous matching period yet. Add genuine historical transactions to compare."}
            </p>
          </div>
          {j.overdue > 0 && (
            <p className="rounded-xl bg-champagne p-3 text-sm">
              Review {j.overdue} open transaction date
              {j.overdue === 1 ? "" : "s"} that ha{j.overdue === 1 ? "s" : "ve"}{" "}
              passed. Estimates remain unearned until you confirm a closing.
            </p>
          )}
        </div>
      </section>
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="font-serif text-2xl">On your closing horizon</h2>
        <p className="mt-2 text-sm text-taupe">
          Upcoming estimated closings in the next 90 days. No reminders or
          messages are sent.
        </p>
        {j.upcoming.length ? (
          <ol className="mt-4 divide-y divide-outline-variant/20">
            {j.upcoming.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{r.address}</p>
                    <p className="mt-1 text-xs text-taupe">
                      {r.date} ·{" "}
                      {r.status === "pending" ? "Under contract" : "Potential"}{" "}
                      · estimated net {money(r.netCents)}
                    </p>
                  </div>
                  <button
                    onClick={() => onReview(r.id)}
                    className="min-h-10 text-sm underline"
                  >
                    Review
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-5 rounded-xl bg-ivory p-4 text-sm text-taupe">
            Add an expected closing date to a pending or potential transaction
            to see it here.
          </p>
        )}
      </section>
      <section className="rounded-2xl bg-white p-6 shadow-sm lg:col-span-2">
        <h2 className="font-serif text-2xl">
          What may be ahead · {data.period.start.slice(0, 4)}
        </h2>
        <p className="mt-2 text-sm text-taupe">
          Estimated net commission by expected closing month. Pending and
          potential amounts are not earned income.
        </p>
        <div
          className="mt-5 grid grid-cols-12 items-end gap-1 sm:gap-3"
          role="img"
          aria-label="Estimated pending and potential net by expected closing month; exact amounts below"
        >
          {j.expectedMonths.map((m) => (
            <div key={m.month} className="min-w-0">
              <div className="flex h-24 flex-col justify-end">
                <div
                  className="rounded-t bg-rose-gold-deep"
                  style={{ height: `${(m.pendingNetCents / max) * 100}%` }}
                />
                <div
                  className="bg-champagne"
                  style={{ height: `${(m.potentialNetCents / max) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-center text-xs text-taupe">
                {new Date(2026, m.month - 1).toLocaleString("en-US", {
                  month: "short",
                })}
              </p>
            </div>
          ))}
        </div>
        {max === 1 && (
          <p className="mt-3 text-sm text-taupe">
            No dated estimates for this year yet.
          </p>
        )}
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer underline">
            View estimated monthly amounts
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Pending estimate</th>
                  <th>Potential estimate</th>
                  <th>Weighted estimate</th>
                </tr>
              </thead>
              <tbody>
                {j.expectedMonths.map((m) => (
                  <tr key={m.month}>
                    <td>{m.month}</td>
                    <td>{money(m.pendingNetCents)}</td>
                    <td>{money(m.potentialNetCents)}</td>
                    <td>{money(m.weightedNetCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </div>
  );
}
