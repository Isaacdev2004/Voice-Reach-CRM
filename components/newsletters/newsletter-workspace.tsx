"use client";
import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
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
function OwnerNewsletters() {
  const search = useSearchParams();
  const editing = search.has("newsletter") || search.has("edit") || search.get("editor") === "1";
  const [query, setQuery] = useState("");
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
  return <div className="newsletter-workspace"><header className="newsletter-heading"><p>THE NEWSLETTER STUDIO</p><h1>Stay meaningfully connected.</h1><p>Thoughtful words. Your professional touch.</p></header>
    <section className="newsletter-feature"><div><small>THIS WEEK’S EVERGREEN EDITION</small><h2>{current.title}</h2><p>Original educational content—not live market news. Personalize it, preview and save a draft.</p><Link className="newsletter-primary" href={href(current.id)}>Personalize this week’s newsletter</Link></div><WorkspaceBusinessLogo /></section>
    <nav className="newsletter-controls" aria-label="Newsletter library"><label>Search newsletters<input value={query} onChange={e => setQuery(e.target.value)} type="search" /></label><label>Browse by topic<select value={topic} onChange={e => setTopic(e.target.value)}>{topics.map(t => <option key={t}>{t}</option>)}</select></label><Link className="newsletter-primary" href={href("custom")}>Create your own newsletter</Link></nav>
    <section aria-labelledby="newsletter-drafts"><h2 id="newsletter-drafts">Resume a newsletter draft</h2>{draftLoading ? <p role="status">Loading saved drafts…</p> : draftError ? <p role="alert">Saved drafts could not be loaded. <button onClick={() => setRetry(n => n + 1)}>Retry</button></p> : drafts.length ? <ul>{drafts.map(d => <li key={d.id}><Link href={`/dashboard/newsletters?edit=${encodeURIComponent(d.id)}`}>{d.name}</Link></li>)}</ul> : <p>Your saved newsletter drafts will appear here.</p>}</section>
    <section aria-labelledby="newsletter-editions"><h2 id="newsletter-editions">Browse all 52 newsletters</h2><p>{filtered.length} {filtered.length === 1 ? "edition" : "editions"} · Evergreen education · No AI add-on required for prewritten content</p><div className="newsletter-grid">{filtered.map(n => <article key={n.id}><small>{newsletterTopic(n.id)}</small><h3>{n.title}</h3><p>{n.body.split("\n")[2]}</p><Link href={href(n.id)}>Personalize newsletter <span aria-hidden="true">→</span></Link></article>)}</div>{!filtered.length && <p>No editions match. Try another topic or search.</p>}</section>
  </div>;
}
