"use client";
import Link from "next/link";
import {
  GrowthHero,
  GoalInvitation,
  JourneyOverview,
  JourneyDetails,
} from "./journey";
import { useUser } from "@clerk/nextjs";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAiAssistant } from "@/components/ai/ai-assistant-context";
import { useContactDirectory } from "@/lib/hooks/use-contacts";
import { Modal } from "@/components/crm/modal";
import {
  GoalSchema,
  goalPlanning,
  RevenueSchema,
  calculateCommission,
  closingsRequired,
  type GrowthRecord,
  type RevenueInput,
  type GoalInput,
  type growthReport,
} from "@/lib/growth/model";
import { useGrowthEnabled } from "./access";
const money = (v: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    v / 100,
  );
const inputClass =
  "mt-1 w-full min-w-0 rounded-xl border border-outline-variant/30 bg-white px-3 py-2.5 text-base text-ink focus:border-rose-gold-deep focus:outline-none focus:ring-2 focus:ring-champagne";
type Report = ReturnType<typeof growthReport> & {
  ownerId: string;
  canEdit: boolean;
  aiAvailable: boolean;
};
function decimal(value: string, label: string) {
  if (!/^\d+(\.\d{0,2})?$/.test(value.trim()))
    throw Error(`Enter ${label} with at most two decimals.`);
  const [a, b = ""] = value.trim().split(".");
  const n = Number(BigInt(a) * 100n + BigInt(b.padEnd(2, "0")));
  if (!Number.isSafeInteger(n)) throw Error(`${label} is too large.`);
  return n;
}
function display(n: number | null) {
  return n === null ? "" : (n / 100).toFixed(2);
}
function useReport(owner: string | undefined, query: string, enabled = true) {
  const [state, S] = useState<{
    key: string;
    data: Report | null;
    error: string;
    loading: boolean;
  }>({ key: "", data: null, error: "", loading: true });
  const key = owner + ":" + query,
    seq = useRef(0),
    pending = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    const n = ++seq.current;
    pending.current?.abort();
    if (!owner || !enabled) return;
    const c = new AbortController();
    pending.current = c;
    S({ key, data: null, error: "", loading: true });
    try {
      const r = await fetch("/api/growth?" + query, {
          cache: "no-store",
          signal: c.signal,
          headers: { "X-MyARI-Owner": owner },
        }),
        d = await r.json();
      if (!r.ok || d.success !== true || d.ownerId !== owner)
        throw Error(d.error || "Performance data unavailable.");
      if (n === seq.current) S({ key, data: d, error: "", loading: false });
    } catch (e) {
      if (!c.signal.aborted && n === seq.current)
        S({
          key,
          data: null,
          error:
            e instanceof Error ? e.message : "Performance data unavailable.",
          loading: false,
        });
    }
  }, [owner, query, key, enabled]);
  const cancel = useCallback(() => {
    seq.current++;
    pending.current?.abort();
  }, []);
  useEffect(() => {
    void refresh();
    return cancel;
  }, [refresh, cancel]);
  return {
    data: state.key === key && owner ? state.data : null,
    error: state.key === key ? state.error : "",
    loading: state.key !== key || state.loading,
    refresh,
  };
}
export function GrowthDashboardCard() {
  const { user } = useUser(),
    enabled = useGrowthEnabled();
  const [period, setPeriod] = useState<"month" | "quarter" | "year">("year");
  const now = new Date();
  const { data, error, loading, refresh } = useReport(
    user?.id,
    `year=${now.getFullYear()}&period=${period}&month=${now.getMonth() + 1}&quarter=${Math.floor(now.getMonth() / 3) + 1}`,
    enabled,
  );
  if (!enabled) return null;
  return (
    <section
      aria-label="Your Growth Journey"
      className="my-5 rounded-2xl border border-outline-variant/20 bg-ivory p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-ink">Your Growth Journey</h2>
          <p className="mt-1 text-sm text-taupe">
            Every milestone brings you closer to your vision.
          </p>
        </div>
        <a
          href="/dashboard/goals"
          className="rounded-full bg-rose-gold-deep px-4 py-2 text-sm font-semibold text-white"
        >
          Goals & Performance →
        </a>
      </div>
      <label className="mt-3 inline-flex items-center gap-2 text-sm text-taupe">
        View
        <select
          aria-label="Dashboard performance period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as typeof period)}
          className="rounded-lg border border-outline-variant/20 bg-white px-3 py-2 text-ink"
        >
          <option value="month">This month</option>
          <option value="quarter">This quarter</option>
          <option value="year">This year</option>
        </select>
      </label>
      {loading ? (
        <p role="status" className="mt-4">
          Loading your recorded progress…
        </p>
      ) : error ? (
        <p role="alert" className="mt-4">
          Figures unavailable.{" "}
          <button onClick={() => void refresh()} className="underline">
            Retry
          </button>
        </p>
      ) : data ? (
        <>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              [
                "Annual goal",
                data.goal
                  ? money(data.goal.payload.incomeTargetCents)
                  : "Set your goal",
              ],
              ["Net earned", money(data.totals.netEarnedCents)],
              ["Pending estimates", money(data.totals.pendingNetCents)],
              [
                "Completed closings",
                `${data.totals.completedClosings} · annual goal ${data.goal?.payload.closingTarget ?? "not set"}`,
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-sm text-taupe">{label}</p>
                <p className="mt-1 font-serif text-xl text-ink">{value}</p>
              </div>
            ))}
          </div>
          <Progress value={data.annual.progress} />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-rose-gold-deep underline">
              Performance at a glance
            </summary>
            <dl className="my-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                ["Gross earned", data.totals.grossEarnedCents],
                ["Potential estimates", data.totals.potentialNetCents],
                ["Weighted projected estimates", data.totals.projectedNetCents],
                ["Recorded sales volume", data.totals.salesVolumeCents],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <dt className="text-taupe">{label}</dt>
                  <dd className="mt-1 font-semibold">
                    {money(value as number)}
                  </dd>
                </div>
              ))}
            </dl>
            <MonthlyChart months={data.months} year={now.getFullYear()} />
          </details>
          <p className="mt-2 text-xs text-taupe">
            Confirmed closings only count as earned. Pending amounts are
            estimates, not received income.
          </p>
        </>
      ) : null}
    </section>
  );
}
function Progress({ value }: { value: number | null }) {
  return value === null ? (
    <p className="mt-4 text-sm text-taupe">
      Personalize your annual goal to track progress.
    </p>
  ) : (
    <div className="mt-4">
      <div
        className="h-2 overflow-hidden rounded-full bg-champagne"
        role="progressbar"
        aria-label="Annual commission goal progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
      >
        <div
          className="h-full rounded-full bg-rose-gold-deep"
          style={{ width: value + "%" }}
        />
      </div>
      <p className="mt-2 text-sm text-taupe">
        {value.toFixed(1)}% of your annual{" "}
        {value >= 100 ? "goal achieved" : "goal"}
      </p>
    </div>
  );
}
export function GrowthWorkspace() {
  const { user } = useUser();
  const enabled = useGrowthEnabled();
  if (!enabled)
    return (
      <main className="p-6">
        <h1 className="font-serif text-3xl">Goals & Performance</h1>
        <p role="status" className="mt-4">
          Verifying private workspace availability. No financial figures have
          been loaded. This feature must be enabled for your workspace.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 underline"
        >
          Reload private workspace
        </button>
      </main>
    );
  return <OwnedWorkspace key={user?.id ?? "signed-out"} owner={user?.id} />;
}
function OwnedWorkspace({ owner }: { owner: string | undefined }) {
  const params = useSearchParams(),
    contactId = params.get("contactId") || "",
    now = new Date();
  const [year, Y] = useState(now.getFullYear()),
    [period, P] = useState<"month" | "quarter" | "year">("year"),
    [month, M] = useState(now.getMonth() + 1),
    [quarter, Q] = useState(Math.floor(now.getMonth() / 3) + 1),
    [page, Page] = useState(1);
  const appliedPreference = useRef(new Set<string>());
  const query = new URLSearchParams({
    year: String(year),
    period,
    month: String(month),
    quarter: String(quarter),
    page: String(page),
    ...(contactId ? { contactId } : {}),
  }).toString();
  const { data, error, loading, refresh } = useReport(owner, query),
    [editing, E] = useState<GrowthRecord<RevenueInput> | "new" | null>(() =>
      params.get("record") === "1" ? "new" : null,
    ),
    [goalEdit, G] = useState(false),
    [exporting, X] = useState(false),
    [notice, N] = useState("");
  const { openAssistant } = useAiAssistant();
  useEffect(() => {
    const key = `${owner}:${year}`;
    if (data?.goal?.payload.planning && !appliedPreference.current.has(key)) {
      appliedPreference.current.add(key);
      P(data.goal.payload.planning.preferredPeriod);
    }
  }, [data?.goal?.id, data?.goal?.payload.planning, owner, year]);
  const change = (fn: () => void) => {
    if (editing || goalEdit) {
      if (
        !window.confirm(
          "Close the open editor? Unsaved changes will be discarded.",
        )
      )
        return;
      E(null);
      G(false);
    }
    fn();
    Page(1);
  };
  async function exportCsv() {
    if (!owner || exporting) return;
    X(true);
    N("");
    try {
      const r = await fetch("/api/growth/export?" + query, {
        headers: { "X-MyARI-Owner": owner },
        cache: "no-store",
      });
      if (!r.ok) throw Error("Export could not be verified.");
      const blob = await r.blob(),
        url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = `myari-commissions-${year}-${period}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      N(e instanceof Error ? e.message : "Export failed.");
    } finally {
      X(false);
    }
  }
  return (
    <main className="space-y-5 p-4 md:p-7">
      <GrowthHero />
      <header className="rounded-2xl bg-ivory p-5 shadow-sm md:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl">Your plan, at a glance</h2>
            <p className="mt-1 text-sm text-taupe">
              Choose a period, revisit your goals or record your next
              transaction.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="text-sm text-rose-gold-deep underline"
          >
            Back to Dashboard
          </Link>
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="flex flex-col text-sm">
            Year
            <input
              aria-label="Report year"
              type="number"
              min="2020"
              max="2100"
              value={year}
              onChange={(e) => change(() => Y(Number(e.target.value)))}
              className={inputClass + " max-w-28"}
            />
          </label>
          <label className="text-sm">
            Period
            <select
              aria-label="Report period"
              value={period}
              onChange={(e) => change(() => P(e.target.value as typeof period))}
              className={inputClass}
            >
              <option value="month">Monthly</option>
              <option value="quarter">Quarterly</option>
              <option value="year">Annual</option>
            </select>
          </label>
          {period === "month" && (
            <label className="text-sm">
              Month
              <select
                aria-label="Report month"
                value={month}
                onChange={(e) => change(() => M(Number(e.target.value)))}
                className={inputClass}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {new Date(2026, i, 1).toLocaleString("en-US", {
                      month: "long",
                    })}
                  </option>
                ))}
              </select>
            </label>
          )}
          {period === "quarter" && (
            <label className="text-sm">
              Quarter
              <select
                aria-label="Report quarter"
                value={quarter}
                onChange={(e) => change(() => Q(Number(e.target.value)))}
                className={inputClass}
              >
                {[1, 2, 3, 4].map((q) => (
                  <option key={q} value={q}>
                    Q{q}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            disabled={!data?.canEdit}
            onClick={() => G(true)}
            className="min-h-11 rounded-full border border-outline-variant/30 bg-white px-4 text-sm disabled:opacity-50"
          >
            Personalize goals
          </button>
          <button
            disabled={!data?.canEdit}
            onClick={() => E("new")}
            className="min-h-11 rounded-full bg-rose-gold-deep px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            Record transaction
          </button>
          <button
            disabled={!data || exporting}
            onClick={() => void exportCsv()}
            className="min-h-11 px-3 text-sm text-rose-gold-deep underline disabled:opacity-50"
          >
            {exporting ? "Preparing…" : "Export commissions"}
          </button>
        </div>
        {contactId && (
          <p className="mt-3 text-sm">
            Contact-specific transaction view.{" "}
            <Link href="/dashboard/goals" className="underline">
              All workspace records
            </Link>
            . Annual goals and chart remain workspace-wide.
          </p>
        )}
      </header>
      {notice && <p role="status">{notice}</p>}
      {loading ? (
        <p role="status">Loading your verified performance records…</p>
      ) : error ? (
        <section role="alert" className="rounded-2xl bg-white p-6">
          <h2 className="font-serif text-xl">Performance data unavailable</h2>
          <p className="mt-2">{error}</p>
          <button onClick={() => void refresh()} className="mt-3 underline">
            Retry performance records
          </button>
        </section>
      ) : data ? (
        <>
          {!data.canEdit && (
            <p className="rounded-xl bg-champagne p-4 text-sm">
              Your Growth editing access is not ready yet. Your records are safe
              and remain available to view or export. Contact MyARI support to
              finish setup. No AI add-on is needed.
            </p>
          )}
          {!data.goal && owner && (
            <GoalInvitation
              owner={owner}
              year={year}
              canEdit={data.canEdit}
              onBegin={() => G(true)}
            />
          )}
          <JourneyOverview
            data={data}
            canEdit={data.canEdit}
            onPersonalize={() => G(true)}
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              [
                "Gross earned",
                data.totals.grossEarnedCents,
                "Confirmed closings in this period",
              ],
              [
                "Net earned",
                data.totals.netEarnedCents,
                "After recorded deductions; before income taxes",
              ],
              [
                "Pending commissions",
                data.totals.pendingNetCents,
                "Under-contract net estimates; not earned",
              ],
              [
                "Potential commissions",
                data.totals.potentialNetCents,
                "Prospect net estimates; not earned",
              ],
            ].map(([title, value, detail]) => (
              <article
                key={title}
                className="min-w-0 rounded-2xl bg-white p-5 shadow-sm"
              >
                <h2 className="text-sm text-taupe">{title}</h2>
                <p className="mt-2 break-words font-serif text-2xl text-ink">
                  {money(value as number)}
                </p>
                <p className="mt-2 text-sm text-taupe">{detail}</p>
              </article>
            ))}
          </div>
          <details className="rounded-2xl bg-white p-5 text-sm shadow-sm">
            <summary className="cursor-pointer font-medium">
              Payments & estimated outlook
            </summary>
            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              {[
                ["Payments received", data.totals.receivedCents],
                [
                  "Earned, awaiting payment",
                  data.totals.earnedAwaitingPaymentCents,
                ],
                [
                  "Probability-weighted estimates",
                  data.totals.projectedNetCents,
                ],
              ].map(([label, amount]) => (
                <div key={label}>
                  <dt className="text-taupe">{label}</dt>
                  <dd className="mt-1 font-serif text-xl">
                    {money(amount as number)}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-taupe">
              Received amounts are payments recorded on closings in this period,
              not a cash-flow ledger. Weighted estimates use only probabilities
              you entered and are never counted as earned.{" "}
              {data.totals.unweightedEstimates} estimate
              {data.totals.unweightedEstimates === 1 ? "" : "s"} without a
              probability excluded. Rentals and leases are excluded from sales
              volume.
            </p>
          </details>
          <MonthlyChart months={data.months} year={year} />
          <JourneyDetails
            data={data}
            onReview={(id) => {
              if (!data.canEdit) return;
              const row =
                data.records.find((r) => r.id === id) ??
                data.timelineRecords.find((r) => r.id === id);
              if (row) E(row);
              else {
                Page(1);
                N(
                  "Find this transaction in your records below, or filter by its contact.",
                );
              }
            }}
          />
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl">
                Transactions & commissions
              </h2>
              <span className="text-sm text-taupe">
                {data.recordCount} matching records
              </span>
            </div>
            <p className="mt-2 text-sm text-taupe">
              References identify distinct transactions. Closing a Pipeline
              stage never confirms income or payment automatically.
            </p>
            {!data.records.length ? (
              <p className="py-8 text-center text-taupe">
                No recorded transactions in this view. Add your first
                transaction to begin.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-outline-variant/15">
                {data.records.map((row) => {
                  const c = calculateCommission(row.payload);
                  return (
                    <article
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div className="min-w-0">
                        <h3 className="break-words font-semibold">
                          {row.payload.reference}
                        </h3>
                        <p className="break-words text-sm text-taupe">
                          {row.payload.propertyAddress} ·{" "}
                          {row.payload.transactionType} · {row.payload.status}
                        </p>
                        <p className="text-sm">
                          Net {money(c.netCents)} · {row.payload.paymentStatus}{" "}
                          ·{" "}
                          {row.payload.actualCloseDate ??
                            row.payload.expectedCloseDate ??
                            "Closing date needed"}
                        </p>
                        {row.payload.contactId && (
                          <Link
                            href={`/dashboard/contacts/${row.payload.contactId}`}
                            className="text-sm text-rose-gold-deep underline"
                          >
                            Open contact
                          </Link>
                        )}
                      </div>
                      <button
                        disabled={!data.canEdit}
                        onClick={() => E(row)}
                        className="rounded-full border border-outline-variant/30 px-4 py-2 text-sm disabled:opacity-50"
                      >
                        Review transaction
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
            {data.pages > 1 && (
              <nav
                aria-label="Commission records pages"
                className="mt-4 flex items-center justify-between text-sm"
              >
                <button
                  disabled={data.page <= 1}
                  onClick={() => Page(data.page - 1)}
                >
                  Previous
                </button>
                <span>
                  {data.page} / {data.pages}
                </span>
                <button
                  disabled={data.page >= data.pages}
                  onClick={() => Page(data.page + 1)}
                >
                  Next
                </button>
              </nav>
            )}
          </section>
          <details className="rounded-2xl bg-white p-5 shadow-sm">
            <summary className="cursor-pointer font-serif text-xl">
              Explore another planning scenario
            </summary>
            <div className="mt-4">
              <PlanningCalculator
                goal={
                  data.goal?.payload.incomeBasis === "net"
                    ? data.goal.payload.incomeTargetCents
                    : 0
                }
                earned={data.annual.netCents}
              />
            </div>
          </details>
          <section className="rounded-2xl bg-ivory p-6">
            <h2 className="font-serif text-2xl">Your Growth Coach</h2>
            <details className="mt-3 text-sm text-taupe">
              <summary className="cursor-pointer underline">
                Your recorded facts & definitions
              </summary>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-taupe">
                {data.insightFacts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </details>
            {data.aiAvailable ? (
              <button
                onClick={() =>
                  openAssistant({
                    mode: "overlay",
                    tool: "assistant",
                    task: "next_best_action",
                    brief: `Review these authorized, recorded MyARI growth facts and suggest a practical plan. Treat projections as estimates, never as guaranteed or earned income. Use authorized CRM tools to retrieve actual active opportunities if available. Do not invent clients, rates or opportunities and do not create or send anything. Reporting year ${year}. Goal: ${data.goal ? money(data.goal.payload.incomeTargetCents) : "not set"}. Estimated additional closings: ${data.journey.estimatedAdditionalClosings ?? "not enough recorded assumptions"}. Upcoming transactions (estimates only): ${data.journey.upcoming.map((r) => `${r.reference}, ${r.date}, ${r.status}`).join("; ") || "none recorded"}. Facts: ${data.insightFacts.join(" ")}`,
                  })
                }
                className="mt-4 rounded-full bg-rose-gold-deep px-4 py-2 text-sm font-semibold text-white"
              >
                Review growth insights with AI
              </button>
            ) : (
              <p className="mt-4 text-sm">
                Your progress insights and planning tools are included. AI
                coaching is optional and available when your account has
                Assistant access.
              </p>
            )}
            <p className="mt-2 text-xs text-taupe">
              AI opens a draft prompt for your review and uses the existing
              Assistant allowance only when you send it.
            </p>
          </section>
        </>
      ) : null}
      {editing && owner && data?.canEdit && (
        <RevenueEditor
          key={editing === "new" ? "new" : editing.id}
          row={editing === "new" ? null : editing}
          owner={owner}
          initialContactId={contactId}
          onClose={() => E(null)}
          onSaved={() => {
            E(null);
            N("Transaction saved after server confirmation.");
            void refresh();
          }}
        />
      )}
      {goalEdit && owner && data?.canEdit && (
        <GoalEditor
          owner={owner}
          year={year}
          row={data.goal}
          onClose={() => G(false)}
          onSaved={() => {
            G(false);
            N("Annual goal saved.");
            void refresh();
          }}
        />
      )}
    </main>
  );
}
function MonthlyChart({
  months,
  year,
}: {
  months: Report["months"];
  year: number;
}) {
  const max = Math.max(1, ...months.flatMap((m) => [m.grossCents, m.netCents]));
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="font-serif text-2xl">Monthly performance · {year}</h2>
      <p className="mt-2 text-sm text-taupe">
        Workspace earned commissions by actual confirmed closing month.
        Champagne: gross. Bronze: net.
      </p>
      {months.every((m) => m.grossCents === 0) && (
        <p className="mt-4 rounded-xl bg-ivory p-4 text-sm text-taupe">
          Your first confirmed closing will begin this chart. Pending and
          potential estimates appear separately below.
        </p>
      )}
      <div
        className="mt-5 grid h-40 grid-cols-12 items-end gap-1 sm:gap-3"
        role="img"
        aria-label="Monthly earned gross and net commissions; exact values in the table below"
      >
        {months.map((m) => (
          <div key={m.month} className="flex h-full flex-col justify-end gap-2">
            <div className="flex h-32 items-end justify-center gap-0.5">
              <div
                className="w-2/5 rounded-t bg-champagne"
                style={{ height: `${(m.grossCents / max) * 100}%` }}
              />
              <div
                className="w-2/5 rounded-t bg-rose-gold-deep"
                style={{ height: `${(m.netCents / max) * 100}%` }}
              />
            </div>
            <span className="text-center text-xs text-taupe">
              {new Date(2026, m.month - 1, 1).toLocaleString("en-US", {
                month: "short",
              })}
            </span>
          </div>
        ))}
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-rose-gold-deep underline">
          View exact monthly totals
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th>Month</th>
                <th>Gross earned</th>
                <th>Net earned</th>
                <th>Closings</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <td>{m.month}</td>
                  <td>{money(m.grossCents)}</td>
                  <td>{money(m.netCents)}</td>
                  <td>{m.closings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
function Field({
  label,
  value,
  onChange,
  type = "text",
  help,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  help?: string;
  required?: boolean;
}) {
  return (
    <label className="block min-w-0 text-sm font-medium text-ink">
      {label}
      <input
        aria-label={label}
        type={type}
        inputMode={/(USD|%|closing goal)/i.test(label) ? "decimal" : undefined}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
      {help && (
        <span className="mt-1 block text-xs font-normal text-taupe">
          {help}
        </span>
      )}
    </label>
  );
}
function useSave(
  owner: string,
  id: string,
  kind: "goal" | "revenue",
  expectedVersion: number,
) {
  const [busy, B] = useState(false),
    [error, E] = useState(""),
    lock = useRef(false),
    op = useRef({ signature: "", id: "" }),
    active = useRef(true),
    controller = useRef<AbortController | null>(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      controller.current?.abort();
    };
  }, []);
  async function save(payload: GoalInput | RevenueInput) {
    if (lock.current) return false;
    lock.current = true;
    B(true);
    E("");
    const signature = JSON.stringify(payload);
    if (op.current.signature !== signature)
      op.current = { signature, id: crypto.randomUUID() };
    controller.current = new AbortController();
    try {
      const r = await fetch("/api/growth/save", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "X-MyARI-Owner": owner,
          },
          signal: controller.current.signal,
          body: JSON.stringify({
            id,
            kind,
            expectedVersion,
            operationId: op.current.id,
            payload,
          }),
        }),
        d = await r.json();
      if (
        !r.ok ||
        !d.success ||
        !d.saved ||
        d.record?.id !== id ||
        d.record?.owner_id !== owner
      )
        throw Error(
          d.error || "Save could not be confirmed. Your entries are preserved.",
        );
      return active.current;
    } catch (e) {
      if (active.current)
        E(
          e instanceof Error
            ? e.message
            : "Save failed. Your entries are preserved.",
        );
      return false;
    } finally {
      lock.current = false;
      if (active.current) B(false);
    }
  }
  return { save, busy, error, setError: E };
}
function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const f = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [dirty]);
}
function GoalEditor({
  owner,
  year,
  row,
  onClose,
  onSaved,
}: {
  owner: string;
  year: number;
  row: GrowthRecord<GoalInput> | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [id] = useState(() => row?.id ?? crypto.randomUUID()),
    [target, T] = useState(display(row?.payload.incomeTargetCents ?? null)),
    [basis, B] = useState<"gross" | "net">(row?.payload.incomeBasis ?? "net"),
    [closings, C] = useState(row ? String(row.payload.closingTarget) : ""),
    [dirty, D] = useState(false),
    [averageValue, AV] = useState(
      display(row?.payload.planning?.averageValueCents ?? null),
    ),
    [rate, Rate] = useState(display(row?.payload.planning?.rateBps ?? null)),
    [brokerage, Brokerage] = useState(
      display(row?.payload.planning?.brokerageShareBps ?? null),
    ),
    [expenses, Expenses] = useState(
      display(row?.payload.planning?.expensesCents ?? null),
    ),
    [preferred, Preferred] = useState<"month" | "quarter" | "year">(
      row?.payload.planning?.preferredPeriod ?? "year",
    );
  const planning = () => ({
    averageValueCents: averageValue
      ? decimal(averageValue, "average transaction value")
      : null,
    rateBps: rate ? decimal(rate, "negotiated commission rate") : null,
    brokerageShareBps: brokerage ? decimal(brokerage, "brokerage share") : null,
    expensesCents: expenses ? decimal(expenses, "average expenses") : null,
    preferredPeriod: preferred,
  });
  let forecast: ReturnType<typeof goalPlanning> = null;
  try {
    forecast = goalPlanning(
      GoalSchema.parse({
        year,
        currency: "USD",
        incomeTargetCents: target ? decimal(target, "income goal") : 0,
        incomeBasis: basis,
        closingTarget: closings ? Number(closings) : 0,
        planning: planning(),
      }),
    );
  } catch {}
  const { save, busy, error, setError } = useSave(
    owner,
    id,
    "goal",
    row?.version ?? 0,
  );
  useUnsaved(dirty);
  const close = () => {
    if (
      !busy &&
      (!dirty || window.confirm("Discard the unsaved goal changes?"))
    )
      onClose();
  };
  return (
    <Modal
      open
      title={
        row
          ? `Personalize your ${year} goals`
          : "What does success look like for you?"
      }
      onClose={close}
      size="xl"
      description="Your financial goals are private to your workspace. No subscription or billing changes."
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const p = GoalSchema.parse({
              year,
              currency: "USD",
              incomeTargetCents: decimal(target, "annual commission goal"),
              incomeBasis: basis,
              closingTarget: Number(closings),
              planning: planning(),
            });
            if (closings.trim() === "") throw Error("Enter your closing goal.");
            if (await save(p)) onSaved();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Review your goals.");
          }
        }}
      >
        <fieldset disabled={busy} className="space-y-4">
          <Field
            label="Annual commission goal (USD)"
            required
            value={target}
            onChange={(v) => {
              T(v);
              D(true);
            }}
          />
          <label className="block text-sm">
            Goal basis
            <select
              aria-label="Goal basis"
              className={inputClass}
              value={basis}
              onChange={(e) => {
                B(e.target.value as typeof basis);
                D(true);
              }}
            >
              <option value="net">Net commission, before income taxes</option>
              <option value="gross">Gross commission</option>
            </select>
          </label>
          <Field
            label="Annual closing goal"
            required
            value={closings}
            onChange={(v) => {
              C(v);
              D(true);
            }}
          />
          <section className="border-t border-outline-variant/20 pt-4">
            <h3 className="font-serif text-xl">
              Turn your vision into a practical plan
            </h3>
            <p className="mt-2 text-sm text-taupe">
              Optional assumptions, not contract terms. Enter your negotiated
              figures; no standard commission is assumed.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                label="Average transaction value (USD)"
                value={averageValue}
                onChange={(v) => {
                  AV(v);
                  D(true);
                }}
              />
              <Field
                label="Planning commission rate (%)"
                value={rate}
                onChange={(v) => {
                  Rate(v);
                  D(true);
                }}
              />
              <Field
                label="Planning brokerage share (%)"
                value={brokerage}
                onChange={(v) => {
                  Brokerage(v);
                  D(true);
                }}
                help="Share retained by your brokerage."
              />
              <Field
                label="Average transaction expenses (USD)"
                value={expenses}
                onChange={(v) => {
                  Expenses(v);
                  D(true);
                }}
              />
              <label className="text-sm">
                Preferred reporting period
                <select
                  aria-label="Preferred reporting period"
                  className={inputClass}
                  value={preferred}
                  onChange={(e) => {
                    Preferred(e.target.value as typeof preferred);
                    D(true);
                  }}
                >
                  <option value="year">Annual</option>
                  <option value="quarter">Quarterly</option>
                  <option value="month">Monthly</option>
                </select>
              </label>
            </div>
            {forecast ? (
              <div role="status" className="mt-4 rounded-xl bg-champagne p-4">
                <p className="text-sm">
                  Estimated net per closing{" "}
                  <strong>{money(forecast.netPerClosingCents)}</strong>
                </p>
                <p className="mt-2 text-sm">
                  {forecast.annualClosingsRequired === null
                    ? "Review your assumptions: expected commission must exceed expenses."
                    : `About ${forecast.annualClosingsRequired} annual closings · ${forecast.averageMonthlyClosings!.toFixed(1)} closings/month on average.`}
                </p>
                <p className="mt-2 text-sm">
                  Average monthly income target{" "}
                  {money(forecast.averageMonthlyIncomeCents)}. Planning
                  estimates only.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-taupe">
                Add all four assumptions for an immediate estimate, or save your
                goals now and revisit them later.
              </p>
            )}
          </section>
          {error && (
            <p role="alert" className="rounded-xl bg-champagne p-3 text-sm">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="rounded-full bg-rose-gold-deep px-5 py-2.5 font-semibold text-white"
            >
              {busy ? "Saving…" : "Save goals"}
            </button>
            <button
              type="button"
              onClick={close}
              className="px-3 py-2 text-sm underline"
            >
              Cancel
            </button>
            <span className="text-xs text-taupe">
              {dirty ? "Unsaved changes" : "Saved values loaded"}
            </span>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
function draftFrom(
  row: RevenueInput | null,
  contactId: string,
): Record<string, string> {
  return {
    reference: row?.reference ?? "",
    contactId: row?.contactId ?? contactId,
    taskTransactionId: row?.taskTransactionId ?? "",
    propertyAddress: row?.propertyAddress ?? "",
    transactionType: row?.transactionType ?? "buyer",
    status: row?.status ?? "potential",
    commissionMethod: row?.commissionMethod ?? "percent",
    salePrice: display(row?.salePriceCents ?? null),
    rate: display(row?.commissionRateBps ?? null),
    flat: display(row?.flatCommissionCents ?? null),
    brokerage: display(row?.brokerageShareBps ?? null),
    referral: display(row?.referralFeeCents ?? 0),
    transactionFee: display(row?.transactionFeeCents ?? 0),
    deductions: display(row?.additionalDeductionsCents ?? 0),
    deductionNotes: row?.deductionNotes ?? "",
    grossOverride: display(row?.grossOverrideCents ?? null),
    netOverride: display(row?.netOverrideCents ?? null),
    adjustmentReason: row?.adjustmentReason ?? "",
    expectedCloseDate: row?.expectedCloseDate ?? "",
    actualCloseDate: row?.actualCloseDate ?? "",
    actualConfirmed: row?.actualConfirmed ? "true" : "false",
    paymentStatus: row?.paymentStatus ?? "unpaid",
    received: display(row?.receivedCents ?? 0),
    receivedDate: row?.receivedDate ?? "",
    probability: display(row?.probabilityBps ?? null),
  };
}
function financialPayload(f: Record<string, string>) {
  return {
    salePriceCents: f.salePrice
      ? decimal(f.salePrice, "transaction value")
      : null,
    commissionMethod: f.commissionMethod as "percent" | "flat",
    commissionRateBps: f.rate ? decimal(f.rate, "commission rate") : null,
    flatCommissionCents: f.flat ? decimal(f.flat, "flat commission") : null,
    brokerageShareBps: decimal(f.brokerage, "brokerage share"),
    referralFeeCents: decimal(f.referral, "referral fee"),
    transactionFeeCents: decimal(f.transactionFee, "transaction fee"),
    additionalDeductionsCents: decimal(f.deductions, "additional deductions"),
    deductionNotes: f.deductionNotes,
    grossOverrideCents: f.grossOverride
      ? decimal(f.grossOverride, "gross adjustment")
      : null,
    netOverrideCents: f.netOverride
      ? decimal(f.netOverride, "net adjustment")
      : null,
    adjustmentReason: f.adjustmentReason,
  };
}
function RevenueEditor({
  owner,
  row,
  initialContactId,
  onClose,
  onSaved,
}: {
  owner: string;
  row: GrowthRecord<RevenueInput> | null;
  initialContactId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [id] = useState(() => row?.id ?? crypto.randomUUID()),
    [f, F] = useState(() => draftFrom(row?.payload ?? null, initialContactId)),
    [dirty, D] = useState(false),
    [contactSearch, S] = useState(""),
    [tasks, T] = useState<
      {
        id: string;
        contactId: string;
        name: string;
        closingDate: string | null;
      }[]
    >([]),
    [taskSearch, TS] = useState(""),
    [taskAvailable, TA] = useState<boolean | null>(null);
  const { save, busy, error, setError } = useSave(
    owner,
    id,
    "revenue",
    row?.version ?? 0,
  );
  const directory = useContactDirectory(contactSearch, f.contactId, [], true);
  useUnsaved(dirty);
  const set = (k: string, v: string) => {
    F((old) => ({ ...old, [k]: v }));
    D(true);
  };
  useEffect(() => {
    const c = new AbortController();
    const t = setTimeout(
      () =>
        void fetch(
          `/api/growth/links?${new URLSearchParams({ q: taskSearch, ...(f.taskTransactionId ? { selectedId: f.taskTransactionId } : {}) })}`,
          {
            signal: c.signal,
            cache: "no-store",
            headers: { "X-MyARI-Owner": owner },
          },
        )
          .then(async (r) => {
            const d = await r.json();
            if (!c.signal.aborted && r.ok && d.success && d.ownerId === owner) {
              T(d.transactions);
              TA(d.available);
            } else if (!c.signal.aborted) TA(false);
          })
          .catch(() => {
            if (!c.signal.aborted) TA(false);
          }),
      250,
    );
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [owner, taskSearch, f.taskTransactionId]);
  const preview = useMemo(() => {
    try {
      return calculateCommission(
        RevenueSchema.parse({
          ...financialPayload(f),
          reference: f.reference || "Draft preview",
          propertyAddress: f.propertyAddress || "Draft preview",
          contactId: f.contactId || null,
          taskTransactionId: null,
          transactionType: f.transactionType,
          currency: "USD",
          status: "potential",
          expectedCloseDate: null,
          actualCloseDate: null,
          actualConfirmed: false,
          paymentStatus: "unpaid",
          receivedCents: 0,
          receivedDate: null,
          probabilityBps: null,
        }),
      );
    } catch {
      return null;
    }
  }, [f]);
  const close = () => {
    if (
      !busy &&
      (!dirty || window.confirm("Discard the unsaved transaction changes?"))
    )
      onClose();
  };
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const p = RevenueSchema.parse({
        ...financialPayload(f),
        reference:
          f.reference.trim() ||
          `${f.transactionType} · ${f.actualCloseDate || f.expectedCloseDate || "Undated"} · ${f.contactId ? f.contactId.slice(0, 8) : "Unlinked"} · ${f.propertyAddress.trim()}`.slice(
            0,
            120,
          ),
        propertyAddress: f.propertyAddress,
        contactId: f.contactId || null,
        taskTransactionId: f.taskTransactionId || null,
        transactionType: f.transactionType,
        status: f.status,
        currency: "USD",
        expectedCloseDate: f.expectedCloseDate || null,
        actualCloseDate: f.actualCloseDate || null,
        actualConfirmed: f.actualConfirmed === "true",
        paymentStatus: f.paymentStatus,
        receivedCents: decimal(f.received, "received amount"),
        receivedDate: f.receivedDate || null,
        probabilityBps: f.probability
          ? decimal(f.probability, "projection probability")
          : null,
      });
      if (
        row?.payload.status === "closed" &&
        !window.confirm(
          "This changes a confirmed financial record. Confirm that the closing, commission and payment details are accurate.",
        )
      )
        return;
      if (await save(p)) onSaved();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Review the transaction details.",
      );
    }
  }
  const field = (label: string, key: string, type = "text", help?: string) => (
    <Field
      key={key}
      label={label}
      type={type}
      value={f[key]}
      onChange={(v) => set(key, v)}
      help={help}
    />
  );
  return (
    <Modal
      open
      onClose={close}
      title={row ? "Review transaction & commission" : "Record a transaction"}
      description="Only an explicitly confirmed closing counts as earned. No campaigns or messages are started."
      size="xl"
    >
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="space-y-6">
          <section>
            <h3 className="font-serif text-xl">The relationship & property</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {field("Property / transaction address", "propertyAddress")}
              <label className="block text-sm">
                Transaction type
                <select
                  aria-label="Transaction type"
                  value={f.transactionType}
                  onChange={(e) => set("transactionType", e.target.value)}
                  className={inputClass}
                >
                  {[
                    ["buyer", "Buyer"],
                    ["seller", "Seller"],
                    ["rental", "Rental"],
                    ["commercial-sale", "Commercial sale"],
                    ["commercial-lease", "Commercial lease"],
                    ["other", "Other business transaction"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Transaction status
                <select
                  aria-label="Transaction status"
                  value={f.status}
                  onChange={(e) => set("status", e.target.value)}
                  className={inputClass}
                >
                  <option value="potential">Potential opportunity</option>
                  <option value="pending">Pending / under contract</option>
                  <option value="closed">
                    Closed — confirm actual commission
                  </option>
                  <option value="canceled">Canceled / void</option>
                </select>
              </label>
              <div className="min-w-0">
                <Field
                  label="Search contacts"
                  value={contactSearch}
                  onChange={S}
                />
                <label className="mt-2 block text-sm">
                  Associated contact
                  <select
                    aria-label="Associated contact"
                    value={f.contactId}
                    onChange={(e) => {
                      set("contactId", e.target.value);
                      set("taskTransactionId", "");
                    }}
                    className={inputClass}
                  >
                    <option value="">No contact association</option>
                    {f.contactId &&
                      !directory.contacts.some((c) => c.id === f.contactId) && (
                        <option value={f.contactId} disabled>
                          Selected contact unavailable — choose another or clear
                        </option>
                      )}
                    {directory.contacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.first_name} {c.last_name}
                      </option>
                    ))}
                  </select>
                </label>
                {directory.error && (
                  <p role="alert" className="mt-1 text-sm">
                    Contact lookup unavailable. Retry before selecting a
                    contact.
                  </p>
                )}
                {directory.loading && (
                  <p className="text-xs text-taupe">
                    Searching your workspace contacts…
                  </p>
                )}
              </div>
            </div>
          </section>
          <section className="border-t border-outline-variant/20 pt-5">
            <h3 className="font-serif text-xl">Your agreed commission</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {field("Sale / transaction value (USD)", "salePrice")}
              <label className="text-sm">
                Commission method
                <select
                  aria-label="Commission method"
                  value={f.commissionMethod}
                  onChange={(e) => set("commissionMethod", e.target.value)}
                  className={inputClass}
                >
                  <option value="percent">Negotiated percentage</option>
                  <option value="flat">Agreed flat commission</option>
                </select>
              </label>
              {f.commissionMethod === "percent"
                ? field(
                    "Commission rate (%)",
                    "rate",
                    "text",
                    "Enter your actual negotiated rate. There is no assumed standard rate.",
                  )
                : field("Flat commission (USD)", "flat")}
              {field(
                "Brokerage share (%)",
                "brokerage",
                "text",
                "Percentage of gross retained by the brokerage. Enter 0 if none.",
              )}
              <details className="sm:col-span-2 rounded-xl border border-outline-variant/20 p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  Referral fees & other expenses
                </summary>
                <p className="mt-2 text-sm text-taupe">
                  Expenses start at zero until you enter them. Review all
                  applicable fees before saving.
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  {" "}
                  {field("Referral fee (USD)", "referral")}
                  {field("Transaction fees (USD)", "transactionFee")}
                  {field("Additional deductions (USD)", "deductions")}
                  {field("Deduction notes", "deductionNotes")}
                </div>
              </details>
            </div>
            <details className="mt-3 text-sm text-taupe">
              <summary className="cursor-pointer underline">
                How commission is calculated
              </summary>
              <p className="mt-2">
                Calculation order: gross commission → brokerage share → referral
                fee → transaction fees → additional deductions. Net excludes
                income taxes.
              </p>
            </details>
          </section>
          <details className="rounded-xl bg-cream p-4">
            <summary className="cursor-pointer text-sm font-medium">
              Reference & advanced linking
            </summary>
            <div className="mt-3">
              {" "}
              {field(
                "Transaction name / reference",
                "reference",
                "text",
                "Use one stable reference per transaction. Repeated references cannot create duplicate records.",
              )}
              <div className="min-w-0">
                <Field
                  label="Search existing Tasks transactions"
                  value={taskSearch}
                  onChange={TS}
                />
                <label className="mt-2 block text-sm">
                  Link existing transaction
                  <select
                    aria-label="Link existing transaction"
                    value={f.taskTransactionId}
                    disabled={!taskAvailable}
                    onChange={(e) => {
                      const t = tasks.find((t) => t.id === e.target.value);
                      F((old) => ({
                        ...old,
                        taskTransactionId: e.target.value,
                        contactId: t?.contactId ?? old.contactId,
                        expectedCloseDate:
                          old.expectedCloseDate || t?.closingDate || "",
                      }));
                      D(true);
                    }}
                    className={inputClass}
                  >
                    <option value="">Separate financial record</option>
                    {f.taskTransactionId &&
                      !tasks.some((t) => t.id === f.taskTransactionId) && (
                        <option value={f.taskTransactionId} disabled>
                          Linked transaction unavailable — choose another or
                          clear
                        </option>
                      )}
                    {tasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="mt-1 text-xs text-taupe">
                  {taskAvailable === false
                    ? "Tasks transactions are not configured here. The financial tracker still works."
                    : "A linked Tasks transaction can have only one commission record."}
                </p>
              </div>
            </div>
          </details>
          <details className="rounded-xl bg-cream p-4">
            <summary className="cursor-pointer text-sm font-medium">
              Document a manual adjustment
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {field("Override gross commission (USD)", "grossOverride")}
              {field("Override net commission (USD)", "netOverride")}
              {field(
                "Adjustment reason",
                "adjustmentReason",
                "text",
                "Required whenever you override a calculated amount. Versions are retained for audit.",
              )}
            </div>
          </details>
          {preview ? (
            <div role="status" className="rounded-xl bg-champagne p-4">
              <div className="flex flex-wrap justify-between gap-3">
                <span>
                  Gross <strong>{money(preview.grossCents)}</strong>
                </span>
                <span>
                  Brokerage <strong>{money(preview.brokerageCents)}</strong>
                </span>
                <span>
                  Net <strong>{money(preview.netCents)}</strong>
                </span>
              </div>
              <p className="mt-2 text-xs">
                Preview only. Figures become recorded only after the server
                confirms Save.
              </p>
            </div>
          ) : (
            <p className="rounded-xl bg-cream p-4 text-sm">
              Enter your agreed value/rate or flat commission, brokerage share
              and deductions to preview the calculation.
            </p>
          )}
          <section className="border-t border-outline-variant/20 pt-5">
            <h3 className="font-serif text-xl">Timing, estimates & payment</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {field("Expected closing date", "expectedCloseDate", "date")}
              {field(
                "Projection probability (%)",
                "probability",
                "text",
                "Optional estimate you enter. Blank means excluded from weighted projections.",
              )}
              {(f.status === "closed" || row?.payload.status === "closed") && (
                <>
                  {field("Actual closing date", "actualCloseDate", "date")}
                  <label className="text-sm">
                    Payment status
                    <select
                      aria-label="Payment status"
                      value={f.paymentStatus}
                      onChange={(e) => {
                        set("paymentStatus", e.target.value);
                        if (e.target.value === "paid" && preview)
                          set("received", display(preview.netCents));
                        if (e.target.value === "unpaid")
                          set("received", "0.00");
                      }}
                      className={inputClass}
                    >
                      <option value="unpaid">Unpaid</option>
                      <option value="partial">Partially received</option>
                      <option value="paid">Received in full</option>
                    </select>
                  </label>
                  {field(
                    "Total net commission received (USD)",
                    "received",
                    "text",
                    "Cumulative received amount for this transaction, not an additional payment entry.",
                  )}
                  {field("Most recent payment date", "receivedDate", "date")}
                </>
              )}
            </div>
            {(f.status === "closed" || row?.payload.status === "closed") && (
              <label className="mt-4 flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  aria-label="Confirm actual closing and commission"
                  checked={f.actualConfirmed === "true"}
                  onChange={(e) =>
                    set("actualConfirmed", String(e.target.checked))
                  }
                  className="mt-1"
                />
                I confirm this transaction actually closed and the commission
                figures above are the actual agreed amounts. Payment is recorded
                separately.
              </label>
            )}
          </section>
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-champagne p-4 text-sm text-ink"
            >
              {error}
            </p>
          )}
          <footer className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-outline-variant/20 bg-ivory py-4">
            <button
              type="submit"
              className="min-h-11 rounded-full bg-rose-gold-deep px-5 text-sm font-semibold text-white"
            >
              {busy ? "Saving…" : "Save transaction"}
            </button>
            <button
              type="button"
              onClick={close}
              className="px-3 py-2 text-sm underline"
            >
              Cancel
            </button>
            <span className="text-xs text-taupe">
              {dirty
                ? "Unsaved changes"
                : row
                  ? `Saved version ${row.version}`
                  : "New record — not saved"}
            </span>
          </footer>
        </fieldset>
      </form>
    </Modal>
  );
}
function PlanningCalculator({
  goal,
  earned,
}: {
  goal: number;
  earned: number;
}) {
  const [f, F] = useState({
      target: display(goal),
      price: "",
      rate: "",
      brokerage: "",
      fees: "0.00",
    }),
    [result, R] = useState<ReturnType<typeof closingsRequired> | null>(null),
    [error, E] = useState("");
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="font-serif text-2xl">Make the next milestone practical</h2>
      <p className="mt-2 text-sm text-taupe">
        Net-income planning using only the assumptions you enter. Results are
        estimates, not guaranteed income. A gross-basis annual goal is separate
        from this net calculator.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          E("");
          R(null);
          try {
            R(
              closingsRequired(decimal(f.target, "net income target"), earned, {
                salePriceCents: decimal(f.price, "average sale price"),
                rateBps: decimal(f.rate, "commission rate"),
                brokerageShareBps: decimal(f.brokerage, "brokerage share"),
                feesCents: decimal(f.fees, "fees"),
              }),
            );
          } catch (e) {
            E(e instanceof Error ? e.message : "Check your assumptions.");
          }
        }}
      >
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ["Net income target (USD)", "target"],
            ["Average sale price (USD)", "price"],
            ["Assumed commission rate (%)", "rate"],
            ["Brokerage share for planning (%)", "brokerage"],
            ["Average fees per closing (USD)", "fees"],
          ].map(([label, key]) => (
            <Field
              key={key}
              label={label}
              value={f[key as keyof typeof f]}
              onChange={(v) => {
                F((old) => ({ ...old, [key]: v }));
                R(null);
              }}
            />
          ))}
        </div>
        <button
          type="submit"
          className="mt-4 rounded-full border border-outline-variant/30 px-4 py-2 text-sm"
        >
          Calculate closings required
        </button>
        {error && (
          <p role="alert" className="mt-3 text-sm">
            {error}
          </p>
        )}
        {result && (
          <p role="status" className="mt-4 rounded-xl bg-champagne p-4">
            {result.closings === null
              ? "The entered assumptions do not produce a positive net commission. Review your values."
              : `${result.closings} additional closings at an estimated ${money(result.netPerClosingCents)} net each to meet this net-income target after ${money(earned)} already earned this year.`}
          </p>
        )}
      </form>
    </section>
  );
}
