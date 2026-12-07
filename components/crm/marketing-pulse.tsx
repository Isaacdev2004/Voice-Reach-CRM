"use client";

import Image from "next/image";
import { MarketingPulseLibrary } from "./marketing-pulse-library";
import Link from "next/link";
import { LuxuryCard } from "@/components/crm/luxury-card";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import {
  DASHBOARD_SECTION_CARD,
  DASHBOARD_SECTION_HEADER,
  DASHBOARD_SECTION_SUBTITLE,
  DASHBOARD_SECTION_TITLE,
} from "@/lib/dashboard/layout";
import { engagementDisplay } from "@/lib/dashboard/engagement-display";
import { getRotatingResourceArticle } from "@/lib/seo/resource-articles";
import { editorialEdition } from "@/lib/marketing/editorial/library";
import type { PulseStory } from "@/lib/marketing/pulse";
import { useEffect, useState, type ReactNode } from "react";

type PulseCard = {
  badge: "Trending" | "Performance" | "Insight";
  headline: string;
  body: string;
  href?: string;
  meta?: string;
};

function PulseBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex rounded-full bg-champagne/90 px-3 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-rose-gold-deep">
      {children}
    </span>
  );
}

function PulseTile({
  href,
  className,
  newTab,
  children,
}: {
  href?: string;
  className?: string;
  newTab?: boolean;
  children: ReactNode;
}) {
  const styles = cn(
    "dashboard-pulse-tile flex h-full min-h-[140px] flex-col rounded-xl border border-outline-variant/12 bg-ivory p-4 transition-[box-shadow,border-color] duration-200 hover:border-outline-variant/20 hover:shadow-[0_8px_24px_-12px_rgba(26,22,18,0.08)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-gold/40 motion-reduce:transition-none",
    className,
  );
  if (href) {
    if (newTab || href.startsWith("http")) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={cn("block", styles)}>
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={cn("block", styles)}>
        {children}
      </Link>
    );
  }
  return <div className={styles}>{children}</div>;
}

function DeliveryDonut({ percent }: { percent: number | null }) {
  const p = Math.min(100, Math.max(0, percent ?? 0));
  return (
    <div
      className="dashboard-delivery-ring relative h-[72px] w-[72px] shrink-0 rounded-full"
      style={{
        background: `conic-gradient(#b38c69 ${p * 3.6}deg, #e8e0d8 ${p * 3.6}deg)`,
      }}
      aria-hidden
    >
      <div className="absolute inset-[10px] flex flex-col items-center justify-center rounded-full bg-ivory">
        <span className="text-[20px] font-semibold tabular-nums text-ink">
          {percent !== null ? `${Math.round(p)}%` : "—"}
        </span>
      </div>
    </div>
  );
}

