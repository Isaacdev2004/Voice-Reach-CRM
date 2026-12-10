"use client";

import { useWorkspaceBrandStyle } from "@/components/branding/workspace-brand-provider";
import { AddCampaignPeopleModal } from "@/components/campaigns/add-campaign-people-modal";
import { campaignCollection } from "./campaign-collections";
import { PersonalizedPreviewModal } from "./personalized-preview-modal";
import { GuidedLaunch } from "./guided-launch";
import Image from "next/image";
import "./campaign-studio.css";
import { LuxuryCard } from "@/components/crm/luxury-card";
import { EngagementTimeline } from "@/components/engagement/engagement-timeline";
import { Icon as SharedIcon } from "@/components/ui/icon";
import { safeFetch } from "@/lib/api-response";
import { cn } from "@/lib/cn";
import {
  categoriesUsedOnContacts,
  contactMatchesCategory,
} from "@/lib/contacts/categories";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Campaign = {
  id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  status: "draft" | "queued" | "sending" | "sent" | "partial" | "failed";
  provider: string;
  script_id: string;
  voice_asset_id?: string | null;
  /** Cron will not deliver LIVE campaigns until this is true */
  live_launched?: boolean | null;
  created_at: string;
  updated_at: string;
  voice_assets?: {
    id: string;
    title: string;
    approved: boolean;
    storage_path: string;
    audio_url: string | null;
  } | null;
};

type Step = {
  id: string;
  step_order: number;
  type:
    | "voicemail"
    | "sms"
    | "email"
    | "retargeting"
    | "avatar_video"
    | "task"
    | "callback"
    | "wait";
  title: string;
  description: string;
  delay_minutes: number;
  day_label: string | null;
  time_label: string | null;
  status: string;
  voice_asset_id?: string | null;
  conditions?: { voiceAssetId?: string; attachments?: { id: string; fileName: string }[] } | null;
};

type BlockedRecipient = {
  id: string;
  contactId: string | null;
  name: string;
  phone: string;
  email: string;
  dnc: boolean;
  issues: string[];
  deliveryStatus: string;
  eligibilityStatus: string;
  updatedAt: string;
};

type StepRun = {
  id: string;
  step_id: string;
  recipient_id: string;
  status: "scheduled" | "running" | "sent" | "skipped" | "failed" | "blocked";
  scheduled_at: string;
  executed_at: string | null;
  result: Record<string, unknown>;
};

type Recipient = {
  id: string;
  eligibility_status: string;
  eligibility_issues: string[] | null;
  delivery_status: string;
  updated_at: string;
  contacts?:
    | {
        id: string;
        first_name: string | null;
        last_name: string | null;
        phone: string | null;
        email: string | null;
        dnc: boolean;
        category?: string | null;
        type?: string | null;
      }
    | {
        id: string;
        first_name: string | null;
        last_name: string | null;
        phone: string | null;
        email: string | null;
        dnc: boolean;
        category?: string | null;
        type?: string | null;
      }[]
    | null;
};

type ApiData = {
  campaign: Campaign;
  steps: Step[];
  recipients: Recipient[];
  runs: StepRun[];
  blockedReport: BlockedRecipient[];
  engagement?: { event_type: string; channel: string | null }[];
  deliveryMetrics?: {
    messages: number;
    queued?: number;
    submitted?: number;
    accepted?: number;
    sent?: number;
    replied?: number;
    opened?: number;
    clicked?: number;
    delivered: number;
    failed: number;
    deliveryRate: number | null;
  } | null;
  counts: {
    total: number;
    eligible: number;
    blocked: number;
    sent: number | null;
    failed: number;
    notSent: number;
  };
  runCounts: {
    total: number;
    scheduled: number;
    sent: number;
    failed: number;
    blocked: number;
    skipped: number;
  };
  diagnostics?: {
    liveOutboundAllowed: boolean;
    cronConfigured: boolean;
    campaignProvider: string;
    liveLaunched: boolean;
    status: string;
    scheduledDueNow: number;
    scheduledWaiting: number;
    nextScheduledAt: string | null;
    hint: string | null;
  };
};

function Icon(props: React.ComponentProps<typeof SharedIcon>) {
  return <span aria-hidden="true" className="campaign-icon"><SharedIcon {...props} /></span>;
}

type Toast = { message: string; tone: "success" | "error" };

const STEP_ICONS: Record<Step["type"], string> = {
  voicemail: "voicemail",
  sms: "sms",
  email: "mail",
  avatar_video: "smart_display",
  retargeting: "ads_click",
  task: "task_alt",
  callback: "phone_callback",
  wait: "schedule",
};

