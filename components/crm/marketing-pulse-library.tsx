"use client";
import { useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/crm/modal";
import { useWorkspaceBrandIdentity, useWorkspaceBrandStyle } from "@/components/branding/workspace-brand-provider";
import { editorialEdition, WEEKLY_NEWSLETTERS } from "@/lib/marketing/editorial/library";
export function MarketingPulseLibrary({onClose}:{onClose:()=>void}) {
  const [date,setDate]=useState(()=>editorialEdition().date),[week,setWeek]=useState<string|null>(null);
  const edition=editorialEdition(new Date(`${date}T17:00:00Z`));
  const newsletter=WEEKLY_NEWSLETTERS.find(item=>item.id===week)??edition.newsletter;
  const brandStyle=useWorkspaceBrandStyle(), brand=useWorkspaceBrandIdentity();
  return <Modal open title="Your editorial studio" onClose={onClose} footer={<><span className="text-xs text-slate-text">Original education · Review every draft before use.</span><Link className="rounded-lg px-4 py-2 text-sm" style={{background:"var(--workspace-primary,#a77b58)",color:"var(--workspace-on-primary,#000)"}} href={`/dashboard/campaigns?newsletter=${newsletter.id}#campaign-builder`}>Personalize newsletter draft</Link></>}><div style={brandStyle} className="space-y-5">
    <p className="text-sm text-slate-text">Daily ideas and weekly drafts rotate by the New York editorial calendar. They are evergreen education, not breaking news or current market statistics. No AI generation is used.</p>
    <label className="block text-sm">Preview an edition <input type="date" value={date} min="2000-01-01" max="2100-12-31" onChange={e=>{if(e.target.value){setDate(e.target.value);setWeek(null);}}} className="ml-2 rounded-lg border p-2" /></label>
    <section><h3 className="font-serif text-xl">Today&apos;s growth idea</h3><p className="text-sm font-medium">{edition.tip.title}</p><p className="text-sm">{edition.tip.body}</p></section>
    <section><h3 className="font-serif text-xl">A social post worth creating</h3><p className="text-sm font-medium">{edition.social.title}</p><p className="text-sm">{edition.social.body}</p><p className="mt-1 text-xs text-slate-text">This is an original creative brief, not an automatically published post.</p></section>
    <section><h3 className="font-serif text-xl">Your weekly newsletter</h3><label className="text-sm">Choose a draft <select className="my-2 block w-full rounded-lg border p-2" value={newsletter.id} onChange={e=>setWeek(e.target.value)}>{WEEKLY_NEWSLETTERS.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><p className="text-sm">{newsletter.subject}</p><div className="mt-2 rounded-xl border bg-white p-4 text-sm" style={{borderTop:"3px solid var(--workspace-primary,#a77b58)"}}>
      {/* Existing signed private Brand Kit image; do not send to image optimization. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {brand?.logoUrl&&<img src={brand.logoUrl} alt={brand.businessName?`${brand.businessName} logo`:"Your business logo"} referrerPolicy="no-referrer" className="mb-3 max-h-12 max-w-48 object-contain" />}
      {brand?.businessName&&<p className="mb-3 font-serif text-lg">{brand.businessName}</p>}
      <p className="whitespace-pre-wrap">{newsletter.body}</p></div><p className="mt-2 text-xs text-slate-text">Opens the existing plain-text Campaign Builder. Sender merge fields use your saved settings in its personalized preview. Confirm your business name, professional signature, phone and email before activation. Logo and color styling are not embedded into plain-text emails.</p></section>
    <section><h3 className="font-serif text-xl">A stronger conversation</h3><p className="text-sm">{edition.conversion.body}</p></section>
    <section><h3 className="font-serif text-xl">Stay meaningfully connected</h3><p className="text-sm">{edition.pastClient.body}</p></section>
    <section><h3 className="font-serif text-xl">Make room for good work</h3><p className="text-sm">{edition.productivity.body}</p></section>
    <section><h3 className="font-serif text-xl">{edition.seasonal[0]} inspiration</h3><p className="text-sm font-medium">{edition.seasonal[1]}</p><p className="text-sm">{edition.seasonal[2]}</p></section>
    {edition.holidayIdeas.length>0&&<section><h3 className="font-serif text-xl">US calendar inspiration</h3><p className="text-xs text-slate-text">Choose only observances appropriate for your audience; verify local events independently.</p>{edition.holidayIdeas.map(item=><p key={item.name} className="my-2 text-sm"><strong>{item.name} · {item.date}</strong><br/>{item.idea}</p>)}</section>}
  </div></Modal>;
}