function parsePercentValue(raw: string | undefined): number | null {
  if (!raw) return null;
  if (!/^\d+(?:\.\d+)?\s*%$/.test(raw.trim())) return null;
  const n = Number(raw.replace(/%/g, "").trim());
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

export function MarketingPulse() {
  const [libraryOpen,setLibraryOpen]=useState(false);
  const [cards, setCards] = useState<PulseCard[]>([]);
  const [deliveryRate, setDeliveryRate] = useState<number | null>(null);
  const [rangeLabel, setRangeLabel] = useState("Last 30 days");
  const [responseLift, setResponseLift] = useState<ReturnType<typeof engagementDisplay>>(null);
  const [hasLiveAnalytics, setHasLiveAnalytics] = useState(false);

  const [stories, setStories] = useState<PulseStory[]>([]);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const edition = editorialEdition();
    const trend: PulseCard = { badge: "Trending", headline: edition.tip.title, body: edition.tip.body, href: undefined, meta: `MyARI · Evergreen education · ${edition.date}` };
    const article = getRotatingResourceArticle();

    void (async () => {
      let performance: PulseCard = {
        badge: "Performance",
        headline: "Delivery success rate",
        body: "Launch a campaign to start tracking delivery here.",
        href: "/dashboard/campaigns#campaign-builder",
        meta: "Create a campaign →",
      };
      let rate: number | null = null;

      try {
        const analyticsRes = await fetch("/api/analytics?range=30d", { signal: controller.signal });
        const analytics = (await analyticsRes.json().catch(() => ({}))) as {
          kpis?: { id?: string; label?: string; value?: string; change?: string }[];
          rangeLabel?: string;
          fromLiveData?: boolean;
        };

        if (!active) return;
        setRangeLabel(analytics.rangeLabel ?? "Last 30 days");
        setHasLiveAnalytics(Boolean(analytics.fromLiveData));

        const kpis = analytics.kpis ?? [];
        const deliveryKpi = kpis.find((k) => k.id === "delivery" || /delivery/i.test(k.label ?? ""));
        const measuredDelivery = parsePercentValue(deliveryKpi?.value);
        if (analyticsRes.ok && analytics.fromLiveData && deliveryKpi && measuredDelivery !== null) {
          rate = measuredDelivery;
          performance = {
            badge: "Performance",
            headline: deliveryKpi.label ?? "Delivery success rate",
            body: `Last 30 days: ${deliveryKpi.value}. Tap for full analytics.`,
            href: "/dashboard/analytics?range=30d",
            meta: "View analytics →",
          };
        }

        const engagementKpi = kpis.find((k) => k.id === "conversion" || /engagement rate/i.test(k.label ?? ""));
        setResponseLift(engagementKpi?.value === "Unavailable" ? null : engagementDisplay(engagementKpi, analyticsRes.ok && Boolean(analytics.fromLiveData)));
      } catch {
        // keep defaults
      }

      if (!active) return;
      setDeliveryRate(rate);
      setCards([
        trend,
        performance,
        {
          badge: "Insight",
          headline: article.title,
          body: article.description,
          href: article.path,
          meta: `MyARI · ${article.publishedAt} · Evergreen guide`,
        },
      ]);
      if (process.env.NEXT_PUBLIC_MARKETING_PULSE_EXTERNAL_REFRESH_ENABLED !== "true") return;
      try {
        const response = await fetch("/api/marketing/pulse", { signal: controller.signal });
        const edition = await response.json();
        if (!active || !response.ok || !Array.isArray(edition.stories)) return;
        const verified = edition.stories as PulseStory[];
        setStories(verified);
        const latest = verified[0];
        if (latest) setCards(current => current.map(card => card.badge === "Trending" ? {
          badge: "Trending", headline: latest.title, body: latest.summary, href: latest.url,
          meta: `${latest.source} · ${latest.dateKind === "updated" ? "Updated" : "Published"} ${latest.publishedAt.slice(0,10)} UTC · National`,
        } : card));
      } catch { /* Keep dated education and existing analytics if a publisher is unavailable. */ }
    })();
    return () => { active = false; controller.abort(); };
  }, []);

  useEffect(() => {
    let previous = editorialEdition().date;
    const update = () => {
      const edition = editorialEdition();
      if (edition.date === previous) return;
      previous = edition.date;
      setCards(current => current.map(card => card.badge === "Trending" && !card.href?.startsWith("https://") ? {
        badge: "Trending", headline: edition.tip.title, body: edition.tip.body,
        meta: `MyARI · Evergreen education · ${edition.date}`,
      } : card));
    };
    const timer=window.setInterval(update,60000);
    window.addEventListener("focus",update);
    return ()=>{window.clearInterval(timer);window.removeEventListener("focus",update);};
  }, []);

  const trendCard = cards.find((c) => c.badge === "Trending");
  const perfCard = cards.find((c) => c.badge === "Performance");
  const insightCard = cards.find((c) => c.badge === "Insight");

  return (
    <>
    {libraryOpen&&<MarketingPulseLibrary onClose={()=>setLibraryOpen(false)}/>}
    <LuxuryCard padding="md" className={cn("h-full", DASHBOARD_SECTION_CARD)}>
      <div className={DASHBOARD_SECTION_HEADER}>
        <div>
          <h2 className={cn(DASHBOARD_SECTION_TITLE, "dashboard-section-heading")}><span aria-hidden="true"><Icon name="trending_up" /></span>Marketing Pulse</h2>
          <p className={DASHBOARD_SECTION_SUBTITLE}>
            Editorial ideas and workspace performance · <button type="button" className="min-h-6 underline underline-offset-2 focus-visible:outline focus-visible:outline-offset-2" onClick={()=>setLibraryOpen(true)}>Ideas &amp; drafts</button>
          </p>
        </div>
        <Link
          href="/dashboard/analytics?range=30d"
          className="flex items-center gap-1.5 rounded-full border border-outline-variant/15 bg-cream/60 px-3 py-1.5 text-[11px] font-medium text-taupe transition-colors hover:border-rose-gold/25 hover:text-rose-gold-deep"
        >
          <Icon name="calendar_today" className="text-[15px] text-rose-gold-deep" />
          {rangeLabel}
        </Link>
      </div>

      {stories.length > 0 && <details className="mb-2 text-[11px] text-slate-text"><summary className="cursor-pointer">Latest publisher edition · More stories</summary><ul className="max-h-64 overflow-y-auto space-y-3 py-3">{stories.map(story => <li key={story.url}><a href={story.url} target="_blank" rel="noopener noreferrer" className="underline">{story.title}</a><p>{story.source} · {story.dateKind === "updated" ? "Updated" : "Published"} {story.publishedAt.slice(0,10)} UTC · {story.coverage}</p><p>{story.summary}</p></li>)}</ul></details>}
      <div className="dashboard-pulse-composition">
        <PulseTile href={trendCard?.href} className="dashboard-pulse-trend">
          <div className="dashboard-pulse-trend-copy">
          {trendCard ? (
            <>
              <PulseBadge>{stories.length ? "Publisher news" : "Evergreen"}</PulseBadge>
              <p className="mt-2.5 text-[15px] font-semibold leading-snug text-ink">{trendCard.headline}</p>
              {trendCard.body ? (
                <p className="mt-1.5 flex-1 text-[12px] leading-relaxed text-slate-text">{trendCard.body}</p>
              ) : null}
              {trendCard.meta ? (
                <p className="mt-auto pt-2 text-[12px] font-medium text-rose-gold-deep">{trendCard.meta}</p>
              ) : null}
            </>
          ) : (
            <p className="text-taupe">Loading…</p>
          )}
          </div>
          <div className="dashboard-pulse-trend-photo">
            <Image src="/brand/heroes/properties.jpg" alt="Sunlit luxury residence surrounded by greenery" fill className="object-cover" sizes="(max-width: 767px) 100vw, 400px" />
            {responseLift ? (
              <div className="dashboard-pulse-response">
                <strong>{responseLift.headline}</strong>
                <p>{responseLift.subline}</p>
              </div>
            ) : null}
          </div>
        </PulseTile>

        <PulseTile href={perfCard?.href} className="dashboard-performance-tile">
          <div className="dashboard-performance-copy">
            <PulseBadge>Performance</PulseBadge>
            <h3>{perfCard?.headline ?? "Delivery success rate"}</h3>
            <p className="dashboard-performance-number">{hasLiveAnalytics && deliveryRate !== null ? `${Math.round(deliveryRate)}%` : "—"}</p>
            <p className="dashboard-performance-context">{deliveryRate === null ? "Your delivery story starts with your first campaign." : "Last 30 days · measured delivery"}</p>
            {perfCard?.meta ? <p className="dashboard-editorial-link">{perfCard.meta}</p> : null}
          </div>
          <DeliveryDonut percent={hasLiveAnalytics ? deliveryRate : null} />
        </PulseTile>

        {insightCard ? (
          <PulseTile href={insightCard.href} newTab className="dashboard-insight-tile">
            <span className="dashboard-insight-icon" aria-hidden="true"><Icon name="menu_book" /></span>
            <div>
              <PulseBadge>Insight</PulseBadge>
              <h3>{insightCard.headline}</h3>
              <p className="dashboard-insight-description">{insightCard.body}</p>
              {insightCard.meta ? <p className="dashboard-editorial-link">{insightCard.meta}</p> : null}
            </div>
            <span className="dashboard-insight-arrow" aria-hidden="true"><Icon name="arrow_forward" /></span>
          </PulseTile>
        ) : null}

      </div>
      {cards.length > 0 && !responseLift ? (
        <Link href="/dashboard/analytics?range=30d" className="dashboard-engagement-empty">
          <span className="dashboard-engagement-empty-icon" aria-hidden="true"><Icon name="insights" /></span>
          <span><strong>Your next conversation starts the story.</strong><span>Engagement insights will appear as activity is measured.</span></span>
          <span className="dashboard-engagement-empty-action">Explore analytics <span aria-hidden="true">→</span></span>
        </Link>
      ) : null}
    </LuxuryCard>
    </>
  );
}