const STATUS_STYLES: Record<Campaign["status"], string> = {
  draft: "bg-champagne text-taupe",
  queued: "bg-bronze-light text-bronze",
  sending: "bg-rose-gold/15 text-rose-gold-deep animate-pulse-soft",
  sent: "bg-sage-light text-emerald-muted",
  partial: "bg-bronze-light text-bronze",
  failed: "bg-error/10 text-error",
};

export function CampaignDetailPage({ campaignId }: { campaignId: string }) {
  const brandStyle = useWorkspaceBrandStyle(true);
  const [data, setData] = useState<ApiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [launchSaving, setLaunchSaving] = useState(false);
  const [tab, setTab] = useState<"Sequence"|"Audience"|"Performance"|"Settings">("Sequence");
  const journeyDialog = useRef<HTMLDialogElement>(null);
  const [personalizedOpen, setPersonalizedOpen] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [liveOutboundAllowed, setLiveOutboundAllowed] = useState(false);
  const [addPeopleOpen, setAddPeopleOpen] = useState(false);
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<Set<string>>(
    new Set(),
  );
  const [removingRecipients, setRemovingRecipients] = useState(false);

  const showToast = (message: string, tone: Toast["tone"] = "success") => {
    setToast({ message, tone });
    window.setTimeout(() => setToast(null), 4500);
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    const envelope = await safeFetch<ApiData>(`/api/campaigns/${campaignId}`);
    setLoading(false);
    if (envelope.success) {
      setData(envelope.data);
      setError(null);
    } else {
      setError("Campaign details could not be loaded. Please retry or contact MyARI support.");
    }
  }, [campaignId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    void (async () => {
      const envelope = await safeFetch<{
        liveOutboundAllowed?: boolean;
        canSendLive?: boolean;
      }>("/api/providers/status");
      if (envelope.success) {
        setLiveOutboundAllowed(Boolean(envelope.data.liveOutboundAllowed));
      }
    })();
  }, []);

  const pauseCampaign = async () => {
    if (!window.confirm("Pause future campaign activity? Messages already submitted to a provider cannot be recalled.")) return;
    setLaunchSaving(true);
    const r = await safeFetch(`/api/campaigns/${campaignId}`, {method:"PATCH", headers:{"Content-Type":"application/json"},body:JSON.stringify({liveLaunched:false})});
    setLaunchSaving(false);
    if(r.success){ showToast("Future activity paused. Previously submitted messages may still complete."); void refresh(); }
    else showToast("Campaign could not be paused. Please retry or contact MyARI support.","error");
  };

  const recipients = useMemo(() => data?.recipients ?? [], [data?.recipients]);

  const existingContactIds = useMemo(
    () =>
      recipients
        .map((r) => {
          const contact = Array.isArray(r.contacts)
            ? r.contacts[0]
            : r.contacts;
          return contact?.id;
        })
        .filter((id): id is string => Boolean(id)),
    [recipients],
  );

  const peopleRows = useMemo(
    () =>
      recipients.map((r) => {
        const contact = Array.isArray(r.contacts) ? r.contacts[0] : r.contacts;
        const name = contact
          ? `${contact.first_name ?? ""} ${contact.last_name ?? ""}`.trim() ||
            "Contact"
          : "Contact";
        const category =
          contact?.category?.trim() ||
          (contact?.type?.toLowerCase().includes("commercial")
            ? "Commercial"
            : contact?.type?.toLowerCase().includes("residential")
              ? "Residential"
              : "");
        return {
          id: r.id,
          contactId: contact?.id ?? null,
          name,
          phone: contact?.phone ?? "",
          email: contact?.email ?? "",
          category,
          eligibility: r.eligibility_status,
          delivery: r.delivery_status,
        };
      }),
    [recipients],
  );

  const recipientCategories = useMemo(
    () =>
      categoriesUsedOnContacts(
        recipients.map((r) => {
          const contact = Array.isArray(r.contacts)
            ? r.contacts[0]
            : r.contacts;
          return { category: contact?.category, type: contact?.type };
        }),
      ),
    [recipients],
  );

  const allRecipientsSelected =
    peopleRows.length > 0 && selectedRecipientIds.size === peopleRows.length;

  const toggleRecipient = (recipientId: string) => {
    setSelectedRecipientIds((prev) => {
      const next = new Set(prev);
      if (next.has(recipientId)) next.delete(recipientId);
      else next.add(recipientId);
      return next;
    });
  };

  const toggleAllRecipients = () => {
    if (allRecipientsSelected) {
      setSelectedRecipientIds(new Set());
    } else {
      setSelectedRecipientIds(new Set(peopleRows.map((r) => r.id)));
    }
  };

  const removeRecipients = async (
    body: Record<string, unknown>,
    confirmMessage: string,
  ) => {
    if (!window.confirm(confirmMessage)) return;
    setRemovingRecipients(true);
    const envelope = await safeFetch<{ removed: number; message: string }>(
      `/api/campaigns/${campaignId}/recipients`,
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    setRemovingRecipients(false);
    if (envelope.success) {
      setSelectedRecipientIds(new Set());
      showToast(envelope.data.message);
      void refresh();
    } else {
      showToast(envelope.error, "error");
    }
  };

  const removeSelectedRecipients = () => {
    const count = selectedRecipientIds.size;
    if (!count) return;
    void removeRecipients(
      { recipientIds: [...selectedRecipientIds] },
      `Remove ${count} selected contact${count === 1 ? "" : "s"} from this campaign?\n\nThey stay in your CRM — only this campaign enrollment is removed. Pending steps are cancelled.`,
    );
  };

  const removeByCategory = (category: string) => {
    const count = recipients.filter((r) => {
      const contact = Array.isArray(r.contacts) ? r.contacts[0] : r.contacts;
      return contact && contactMatchesCategory(contact, category);
    }).length;
    void removeRecipients(
      { category },
      `Remove all ${category} contacts from this campaign${count ? ` (${count})` : ""}?\n\nThey stay in your CRM. Pending steps are cancelled.`,
    );
  };

  const removeAllRecipients = () => {
    if (!peopleRows.length) return;
    void removeRecipients(
      { removeAll: true },
      `Remove all ${peopleRows.length} contacts from this campaign?\n\nThey stay in your CRM. Pending steps are cancelled.`,
    );
  };

  const scheduleInsight = useMemo(() => {
    const runRows = data?.runs ?? [];
    const now = Date.now();
    const scheduled = runRows.filter((r) => r.status === "scheduled");
    const dueNow = scheduled.filter(
      (r) => new Date(r.scheduled_at).getTime() <= now,
    );
    const future = scheduled.filter(
      (r) => new Date(r.scheduled_at).getTime() > now,
    );
    const nextMs =
      future.length > 0
        ? Math.min(...future.map((r) => new Date(r.scheduled_at).getTime()))
        : null;
    return { dueNow: dueNow.length, waiting: future.length, nextMs };
  }, [data?.runs]);

  if (loading) {
    return (
      <div className="luxury-page flex min-h-[60vh] items-center justify-center p-8">
        <p className="text-taupe">Loading campaign…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="luxury-page p-8">
        <Link
          href="/dashboard/campaigns"
          className="inline-flex items-center gap-1 text-[14px] text-taupe hover:text-rose-gold-deep"
        >
          <Icon name="arrow_back" className="text-[18px]" />
          Back to campaigns
        </Link>
        <LuxuryCard padding="lg" className="mt-6">
          <p className="text-error">{error ?? "Campaign not found"}</p>
        </LuxuryCard>
      </div>
    );
  }

  const { campaign, steps, blockedReport, counts, runCounts } = data;
  const deliveryRate = data.deliveryMetrics?.deliveryRate;

  const active = campaign.provider !== "mock" && !!campaign.live_launched;
  const paused = campaign.provider !== "mock" && !campaign.live_launched && campaign.status !== "draft";
  const duration = Math.max(1, ...steps.map(step => Math.floor(step.delay_minutes / 1440) + 1));
  const collection = campaignCollection(campaign.category, campaign.name);
  const statusLabel = active ? "Active" : paused ? "Paused" : campaign.status === "draft" ? "Draft" : "Not launched";
  const editorHref = `/dashboard/campaigns?edit=${campaignId}#campaign-builder`;
  const delivered = campaign.provider !== "mock" ? data.deliveryMetrics?.delivered ?? "—" : "—";
  const hasDeliveryEvidence = campaign.provider !== "mock" && Boolean(data.deliveryMetrics?.messages);
  const deliveryFacts = [
    { label: "Provider queued", value: data.deliveryMetrics?.queued },
    { label: "Submitted", value: data.deliveryMetrics?.submitted },
    { label: "Provider accepted", value: data.deliveryMetrics?.accepted },
    { label: "Provider-confirmed sent", value: data.deliveryMetrics?.sent },
    { label: "Delivered", value: data.deliveryMetrics?.delivered },
    { label: "Failed", value: data.deliveryMetrics?.failed },
    { label: "Replied", value: data.deliveryMetrics?.replied },
    { label: "Opened", value: data.deliveryMetrics?.opened },
    { label: "Clicked", value: data.deliveryMetrics?.clicked },
  ];
  const recentOptOuts = data.engagement?.filter(event => event.event_type === "opt_out") ?? [];
  const missingCopy = steps.some(step => ["email", "sms", "voicemail", "avatar_video"].includes(step.type) && !step.description?.trim());
  const readiness = [
    { label: "Campaign sequence", detail: steps.length ? `${steps.length} ${steps.length === 1 ? "step" : "steps"}` : "Add a step", ready: steps.length > 0 },
    { label: "Messaging content", detail: !steps.length || missingCopy ? "Review message content" : "Review personalization and recordings", ready: false },
    { label: "Audience", detail: !counts.total ? "Add contacts" : counts.eligible === counts.total ? `${counts.eligible} eligible` : `${counts.eligible} eligible · Review restrictions`, ready: counts.total > 0 && counts.eligible === counts.total },
    { label: "Delivery readiness", detail: liveOutboundAllowed ? "Review channels and schedule" : "Live messaging is currently unavailable", ready: false },
  ];
  const timing = (step: Step) => step.day_label ?? `Day ${Math.floor(step.delay_minutes / 1440) + 1}`;
  const channelLabel = (step: Step) => step.type === "sms" ? "SMS" : step.type.replace("_", " ");
  const tabIcons = { Sequence: "route", Audience: "group", Performance: "insights", Settings: "tune" };
  return <div className="campaign-studio" style={brandStyle}>
    {toast && <p className="campaign-studio-toast" role="status">{toast.message}</p>}
    <Link className="campaign-back" href="/dashboard/campaigns"><Icon name="arrow_back" /> All campaigns</Link>
    <header className="campaign-studio-hero">
      <div className="campaign-hero-art"><Image src={collection.hero} alt="" fill style={{ objectPosition: collection.focus }} sizes="(max-width: 650px) 75vw, 62vw" /></div>
      <div className="campaign-hero-copy">
        <p className="campaign-eyebrow">The Campaign Studio</p>
        <h1>{campaign.name}</h1>
        <p className="campaign-description">{campaign.description?.trim() || collection.description}</p>
        <div className="campaign-meta"><span>{statusLabel}</span><span>{collection.label}</span></div>
      </div>
    </header>
    <div className="campaign-layout">
    <div className="campaign-main">
    <nav className="campaign-studio-actions" aria-label="Campaign actions">
      {!active && <Link href={editorHref}><Icon name="edit" /> Edit Campaign</Link>}
      {active && <button disabled={launchSaving} onClick={() => void pauseCampaign()}><Icon name="pause" /> Pause Campaign</button>}
      <button onClick={() => setAddPeopleOpen(true)}><Icon name="person_add" /> Add Contacts</button>
      {active
        ? <button className="campaign-studio-primary" onClick={() => setTab("Performance")}><Icon name="insights" /> View Performance</button>
        : <button className="campaign-studio-primary" onClick={() => setLaunchOpen(true)}><Icon name="arrow_forward" /> {paused ? "Resume Campaign" : "Launch Campaign"}</button>}
    </nav>
    <dl className="campaign-studio-metrics">
      {[
        { label: "Sequence Steps", value: steps.length, icon: "route" },
        { label: "Contacts Enrolled", value: counts.total, icon: "group" },
        { label: "Messages Delivered", value: delivered, icon: "mark_email_read" },
        { label: "Response Rate", value: "—", icon: "forum" },
      ].map(metric => (
        <div key={metric.label}>
          <Icon name={metric.icon} />
          <div><dt>{metric.label}</dt><dd>{metric.value}</dd></div>
        </div>
      ))}
    </dl>
    <div role="tablist" aria-label="Campaign workspace" className="campaign-studio-tabs">{(["Sequence","Audience","Performance","Settings"] as const).map(t => <button key={t} id={`campaign-tab-${t}`} role="tab" aria-selected={tab===t} aria-controls={`campaign-panel-${t}`} tabIndex={tab === t ? 0 : -1} onKeyDown={e => { const tabs = ["Sequence","Audience","Performance","Settings"] as const; const i = tabs.indexOf(t); const next = e.key === "ArrowRight" ? tabs[(i+1)%4] : e.key === "ArrowLeft" ? tabs[(i+3)%4] : e.key === "Home" ? tabs[0] : e.key === "End" ? tabs[3] : null; if(next){e.preventDefault();setTab(next);requestAnimationFrame(() => document.getElementById(`campaign-tab-${next}`)?.focus());} }} onClick={() => setTab(t)}><Icon name={tabIcons[t]} /><span>{t}</span></button>)}</div>
    <section role="tabpanel" id={`campaign-panel-${tab}`} aria-labelledby={`campaign-tab-${tab}`}>
    {tab === "Sequence" && (
      <section className="campaign-sequence">
        <div className="campaign-section-heading">
          <div>
            <h2>The relationship journey</h2>
            <p>{steps.length ? `${steps.length} ${steps.length === 1 ? "touchpoint" : "touchpoints"} · ${duration === 1 ? "Same day" : `Through day ${duration}`}` : "Add your first step in Edit Campaign."}</p>
          </div>
          {!!steps.length && <button className="campaign-button campaign-preview-button" onClick={() => journeyDialog.current?.showModal()}><Icon name="visibility" /> Preview Journey</button>}
        </div>
        {!!steps.length && (
          <ol className="campaign-journey">
            {steps.map(step => (
              <li key={step.id}>
                <details open={step.id === steps[0]?.id || undefined}>
                  <summary>
                    <span className="campaign-timing">
                      {/^Day \d+$/i.test(timing(step)) ? <><small>Day</small><strong>{timing(step).slice(4).padStart(2, "0")}</strong></> : timing(step)}
                    </span>
                    <span className="campaign-channel" data-channel={step.type}><Icon name={STEP_ICONS[step.type] ?? "circle"} /></span>
                    <span className="campaign-step-title"><strong>{step.title}</strong><small>{channelLabel(step)}{step.time_label ? ` · ${step.time_label}` : ""}</small></span>
                    <Icon name="expand_more" className="campaign-chevron" />
                  </summary>
                  <div className="campaign-step-preview">
                    <p className="campaign-step-copy">{step.description || "No message content for this step."}</p>
                    {step.type === "voicemail" && <p>{step.voice_asset_id || step.conditions?.voiceAssetId || campaign.voice_asset_id ? "Recording linked. Approval is checked before launch." : "Voicemail recording required."}</p>}
                    {Array.isArray(step.conditions?.attachments) && step.conditions.attachments.length > 0 && (
                      <ul aria-label="Attachments">
                        {step.conditions.attachments.map((attachment, index) => (
                          <li key={attachment.id || index}><Icon name="attach_file" /> {attachment.fileName}</li>
                        ))}
                      </ul>
                    )}
                    <Link href={editorHref}>Review in Campaign Builder</Link>
                  </div>
                </details>
              </li>
            ))}
          </ol>
        )}
      </section>
    )}
    {tab === "Audience" && <>
      <LuxuryCard padding="lg">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-[22px] font-semibold text-ink">
              Campaign audience
            </h2>
            <p className="mt-1 text-[13px] text-taupe">
              {counts.total === 0
                ? "Your next connection starts here. Add contacts when you are ready."
                : `${counts.total} recipient${counts.total === 1 ? "" : "s"} enrolled`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAddPeopleOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-rose-gold/40 bg-rose-gold/10 px-4 py-2 text-[13px] font-medium text-rose-gold-deep hover:bg-rose-gold/20"
            >
              <Icon name="person_add" className="text-[18px]" />
              Add Contacts
            </button>
          </div>
        </div>

        {peopleRows.length > 0 ? (
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-outline-variant/10 bg-cream/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={toggleAllRecipients}
                disabled={removingRecipients}
                className="inline-flex items-center gap-2 rounded-full border border-outline-variant/20 bg-ivory px-4 py-2 text-[13px] font-medium text-ink hover:bg-champagne disabled:opacity-50"
              >
                <Icon
                  name={
                    allRecipientsSelected
                      ? "check_box"
                      : "check_box_outline_blank"
                  }
                  className="text-[18px]"
                />
                {allRecipientsSelected ? "Unselect all" : "Select all"}
              </button>
              <span className="text-[13px] text-taupe">
                Selected:{" "}
                <span className="font-medium text-ink">
                  {selectedRecipientIds.size}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={selectedRecipientIds.size === 0 || removingRecipients}
                onClick={removeSelectedRecipients}
                className="inline-flex items-center gap-2 rounded-full bg-error/10 px-4 py-2 text-[13px] font-medium text-error disabled:opacity-50"
              >
                <Icon name="person_remove" className="text-[18px]" />
                Remove selected
              </button>
              {recipientCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  disabled={removingRecipients}
                  onClick={() => removeByCategory(category)}
                  className="inline-flex items-center gap-2 rounded-full border border-outline-variant/20 bg-ivory px-4 py-2 text-[13px] font-medium text-ink hover:bg-champagne disabled:opacity-50"
                >
                  <Icon name="filter_alt" className="text-[18px]" />
                  Remove {category}
                </button>
              ))}
              <button
                type="button"
                disabled={removingRecipients}
                onClick={removeAllRecipients}
                className="inline-flex items-center gap-2 rounded-full border border-error/25 px-4 py-2 text-[13px] font-medium text-error hover:bg-error/5 disabled:opacity-50"
              >
                <Icon name="group_remove" className="text-[18px]" />
                Remove all
              </button>
            </div>
          </div>
        ) : null}

        {peopleRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-outline-variant/30 bg-cream/50 px-6 py-10 text-center">
            <p className="font-serif text-[20px] font-semibold text-ink">
              No people yet
            </p>
            <p className="mx-auto mt-2 max-w-md text-[14px] text-slate-text">
              This saved campaign has no recipients. Add contacts here - they
              must have valid consent to be eligible.
            </p>
            <button
              type="button"
              onClick={() => setAddPeopleOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-rose-gold px-5 py-2.5 text-[14px] font-medium text-ivory"
            >
              <Icon name="person_add" className="text-[18px]" />
              Add Contacts
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-outline-variant/15 text-[11px] uppercase tracking-wider text-taupe">
                  <th
                    className="w-10 py-2 pr-2 font-medium"
                    aria-label="Select"
                  />
                  <th className="py-2 pr-3 font-medium">Name</th>
                  <th className="py-2 pr-3 font-medium">Category</th>
                  <th className="py-2 pr-3 font-medium">Phone / Email</th>
                  <th className="py-2 pr-3 font-medium">Eligibility</th>
                  <th className="py-2 font-medium">Delivery</th>
                </tr>
              </thead>
              <tbody>
                {peopleRows.map((row) => (
                  <tr
                    key={row.id}
                    className={cn(
                      "border-b border-outline-variant/10 last:border-b-0",
                      selectedRecipientIds.has(row.id) && "bg-rose-gold/5",
                    )}
                  >
                    <td className="py-3 pr-2">
                      <button
                        type="button"
                        onClick={() => toggleRecipient(row.id)}
                        className="inline-flex text-taupe hover:text-ink"
                        aria-label={`Select ${row.name}`}
                      >
                        <Icon
                          name={
                            selectedRecipientIds.has(row.id)
                              ? "check_box"
                              : "check_box_outline_blank"
                          }
                          className="text-[20px]"
                        />
                      </button>
                    </td>
                    <td className="py-3 pr-3">
                      {row.contactId ? (
                        <Link
                          href={`/dashboard/contacts/${row.contactId}`}
                          className="font-medium text-ink hover:text-rose-gold-deep"
                        >
                          {row.name}
                        </Link>
                      ) : (
                        <span className="font-medium text-ink">{row.name}</span>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-slate-text">
                      {row.category || " - "}
                    </td>
                    <td className="py-3 pr-3 text-taupe">
                      {row.phone || row.email || " - "}
                    </td>
                    <td className="py-3 pr-3 capitalize text-slate-text">
                      {row.eligibility}
                    </td>
                    <td className="py-3 capitalize text-slate-text">
                      {row.delivery.replace(/_/g, " ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </LuxuryCard>

        <LuxuryCard padding="lg" className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-[22px] font-semibold text-ink">
              Contacts needing attention
            </h2>
            <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-medium text-taupe">
              {blockedReport.length}{" "}
              {blockedReport.length === 1 ? "recipient" : "recipients"}
            </span>
          </div>
          {blockedReport.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-muted/30 bg-sage-light/40 p-6 text-center">
              <Icon
                name="verified_user"
                className="text-[32px] text-emerald-muted"
              />
              <p className="mt-2 text-[14px] font-medium text-ink">
                No blocked recipients
              </p>
              <p className="mt-1 text-[13px] text-slate-text">
                All enrolled contacts passed compliance checks. Audit logs
                capture every eligibility decision.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-outline-variant/15 text-[11px] uppercase tracking-wider text-taupe">
                    <th className="py-2 pr-3 font-medium">Contact</th>
                    <th className="py-2 pr-3 font-medium">Reason(s)</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {blockedReport.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-outline-variant/10 last:border-b-0"
                    >
                      <td className="py-3 pr-3">
                        {r.contactId ? (
                          <Link
                            href={`/dashboard/contacts/${r.contactId}`}
                            className="font-medium text-ink hover:text-rose-gold-deep"
                          >
                            {r.name || "Unknown contact"}
                          </Link>
                        ) : (
                          <span className="font-medium text-ink">{r.name}</span>
                        )}
                        <p className="text-[11px] text-taupe">
                          {r.phone || r.email}
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex flex-wrap gap-1">
                          {r.dnc ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-error/10 px-2 py-0.5 text-[11px] font-medium text-error">
                              <Icon name="block" className="text-[12px]" /> DNC
                            </span>
                          ) : null}
                          {r.issues.length === 0 && !r.dnc ? (
                            <span className="rounded-full bg-champagne px-2 py-0.5 text-[11px] text-taupe">
                              No detail
                            </span>
                          ) : (
                            r.issues.map((issue) => (
                              <span
                                key={issue}
                                className="rounded-full bg-error/10 px-2 py-0.5 text-[11px] text-error"
                              >
                                {humanizeIssue(issue)}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-[12px] capitalize text-slate-text">
                        {r.deliveryStatus === "blocked" ||
                        r.eligibilityStatus === "blocked"
                          ? "Blocked"
                          : r.deliveryStatus.replace("_", " ")}
                      </td>
                      <td className="py-3 text-[12px] text-taupe">
                        {new Date(r.updatedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </LuxuryCard>


    </>}
    {tab === "Performance" && <>
      <section className="campaign-performance">
        <h2>Delivery and engagement</h2>
        {hasDeliveryEvidence ? (
          <>
            {deliveryRate != null && <p>{Number(deliveryRate.toFixed(1))}% delivered</p>}
            <dl className="campaign-delivery-facts">
              {deliveryFacts.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}
            </dl>
            <p>Delivery is counted when the provider confirms it.</p>
          </>
        ) : <p>Verified delivery and replies will appear here as your campaign runs.</p>}
        {campaign.provider !== "mock" && recentOptOuts.length > 0 && (
          <p>{recentOptOuts.length} {recentOptOuts.length === 1 ? "opt-out" : "opt-outs"} in recent campaign activity. See the timeline for channels and dates.</p>
        )}
      </section>
        <LuxuryCard padding="lg">
          <h2 className="mb-4 font-serif text-[20px] font-semibold text-ink">
            Campaign activity
          </h2>
          <ul className="space-y-2 text-[13px]">
            {[
              {
                label: "Scheduled",
                value: runCounts.scheduled,
                tone: "bronze",
              },
              {
                label: "Worker processed",
                value: runCounts.sent,
                tone: "emerald",
              },
              { label: "Failed", value: runCounts.failed, tone: "error" },
              { label: "Blocked", value: runCounts.blocked, tone: "error" },
              { label: "Skipped", value: runCounts.skipped, tone: "taupe" },
            ].map((row) => (
              <li
                key={row.label}
                className="flex items-center justify-between rounded-xl bg-cream/50 px-3 py-2"
              >
                <span className="text-taupe">{row.label}</span>
                <span
                  className={cn(
                    "font-serif text-[18px] font-semibold",
                    row.tone === "emerald" && "text-emerald-muted",
                    row.tone === "error" && "text-error",
                    row.tone === "bronze" && "text-bronze",
                    row.tone === "taupe" && "text-taupe",
                  )}
                >
                  {row.value}
                </span>
              </li>
            ))}
          </ul>
          {scheduleInsight.dueNow > 0 ? (
            <p className="mt-3 text-[13px] text-emerald-muted">
              {scheduleInsight.dueNow} scheduled activity
              {scheduleInsight.dueNow === 1 ? "" : "s"} due now. Authorized activity is processed automatically.
            </p>
          ) : scheduleInsight.waiting > 0 && scheduleInsight.nextMs ? (
            <p className="mt-3 text-[13px] text-amber-950">
              Next send window:{" "}
              <span className="font-medium">
                {new Date(scheduleInsight.nextMs).toLocaleString()}
              </span>
              {scheduleInsight.waiting > 1
                ? ` (${scheduleInsight.waiting} steps queued after that)`
                : ""}
            </p>
          ) : null}

        </LuxuryCard>
      <LuxuryCard padding="lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-[22px] font-semibold text-ink">
            Engagement timeline
          </h2>
          <span className="rounded-full bg-emerald-muted/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-muted">
            Recorded activity
          </span>
        </div>
        <EngagementTimeline campaignId={campaignId} showScore={false} />
      </LuxuryCard>


    </>}
    {tab === "Settings" && <section className="campaign-settings"><h2>Schedule &amp; safeguards</h2><p>The saved sequence uses your workspace time zone and quiet hours. Replies and opt-outs stop eligible future outreach; messages already submitted cannot be recalled.</p><p>Required consent, recordings, merge fields, channel setup and usage allowances are verified during launch review and again before delivery.</p><button onClick={() => setLaunchOpen(true)}>Review channel readiness and schedule</button><Link href="/dashboard/settings">Review workspace preferences</Link>{active && <p><Link href={editorHref}>Review campaign in editor</Link> · Save a draft revision before changing an active sequence.</p>}<p>Unavailable channels are never silently removed. Save and approve an edited sequence if you want a different channel mix.</p></section>}
    </section>
    </div>
    <aside className="campaign-support" aria-label="Campaign context">
      <section className="campaign-status">
        <div className="campaign-status-heading"><h2>Campaign Status</h2><span>{statusLabel}</span></div>
        <ul>
          {readiness.map(row => (
            <li key={row.label}>
              <Icon name={row.ready ? "check_circle" : "radio_button_unchecked"} />
              <div><strong>{row.label}</strong><small>{row.detail}</small></div>
            </li>
          ))}
        </ul>
        <button className="campaign-button" onClick={() => setLaunchOpen(true)}>Review setup <Icon name="arrow_forward" /></button>
      </section>
      <figure className="campaign-editorial">
        <div><Image src={collection.editorial} alt="" fill sizes="(max-width: 900px) 100vw, 320px" /></div>
        <figcaption>{collection.statement}</figcaption>
      </figure>
    </aside>
    </div>
    <dialog className="campaign-preview-dialog" ref={journeyDialog} aria-labelledby="campaign-preview-title">
      <div className="campaign-section-heading">
        <h2 id="campaign-preview-title">Preview Journey</h2>
        <form method="dialog"><button className="campaign-button" aria-label="Close journey preview"><Icon name="close" /></button></form>
      </div>
      <p>{steps.length} steps · {duration === 1 ? "Same day" : `Through day ${duration}`}</p>
      <p>{readiness[3].detail}. Personalization fields appear as saved.</p>
      <button className="campaign-button" onClick={() => { journeyDialog.current?.close(); setPersonalizedOpen(true); }}>Preview for a contact</button>
      <ol>
        {steps.map(step => (
          <li key={step.id}>
            <strong>{timing(step)} · {channelLabel(step)}{step.time_label ? ` · ${step.time_label}` : ""}</strong>
            <h3>{step.title}</h3>
            <p className="campaign-step-copy">{step.description || "No message content for this step."}</p>
          </li>
        ))}
      </ol>
    </dialog>
    {personalizedOpen && <PersonalizedPreviewModal
      open
      onClose={() => setPersonalizedOpen(false)}
      useSelectedBrandKit
      steps={steps.map(step => ({
        id: step.id,
        order: step.step_order,
        type: step.type,
        title: step.title,
        description: step.description ?? "",
        dayLabel: timing(step),
        timeLabel: step.time_label ?? "",
        delayMinutes: step.delay_minutes,
        status: "draft",
      }))}
    />}
      <AddCampaignPeopleModal
        active={active}
        open={addPeopleOpen}
        onClose={() => setAddPeopleOpen(false)}
        campaignId={campaignId}
        campaignName={campaign.name}
        existingContactIds={existingContactIds}
        onAdded={(message) => {
          showToast(message);
          void refresh();
        }}
      />

    <GuidedLaunch open={launchOpen} onClose={() => setLaunchOpen(false)} onAddContacts={() => setAddPeopleOpen(true)} onLaunched={() => {setLaunchOpen(false);setTab("Performance");showToast("Campaign launch confirmed. Future activity follows your saved schedule.");void refresh();}} campaignId={campaignId} name={campaign.name} count={counts.total} reviewOnly={active} sequence={steps.map(step => ({ id: step.id, timing: timing(step), title: step.title, channel: step.type.replace("_", " ") }))} />
  </div>;

}

function humanizeIssue(issue: string): string {
  if (/ALLOW_LIVE|VOICE_PROVIDER|TWILIO_|RESEND_|SLYBROADCAST_|Vercel|API[_ ]KEY/i.test(issue)) return "Messaging setup needs attention from MyARI support.";
  return issue
    .replace(/_/g, " ")
    .replace(/^(.)/, (c) => c.toUpperCase())
    .replace(/dnc/i, "DNC")
    .replace(/tcpa/i, "TCPA");
}
