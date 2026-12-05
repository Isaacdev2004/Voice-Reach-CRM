"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useContacts, type ApiContact } from "@/lib/hooks/use-contacts";
import {
  CONTACT_SEGMENT_TABS,
  type ContactSegment,
} from "@/lib/contacts/lifecycle";
import { notifyContactsChanged } from "@/lib/contacts/change-events";
import type { PipelineStage } from "@/lib/contacts/pipeline";

export function ContactPipeline({
  query,
  segment,
}: {
  query: string;
  segment: ContactSegment;
}) {
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const dragged = useRef<ApiContact | null>(null);
  async function move(contact: ApiContact, stage: PipelineStage) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setNotice("Saving stage…");
    try {
      const response = await fetch(`/api/contacts/${contact.id}/stage`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ stage, expectedType: contact.type ?? null }),
      });
      const result = await response.json();
      if (
        !response.ok ||
        result.success !== true ||
        result.contact?.id !== contact.id
      )
        throw Error(result.error || "Stage could not be confirmed.");
      setNotice(
        "Stage saved. No messages were sent and no contacts were enrolled.",
      );
      notifyContactsChanged();
    } catch (e) {
      setNotice("");
      setError(
        e instanceof Error
          ? e.message
          : "Stage could not be saved. Refresh before retrying.",
      );
    } finally {
      locked.current = false;
      setBusy(false);
      dragged.current = null;
    }
  }
  return (
    <section aria-label="Contact pipeline" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-ink">
            Your relationship pipeline
          </h2>
          <p className="mt-1 text-sm text-taupe">
            New contacts begin in Cold leads. Drag a card or use its Stage
            control. Counts reflect your current filters.
          </p>
        </div>
      </div>
      {segment !== "all" && (
        <p className="rounded-xl bg-champagne p-3 text-sm">
          Showing {CONTACT_SEGMENT_TABS.find((s) => s.id === segment)?.label}.
          Choose All stages above to see your full pipeline, including new
          contacts.
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-ink">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-champagne p-3 text-ink">
          {error}
        </p>
      )}
      <p className="text-sm text-taupe lg:hidden">
        Swipe between stages. Use each card’s Stage control to move a contact.
      </p>
      <div
        className={`flex min-w-0 snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:grid lg:overflow-visible ${segment === "all" ? "lg:grid-cols-3" : "lg:grid-cols-1"}`}
      >
        {CONTACT_SEGMENT_TABS.filter((s) => s.id !== "all").map((stage) => (
          <PipelineColumn
            key={stage.id}
            stage={stage.id as PipelineStage}
            label={stage.label}
            query={query}
            visible={segment === "all" || segment === stage.id}
            busy={busy}
            onMove={move}
            onDrag={(c) => {
              dragged.current = c;
            }}
            onDrop={(stage) => {
              const c = dragged.current;
              if (c) void move(c, stage);
            }}
          />
        ))}
      </div>
    </section>
  );
}
function PipelineColumn({
  stage,
  label,
  query,
  visible,
  busy,
  onMove,
  onDrag,
  onDrop,
}: {
  stage: PipelineStage;
  label: string;
  query: string;
  visible: boolean;
  busy: boolean;
  onMove: (c: ApiContact, s: PipelineStage) => Promise<void>;
  onDrag: (c: ApiContact | null) => void;
  onDrop: (s: PipelineStage) => void;
}) {
  const [page, setPage] = useState(1);
  const params = new URLSearchParams(query);
  params.set("segment", stage);
  params.set("page", String(page));
  params.set("pageSize", "20");
  const { contacts, meta, loading, error, refresh } = useContacts(
    undefined,
    "all",
    "all",
    params.toString(),
    visible,
  );
  if (!visible) return null;
  return (
    <section
      aria-label={`${label} column`}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(stage);
      }}
      className="max-h-[70vh] w-72 min-w-0 max-w-full shrink-0 snap-start overflow-y-auto rounded-2xl border border-outline-variant/20 bg-cream p-4 lg:w-auto"
    >
      <header className="sticky top-0 z-10 mb-4 flex items-center justify-between gap-3 bg-cream pb-3">
        <h3 className="font-serif text-xl">{label}</h3>
        <span
          aria-label={`${label} count`}
          className="rounded-full bg-white px-3 py-1 text-sm"
        >
          {loading || error ? "—" : (meta?.filtered ?? "—")}
        </span>
      </header>
      {loading ? (
        <p role="status">Loading contacts…</p>
      ) : error ? (
        <div role="alert">
          <p>Contacts unavailable.</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="underline"
          >
            Retry {label}
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {contacts.map((c) => (
              <article
                key={c.id}
                draggable={!busy}
                onDragStart={(e) => {
                  onDrag(c);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", c.id);
                }}
                onDragEnd={() => onDrag(null)}
                className="min-w-0 rounded-xl border border-outline-variant/15 bg-white p-4 shadow-sm"
              >
                <Link
                  href={`/dashboard/contacts/${c.id}`}
                  className="block break-words font-semibold text-ink underline-offset-4 hover:underline"
                >
                  {c.first_name} {c.last_name}
                </Link>
                {c.type && (
                  <p className="mt-1 break-words text-sm text-taupe">
                    {c.type}
                  </p>
                )}
                <p className="mt-2 break-all text-sm">
                  {c.email || c.phone || "No contact details recorded"}
                </p>
                {(c.category || c.preferred_area) && (
                  <p className="mt-1 break-words text-sm text-taupe">
                    {[c.category, c.preferred_area].filter(Boolean).join(" · ")}
                  </p>
                )}
                <label className="mt-3 block text-sm">
                  Stage for {c.first_name} {c.last_name}
                  <select
                    aria-label={`Stage for ${c.first_name} ${c.last_name ?? ""}`.trim()}
                    value={stage}
                    disabled={busy}
                    onChange={(e) =>
                      void onMove(c, e.target.value as PipelineStage)
                    }
                    className="mt-1 w-full min-w-0 rounded-lg border border-outline-variant/30 bg-ivory p-2"
                  >
                    {CONTACT_SEGMENT_TABS.filter((s) => s.id !== "all").map(
                      (s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ),
                    )}
                  </select>
                </label>
              </article>
            ))}
          </div>
          {!contacts.length && (
            <p className="rounded-xl bg-white p-4 text-sm text-taupe">
              No contacts in this stage match your filters.
            </p>
          )}
          {meta && (meta.pages ?? 1) > 1 && (
            <nav
              aria-label={`${label} pages`}
              className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <button
                disabled={busy || (meta.page ?? 1) <= 1}
                onClick={() => setPage((meta.page ?? 1) - 1)}
              >
                Previous
              </button>
              <span>
                {meta.page} / {meta.pages}
              </span>
              <button
                disabled={busy || (meta.page ?? 1) >= (meta.pages ?? 1)}
                onClick={() => setPage((meta.page ?? 1) + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
