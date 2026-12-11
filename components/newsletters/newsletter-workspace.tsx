"use client";
import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import Image from "next/image";
import { Modal } from "@/components/crm/modal";
import { useSearchParams } from "next/navigation";
import { CampaignBuilderPage } from "@/components/pages/stitch/CampaignBuilderPage";
import { WorkspaceBusinessLogo } from "@/components/branding/workspace-brand-provider";
import { WEEKLY_NEWSLETTERS, editorialEdition } from "@/lib/marketing/editorial/library";
import { newsletterTopic } from "@/lib/marketing/editorial/newsletter-topics";
import type { LibraryCampaign } from "@/lib/campaigns/library-data";
import "./newsletter-workspace.css";

export function NewsletterWorkspace() {
  const { user, isLoaded } = useUser();
  return isLoaded && user ? <OwnerNewsletters key={user.id} /> : <p role="status">Opening your newsletter studio…</p>;
}
const editionImages = [
  "/brand/heroes/financing-interior.png",
  "/brand/heroes/calendar-home-office.png",
  "/brand/heroes/property-dining-room.png",
  "/brand/heroes/properties-hero.png",
  "/brand/heroes/tasks-home-office.png",
  "/brand/heroes/settings-office.png",
];
const topicImages: Record<string, string> = {
  "Market literacy": "/brand/heroes/activity-workspace.png",
  "Past client engagement": "/brand/campaigns/editorial/garden-flowers.webp",
  "Homeownership & lifestyle": "/brand/heroes/dashboard-interior.jpg",
};
const PAGE_SIZE = 9;

function editionImage(edition: (typeof WEEKLY_NEWSLETTERS)[number]) {
  return topicImages[newsletterTopic(edition.id)] ??
    editionImages[WEEKLY_NEWSLETTERS.indexOf(edition) % editionImages.length] ??
    editionImages[0];
}

