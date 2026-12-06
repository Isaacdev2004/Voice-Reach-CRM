"use client";
import Link from "next/link";
import { GrowthContactLink } from "@/components/growth/access";
import "./pipeline.css";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { type ApiContact } from "@/lib/hooks/use-contacts";
import { notifyContactsChanged } from "@/lib/contacts/change-events";
import {
  type SavedPipelineView,
  PipelinePreferences,
} from "@/lib/contacts/pipeline/configuration";

type Stage = {
  id: string;
  name: string;
  color: string;
  system_stage: "cold-lead" | "active-lead" | "past-client";
  version: number;
  is_system: boolean;
};
type Totals = {
  potential: number;
  pending: number;
  earned: number;
  received: number;
};
const money = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
type Card = ApiContact & { pipelineVersion: number; pipelineStageId: string };
type Summary = {
  ownerId: string;
  configured: boolean;
  stages: Stage[];
  groups: { key: string; label: string; count: number }[];
  groupPages: number;
  total: number;
  buckets: { stageId: string; groupKey: string; count: number }[];
};
const initial = (): SavedPipelineView => ({
  id: crypto.randomUUID(),
  name: "My pipeline",
  groupBy: "none",
  density: "compact",
  fields: ["type", "property", "tags"],
  collapsedStages: [],
});
async function get(path: string) {
  const r = await fetch(path, { cache: "no-store" });
  const body = await r.json();
  if (!r.ok || !body.success)
    throw Error(body.error ?? "Pipeline unavailable. Please retry.");
  return body;
}
export function CustomizablePipeline({ query }: { query: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLElement>(null);
  const { user } = useUser(),
    owner = user?.id;
  const [view, setView] = useState<SavedPipelineView>(initial),
    [saved, setSaved] = useState<SavedPipelineView[]>([]),
    [updated, setUpdated] = useState<string | null>(null),
    [summary, setSummary] = useState<Summary | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [revision, setRevision] = useState(0),
    [groupPage, setGroupPage] = useState(1),
    [settings, setSettings] = useState(false),
    [busy, setBusy] = useState(false);
  const expanded = view.expandedGroups ?? [];
  const [financials, setFinancials] = useState<{
    buckets: Record<string, Totals>;
    contacts: Record<string, Totals>;
  } | null>(null);
  useEffect(() => {
    if (!settings) return;
    const old = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.querySelector<HTMLElement>("button")?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettings(false);
      if (event.key !== "Tab") return;
      const items = Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          "button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]",
        ) ?? [],
      );
      const first = items[0],
        last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        last?.focus();
        event.preventDefault();
      } else if (!event.shiftKey && document.activeElement === last) {
        first?.focus();
        event.preventDefault();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      old?.focus();
    };
  }, [settings]);
  const [newLifecycle, setNewLifecycle] =
    useState<Stage["system_stage"]>("active-lead");
  const [optimistic, setOptimistic] = useState<{
    card: Card;
    to: string;
  } | null>(null);
  const lock = useRef(false),
    dragged = useRef<Card | null>(null);
  const params = new URLSearchParams(query);
  for (const key of [...params.keys()])
    if (
      ![
        "q",
        "search",
        "segment",
        "type",
        "source",
        "category",
        "compliance",
        "activity",
        "sort",
      ].includes(key)
    )
      params.delete(key);
  params.set("groupBy", view.groupBy);
  params.set("groupPage", String(groupPage));
  const key = params.toString();
  useEffect(() => {
    let canceled = false;
    setSummary(null);
    setError("");
    get(`/api/contacts/pipeline?${key}`)
      .then((data) => {
        if (!canceled && data.ownerId === owner) {
          setSummary(data);
          if (data.groups?.length)
            setView((v) =>
              v.expandedGroups
                ? v
                : { ...v, expandedGroups: [data.groups[0].key] },
            );
        }
      })
      .catch((e) => {
        if (!canceled) setError(e.message);
      });
    return () => {
      canceled = true;
    };
  }, [owner, key, revision]);
  useEffect(() => {
    let canceled = false;
    setSaved([]);
    setView(initial());
    get("/api/contacts/pipeline/preferences")
      .then((data) => {
        if (canceled || data.ownerId !== owner) return;
        const prefs = PipelinePreferences.parse(data.preferences);
        setSaved(prefs.views);
        setUpdated(data.updatedAt);
        const selected = prefs.views.find((v) => v.id === prefs.activeViewId);
        if (selected) setView(selected);
      })
      .catch(() => {
        if (!canceled)
          setError(
            "Saved views could not be loaded. Reload before saving preferences.",
          );
      });
    return () => {
      canceled = true;
    };
  }, [owner]);
  const mutate = useCallback(
    async (action: string, data: unknown) => {
      if (lock.current) throw Error("Wait for the current save.");
      lock.current = true;
      setBusy(true);
      setError("");
      setNotice("Saving…");
      try {
        const r = await fetch("/api/contacts/pipeline", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            operationId: crypto.randomUUID(),
            action,
            data,
          }),
        });
        const body = await r.json();
        if (!r.ok || !body.success || body.ownerId !== owner)
          throw Error(body.error ?? "Save could not be confirmed.");
        setNotice("Saved. No messages sent or commissions confirmed.");
        setRevision((x) => x + 1);
        notifyContactsChanged();
        return body;
      } catch (e) {
        setNotice("");
        setError(e instanceof Error ? e.message : "Save failed.");
        throw e;
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [owner],
  );
  useEffect(() => {
    let canceled = false;
    setFinancials(null);
    if (!summary?.groups.length) return;
    const params = new URLSearchParams(key);
    params.set("groups", JSON.stringify(summary.groups.map((g) => g.key)));
    get(`/api/contacts/pipeline/financials?${params}`)
      .then((data) => {
        if (!canceled && data.available && data.ownerId === owner)
          setFinancials(data);
      })
      .catch(() => {});
    return () => {
      canceled = true;
    };
  }, [owner, key, summary, revision]);
  async function saveView() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const views = [...saved.filter((v) => v.id !== view.id), view];
      const r = await fetch("/api/contacts/pipeline/preferences", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          expectedUpdatedAt: updated,
          preferences: { activeViewId: view.id, views },
        }),
      });
      const body = await r.json();
      if (!r.ok || !body.success || body.ownerId !== owner)
        throw Error(body.error ?? "View not saved.");
      setSaved(views);
      setUpdated(body.updatedAt);
      setNotice("View saved across sessions.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "View not saved.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function move(card: Card, stageId: string) {
    if (lock.current || card.pipelineStageId === stageId) return;
    setOptimistic({ card, to: stageId });
    try {
      await mutate("move", {
        contactId: card.id,
        stageId,
        expectedType: card.type ?? null,
        expectedPositionVersion: card.pipelineVersion,
      });
    } catch {
      /* Roll back the optimistic card; the backend rejected this change. */
    } finally {
      setOptimistic(null);
    }
  }
  const update = (part: Partial<SavedPipelineView>) => {
    setView((v) => ({
      ...v,
      ...part,
      ...(part.groupBy && part.groupBy !== v.groupBy
        ? { expandedGroups: undefined }
        : {}),
    }));
    setGroupPage(1);
  };
  return (
    <section
      aria-label="Personalized contact pipeline"
      className="pipeline-workspace space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl">Your relationship pipeline</h2>
          <p className="text-sm text-taupe">
            Organize your relationships. Your existing lifecycle and campaign
            protections stay in place.
          </p>
        </div>
        <button className="btn-secondary" onClick={() => setSettings(true)}>
          Pipeline Settings
        </button>
      </div>
      <div className="pipeline-filters">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const input = new FormData(e.currentTarget);
            const next = new URLSearchParams(query);
            next.set("search", String(input.get("search") ?? ""));
            router.push(`/dashboard/contacts?${next}`);
          }}
        >
          <label>
            Search contacts
            <input
              name="search"
              defaultValue={new URLSearchParams(query).get("search") ?? ""}
            />
          </label>
          <button type="submit">Search</button>
        </form>
        <label>
          Lifecycle
          <select
            value={new URLSearchParams(query).get("segment") ?? "all"}
            onChange={(e) => {
              const next = new URLSearchParams(query);
              next.set("segment", e.target.value);
              router.push(`/dashboard/contacts?${next}`);
            }}
          >
            <option value="all">All stages</option>
            <option value="cold-lead">Cold leads</option>
            <option value="active-lead">Active leads</option>
            <option value="past-client">Past clients</option>
          </select>
        </label>
        <label>
          Divide by{" "}
          <select
            aria-label="Divide by"
            value={view.groupBy}
            onChange={(e) =>
              update({
                groupBy: e.target.value as SavedPipelineView["groupBy"],
              })
            }
          >
            {[
              ["none", "Ungrouped"],
              ["relationship", "Buyer, seller & rental"],
              ["category", "Contact category"],
              ["source", "Lead source"],
              ["tags", "Tags"],
            ].map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Saved view{" "}
          <select
            value={saved.some((v) => v.id === view.id) ? view.id : ""}
            onChange={(e) => {
              const found = saved.find((v) => v.id === e.target.value);
              if (found) setView(found);
            }}
          >
            <option value="">Unsaved view</option>
            {saved.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <span className="text-sm">
          {summary?.total ?? "—"} distinct contacts
        </span>
      </div>
      {view.groupBy === "tags" && (
        <p className="text-sm text-taupe">
          Contacts with multiple tags appear in multiple groups. Group counts
          and commissions overlap.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-900">
          {error}{" "}
          <button onClick={() => setRevision((x) => x + 1)}>Retry</button>
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      {!summary && !error && <p role="status">Loading your pipeline…</p>}
      {summary && !summary.configured && (
        <div className="rounded-2xl bg-white p-6">
          <h3 className="font-serif text-xl">
            Make room for your next opportunity.
          </h3>
          <p>
            Start with your existing MyARI stages. No contacts are created or
            changed.
          </p>
          <button
            disabled={busy}
            onClick={() => void mutate("initialize", {}).catch(() => {})}
            className="btn-primary"
          >
            Personalize my pipeline
          </button>
        </div>
      )}
      {summary?.configured && summary.groups.length === 0 && (
        <p className="rounded-xl bg-white p-5">
          No contacts match these filters.
        </p>
      )}
      {summary?.configured && (
        <p className="text-sm text-taupe md:hidden">
          Swipe across to see each stage. Use a contact’s Move to menu to update
          its stage.
        </p>
      )}
      {summary?.groups.map((group) => (
        <section
          key={group.key}
          className="rounded-2xl border border-bronze/15 bg-ivory p-3"
        >
          <button
            aria-expanded={expanded.includes(group.key)}
            className="mb-3 flex w-full items-center justify-between text-left"
            onClick={() =>
              setView((v) => ({
                ...v,
                expandedGroups: expanded.includes(group.key)
                  ? expanded.filter((k) => k !== group.key)
                  : [...expanded, group.key],
              }))
            }
          >
            <span className="font-serif text-xl">{group.label}</span>
            <span>
              {group.count} contacts ·{" "}
              {expanded.includes(group.key) ? "Collapse" : "Expand"}
            </span>
          </button>
          {expanded.includes(group.key) && (
            <div className="flex items-start gap-3 overflow-x-auto pb-3">
              {summary.stages.map((stage) => {
                const collapsed = view.collapsedStages.includes(stage.id),
                  count =
                    summary.buckets.find(
                      (b) => b.stageId === stage.id && b.groupKey === group.key,
                    )?.count ?? 0;
                return (
                  <div
                    key={stage.id}
                    className={collapsed ? "w-20 shrink-0" : "w-80 shrink-0"}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const card = dragged.current;
                      dragged.current = null;
                      if (card) void move(card, stage.id);
                    }}
                  >
                    <div
                      className="flex items-center justify-between gap-2 rounded-xl p-3"
                      style={{
                        background: `color-mix(in srgb, ${stage.color} 22%, #fffef9)`,
                        borderTop: `3px solid ${stage.color}`,
                        color: "#302b26",
                      }}
                    >
                      <button
                        title={stage.name}
                        aria-label={
                          collapsed ? `Expand ${stage.name}` : undefined
                        }
                        aria-expanded={!collapsed}
                        onClick={() =>
                          update({
                            collapsedStages: collapsed
                              ? view.collapsedStages.filter(
                                  (id) => id !== stage.id,
                                )
                              : [...view.collapsedStages, stage.id],
                          })
                        }
                      >
                        {collapsed ? "+" : stage.name}
                      </button>
                      <span>{count}</span>
                    </div>
                    {!collapsed && (
                      <Bucket
                        owner={owner ?? ""}
                        stage={stage}
                        group={group.key}
                        stages={summary.stages}
                        query={key}
                        revision={revision}
                        view={view}
                        optimistic={optimistic}
                        totals={financials?.buckets[`${group.key}|${stage.id}`]}
                        count={count}
                        busy={busy}
                        onDrag={(card) => {
                          dragged.current = card;
                        }}
                        onMove={move}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ))}
      {summary && summary.groupPages > 1 && (
        <div className="flex gap-3">
          <button
            disabled={groupPage === 1}
            onClick={() => setGroupPage((p) => p - 1)}
          >
            Previous groups
          </button>
          <span>
            Page {groupPage} of {summary.groupPages}
          </span>
          <button
            disabled={groupPage >= summary.groupPages}
            onClick={() => setGroupPage((p) => p + 1)}
          >
            Next groups
          </button>
        </div>
      )}
      {settings && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/30"
          onClick={() => setSettings(false)}
        >
          <aside
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Pipeline Settings"
            className="h-full w-full max-w-lg overflow-y-auto bg-ivory p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between">
              <h2 className="font-serif text-2xl">Pipeline Settings</h2>
              <button onClick={() => setSettings(false)}>Close</button>
            </div>
            <label className="mt-5 block">
              View name
              <input
                className="mt-1 w-full"
                value={view.name}
                maxLength={60}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label className="my-4 block">
              Card layout
              <select
                value={view.density}
                onChange={(e) =>
                  update({
                    density: e.target.value as SavedPipelineView["density"],
                  })
                }
              >
                <option value="compact">Compact</option>
                <option value="expanded">Expanded</option>
              </select>
            </label>
            <fieldset>
              <legend>Card information</legend>
              {[
                "type",
                "property",
                "value",
                "commission",
                "activity",
                "tags",
              ].map((field) => (
                <label key={field} className="mr-4 inline-flex gap-2">
                  <input
                    type="checkbox"
                    checked={view.fields.includes(field as never)}
                    onChange={(e) =>
                      update({
                        fields: e.target.checked
                          ? [...view.fields, field as never]
                          : view.fields.filter((x) => x !== field),
                      })
                    }
                  />
                  {field}
                </label>
              ))}
            </fieldset>
            <p className="my-3 text-sm text-taupe">
              Agent assignment, priority, appointments and communication status
              are not configured as card fields. SMS is not enabled by these
              settings.
            </p>
            <div className="my-4 flex flex-wrap gap-2">
              <button
                disabled={busy || !view.name.trim()}
                className="btn-primary"
                onClick={() => void saveView()}
              >
                Save view
              </button>
              <button
                onClick={() => setView(initial())}
                className="btn-secondary"
              >
                New view / MyARI default
              </button>
              <Link
                href="/dashboard/settings?tab=brand"
                className="btn-secondary"
              >
                Workspace Brand Kit
              </Link>
            </div>
            <p className="text-sm">
              Resetting a view does not delete stages or move contacts.
            </p>
            <h3 className="my-4 font-serif text-xl">Your stages</h3>
            {summary?.stages.map((stage, index) => (
              <StageSettings
                key={stage.id + stage.version}
                stage={stage}
                index={index}
                stages={summary.stages}
                busy={busy}
                mutate={mutate}
              />
            ))}
            <label className="my-3 block">
              New stage lifecycle
              <select
                value={newLifecycle}
                onChange={(e) =>
                  setNewLifecycle(e.target.value as Stage["system_stage"])
                }
              >
                <option value="cold-lead">Cold lead</option>
                <option value="active-lead">Active lead</option>
                <option value="past-client">Past client</option>
              </select>
            </label>
            <button
              disabled={busy || !summary?.configured}
              className="btn-secondary mt-4"
              onClick={() =>
                void mutate("save", {
                  id: crypto.randomUUID(),
                  expectedVersion: 0,
                  name: `New stage ${Date.now().toString().slice(-5)}`,
                  color: "#9A7B4F",
                  systemStage: newLifecycle,
                }).catch(() => {})
              }
            >
              Add custom stage
            </button>
            <p className="mt-3 text-sm text-taupe">
              A custom stage inherits its original lifecycle. Archiving returns
              cards to that lifecycle; it does not delete contacts or change
              campaign enrollment.
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}
function StageSettings({
  stage,
  index,
  stages,
  busy,
  mutate,
}: {
  stage: Stage;
  index: number;
  stages: Stage[];
  busy: boolean;
  mutate: (action: string, data: unknown) => Promise<unknown>;
}) {
  const [name, setName] = useState(stage.name),
    [color, setColor] = useState(stage.color);
  return (
    <div className="mb-3 rounded-xl bg-white p-3">
      <label>
        Stage name
        <input
          className="w-full"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
      </label>
      <label className="flex items-center justify-between">
        Column color
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-3 text-sm">
        <button
          disabled={busy}
          onClick={() =>
            void mutate("save", {
              id: stage.id,
              expectedVersion: stage.version,
              name,
              color,
              systemStage: stage.system_stage,
            }).catch(() => {})
          }
        >
          Save stage
        </button>
        <button
          disabled={busy || index === 0}
          onClick={() => {
            const reordered = [...stages];
            [reordered[index - 1], reordered[index]] = [
              reordered[index],
              reordered[index - 1],
            ];
            void mutate("reorder", {
              stages: reordered.map((s) => ({ id: s.id, version: s.version })),
            }).catch(() => {});
          }}
        >
          Move earlier
        </button>
        {!stage.is_system && (
          <button
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  "Archive this stage? Contacts stay in their matching MyARI lifecycle. Nothing is deleted.",
                )
              )
                void mutate("archive", {
                  id: stage.id,
                  expectedVersion: stage.version,
                }).catch(() => {});
            }}
          >
            Archive
          </button>
        )}
      </div>
    </div>
  );
}
function Bucket({
  owner,
  stage,
  group,
  stages,
  query,
  revision,
  view,
  optimistic,
  totals,
  count,
  busy,
  onDrag,
  onMove,
}: {
  owner: string;
  stage: Stage;
  group: string;
  stages: Stage[];
  query: string;
  revision: number;
  view: SavedPipelineView;
  optimistic: { card: Card; to: string } | null;
  totals?: Totals;
  count: number;
  busy: boolean;
  onDrag: (card: Card | null) => void;
  onMove: (card: Card, stage: string) => Promise<void>;
}) {
  const ref = useRef<HTMLDivElement>(null),
    [visible, setVisible] = useState(false),
    [page, setPage] = useState(1),
    [cards, setCards] = useState<Card[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setVisible(true);
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    setPage(1);
  }, [query, revision]);
  useEffect(() => {
    if (!visible) return;
    let canceled = false;
    setCards([]);
    setError("");
    const params = new URLSearchParams(query);
    params.set("stageId", stage.id);
    params.set("groupKey", group);
    params.set("page", String(page));
    get(`/api/contacts/pipeline?${params}`)
      .then((data) => {
        if (!canceled && data.ownerId !== owner)
          throw Error("Workspace unavailable. Refresh before retrying.");
        if (!canceled && data.ownerId === owner) setCards(data.contacts);
      })
      .catch((e) => {
        if (!canceled) setError(e.message);
      });
    return () => {
      canceled = true;
    };
  }, [visible, owner, query, stage.id, group, page, revision]);
  const [cardCommissions, setCardCommissions] = useState<
    Record<string, Totals>
  >({});
  useEffect(() => {
    let canceled = false;
    setCardCommissions({});
    if (!cards.length || !view.fields.includes("commission")) return;
    const params = new URLSearchParams(query);
    params.set("groups", JSON.stringify([group]));
    params.set("contactIds", JSON.stringify(cards.map((c) => c.id)));
    get(`/api/contacts/pipeline/financials?${params}`)
      .then((data) => {
        if (!canceled && data.available && data.ownerId === owner)
          setCardCommissions(data.contacts);
      })
      .catch(() => {});
    return () => {
      canceled = true;
    };
  }, [cards, group, query, owner, view.fields]);
  return (
    <div ref={ref} className="min-h-24 space-y-3 pt-3">
      {totals && (
        <div className="rounded-xl bg-white/60 p-3 text-sm">
          <p>
            Potential {money(totals.potential)} · Pending{" "}
            {money(totals.pending)}
          </p>
          <p>
            Earned {money(totals.earned)} · Received {money(totals.received)}
          </p>
          <p className="text-xs text-taupe">
            Net amounts from recorded transactions. Earned and received overlap.
          </p>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {[
        ...cards.filter(
          (card) => !optimistic || card.id !== optimistic.card.id,
        ),
        ...(optimistic?.to === stage.id ? [optimistic.card] : []),
      ].map((card) => (
        <article
          key={card.id}
          draggable={!busy}
          onDragStart={(e) => {
            e.dataTransfer.setData("text/plain", card.id);
            onDrag(card);
          }}
          onDragEnd={() => onDrag(null)}
          className="rounded-xl border border-bronze/15 bg-white p-4 shadow-sm"
        >
          <Link
            href={`/dashboard/contacts/${card.id}`}
            className="font-semibold text-ink"
          >
            {card.first_name} {card.last_name}
          </Link>
          {view.fields.includes("type") && (
            <p className="text-sm text-taupe">{card.lead_type ?? card.type}</p>
          )}
          {view.fields.includes("property") && card.property_address && (
            <p className="mt-2 text-sm">{card.property_address}</p>
          )}
          {view.fields.includes("value") && card.budget != null && (
            <p className="text-sm">Recorded budget: {String(card.budget)}</p>
          )}
          {view.fields.includes("activity") && (
            <p className="text-sm">
              Last activity:{" "}
              {card.last_contacted ?? card.last_engagement_at ?? "Not recorded"}
            </p>
          )}
          {view.fields.includes("tags") && card.tags?.length ? (
            <p className="text-sm text-taupe">{card.tags.join(" · ")}</p>
          ) : null}
          {view.fields.includes("commission") && cardCommissions?.[card.id] && (
            <p className="mt-2 text-sm">
              Potential {money(cardCommissions[card.id].potential)} · Pending{" "}
              {money(cardCommissions[card.id].pending)}
              <br />
              Earned {money(cardCommissions[card.id].earned)} · Received{" "}
              {money(cardCommissions[card.id].received)}
            </p>
          )}
          <label className="mt-3 block text-sm">
            Move to
            <select
              className="mt-1 w-full"
              aria-label={`Move ${card.first_name}`}
              value={stage.id}
              disabled={busy}
              onChange={(e) => void onMove(card, e.target.value)}
            >
              {stages.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {view.density === "expanded" && (
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              <Link href={`/dashboard/contacts/${card.id}`}>
                Details, notes & tasks
              </Link>
              <GrowthContactLink contactId={card.id} />
            </div>
          )}
        </article>
      ))}
      {count === 0 && (
        <p className="p-3 text-sm text-taupe">
          Room for the next relationship.
        </p>
      )}
      {count > 25 && (
        <div className="flex items-center justify-between gap-2 text-sm">
          <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span>
            {page} / {Math.ceil(count / 25)}
          </span>
          <button
            disabled={page >= Math.ceil(count / 25)}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