function OwnerNewsletters() {
  const search = useSearchParams();
  const editing = search.has("newsletter") || search.has("edit") || search.get("editor") === "1";
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<(typeof WEEKLY_NEWSLETTERS)[number] | null>(null);
  const [topic, setTopic] = useState("All topics");
  const [drafts, setDrafts] = useState<LibraryCampaign[]>([]);
  const [draftError, setDraftError] = useState(false);
  const [draftLoading, setDraftLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (editing) return;
    const controller = new AbortController();
    setDraftLoading(true); setDraftError(false);
    void fetch("/api/campaigns/library", { signal: controller.signal, cache: "no-store" }).then(async r => {
      const data = await r.json();
      if (!r.ok || !Array.isArray(data.campaigns)) throw Error();
      if (!controller.signal.aborted) setDrafts(data.campaigns.filter((c: LibraryCampaign) => c.status === "draft" && (c.editorKind === "newsletter" || c.name?.startsWith("Newsletter draft") || c.description?.startsWith("Original MyARI educational newsletter"))));
    }).catch(() => { if (!controller.signal.aborted) setDraftError(true); }).finally(() => { if (!controller.signal.aborted) setDraftLoading(false); });
    return () => controller.abort();
  }, [retry, editing]);
  if (editing) return <div className="newsletter-workspace"><header className="newsletter-heading"><p>THE NEWSLETTER STUDIO</p><h1>Make a meaningful connection.</h1><Link href="/dashboard/newsletters">Browse newsletters</Link></header><details className="newsletter-note"><summary>Your Brand Kit &amp; delivery preview</summary><WorkspaceBusinessLogo /><p>This workspace uses your saved Brand Kit. This editorial presentation does not become HTML email: outgoing campaign email is currently plain text. Use the editor’s personalized preview to check your saved professional information and merge fields. Saving creates a draft only.</p></details><CampaignBuilderPage newsletterMode /></div>;
  const current = editorialEdition().newsletter;
  const topics = ["All topics", ...new Set(WEEKLY_NEWSLETTERS.map(n => newsletterTopic(n.id)))];
  const filtered = WEEKLY_NEWSLETTERS.filter(n => (topic === "All topics" || newsletterTopic(n.id) === topic) && `${n.title} ${n.body}`.toLowerCase().includes(query.toLowerCase()));
  const href = (id: string) => `/dashboard/newsletters?newsletter=${encodeURIComponent(id)}`;
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <div className="newsletter-workspace">
      <header className="newsletter-heading newsletter-hero">
        <div className="newsletter-hero-image"><Image src="/brand/heroes/notes-botanical-office.png" alt="" fill sizes="(max-width: 650px) 80vw, 58vw" /></div>
        <div className="newsletter-hero-copy">
          <p className="newsletter-eyebrow">The Newsletter Studio</p>
          <h1>Stay <em>meaningfully</em> connected.</h1>
          <p>Thoughtful, professional newsletters that keep you top of mind, add value, and strengthen client relationships.</p>
        </div>
      </header>
      <section className="newsletter-feature" aria-labelledby="featured-edition">
        <div className="newsletter-feature-image"><Image src={editionImage(current)} alt="" fill sizes="(max-width: 560px) 95vw, 34vw" /></div>
        <div className="newsletter-feature-copy">
          <p className="newsletter-eyebrow">This week’s evergreen edition</p>
          <h2 id="featured-edition">{current.title}</h2>
          <p>{current.body.split("\n")[2]}</p>
          <div className="newsletter-actions">
            <Link className="newsletter-primary" href={href(current.id)}>Personalize this week’s newsletter</Link>
            <button className="newsletter-secondary" onClick={() => setPreview(current)}>Preview</button>
          </div>
        </div>
      </section>
      <section aria-labelledby="newsletter-manage">
        <h2 id="newsletter-manage">Create &amp; Manage Your Newsletters</h2>
        <nav className="newsletter-controls" aria-label="Newsletter library">
          <label>Search newsletters<input value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} type="search" /></label>
          <label>Browse by topic<select value={topic} onChange={event => { setTopic(event.target.value); setPage(1); }}>{topics.map(item => <option key={item}>{item}</option>)}</select></label>
          <Link className="newsletter-primary" href={href("custom")}>Create your own newsletter</Link>
          <a className="newsletter-secondary" href="#newsletter-drafts">My Drafts</a>
          <a className="newsletter-secondary" href="#newsletter-editions" onClick={() => { setQuery(""); setTopic("All topics"); setPage(1); }}>Browse all 52 newsletters</a>
        </nav>
      </section>
      <section aria-labelledby="newsletter-drafts">
        <h2 id="newsletter-drafts">My Drafts</h2>
        {draftLoading ? <p role="status">Loading saved drafts…</p> : draftError ? (
          <p role="alert">Saved drafts could not be loaded. <button onClick={() => setRetry(value => value + 1)}>Retry</button></p>
        ) : drafts.length ? (
          <ul className="newsletter-drafts">{drafts.map(draft => (
            <li key={draft.id}>
              <div><h3>{draft.name}</h3><p>Draft{draft.updated_at && <> · Updated {new Date(draft.updated_at).toLocaleDateString()}</>}</p></div>
              <Link className="newsletter-secondary" aria-label={`Continue editing ${draft.name}`} href={`/dashboard/newsletters?edit=${encodeURIComponent(draft.id)}`}>Continue editing</Link>
            </li>
          ))}</ul>
        ) : <p>Your saved newsletter drafts will appear here.</p>}
      </section>
      <section aria-labelledby="newsletter-editions">
        <h2 id="newsletter-editions">The newsletter library</h2>
        <p role="status">{filtered.length} {filtered.length === 1 ? "edition" : "editions"} · Evergreen education · No AI add-on required</p>
        <div className="newsletter-grid">{visible.map(edition => (
          <article key={edition.id}>
            <div className="newsletter-card-image"><Image src={editionImage(edition)} alt="" fill sizes="(max-width: 560px) 95vw, (max-width: 850px) 46vw, 30vw" /></div>
            <div className="newsletter-card-copy">
              <small>{newsletterTopic(edition.id)}</small>
              <h3>{edition.title}</h3>
              <p>{edition.body.split("\n")[2]}</p>
              <div className="newsletter-actions">
                <button className="newsletter-secondary" aria-label={`Preview ${edition.title}`} onClick={() => setPreview(edition)}>Preview</button>
                <Link aria-label={`Personalize ${edition.title}`} href={href(edition.id)}>Personalize newsletter <span aria-hidden="true">→</span></Link>
              </div>
            </div>
          </article>
        ))}</div>
        {!filtered.length && <p>No editions match. Try another topic or search.</p>}
        {pageCount > 1 && (
          <nav className="newsletter-pagination" aria-label="Newsletter pages">
            <button className="newsletter-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span role="status">Page {page} of {pageCount}</span>
            <button className="newsletter-secondary" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next</button>
          </nav>
        )}
      </section>
      {preview && (
        <Modal open onClose={() => setPreview(null)} title={preview.title} description={newsletterTopic(preview.id)} useSelectedBrandKit size="lg"
          footer={<Link className="newsletter-primary" href={href(preview.id)}>Personalize newsletter</Link>}>
          <p className="newsletter-editor-copy">{preview.body}</p>
        </Modal>
      )}
    </div>
  );
}
