"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ErrorNotice, LoadingState, PageHeader, StatusBadge } from "@/shared/components/AdminPrimitives";
import { useAsyncPage } from "@/shared/hooks/useAsyncPage";
import { adminAd, createAd, deleteAd, eventReviews, updateAd, type AdInput, type AdminAd, type EventReviewItem } from "@/shared/lib/api/admin";
import { uploadAdBanner } from "@/shared/lib/supabase/event-media";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const emptyAd: AdInput = { advertiser: "", title: "", description: "", imageUrl: "", websiteUrl: "", instagram: "", whatsapp: "", youtube: "", links: [], placeName: "", address: "", mapUrl: "", startsOn: "", endsOn: "", displayCount: 1, draft: false, eventIds: [] };

function eventDateRange(eventIds: string[], events: EventReviewItem[]): Partial<Pick<AdInput, "startsOn" | "endsOn">> {
  const dates = events.filter((event) => eventIds.includes(event.id)).flatMap((event) => event.days.map((day) => day.date)).sort();
  return dates.length ? { startsOn: dates[0], endsOn: dates[dates.length - 1] } : {};
}

export default function AdPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const load = useCallback((signal: AbortSignal) => (isNew ? Promise.resolve({ success: true, message: "", data: null } as never) : adminAd(id, { signal })), [id, isNew]);
  const { data: ad, state, error } = useAsyncPage<AdminAd>(load, `ad-${id}`, "Ad could not be loaded");
  return (
    <>
      <div className="detail-back"><Link href="/ads"><ArrowLeft size={14} /> Ads</Link></div>
      {isNew ? <AdForm key="new" ad={null} /> : <>
        {state === "loading" && <LoadingState label="Loading ad…" />}
        {state === "error" && <ErrorNotice message={error} />}
        {state === "ready" && ad && <AdForm key={ad.id} ad={ad} />}
      </>}
    </>
  );
}

function AdForm({ ad }: { ad: AdminAd | null }) {
  const router = useRouter();
  const [form, setForm] = useState<AdInput>(ad ? { advertiser: ad.advertiser, title: ad.title, description: ad.description, imageUrl: ad.imageUrl, websiteUrl: ad.websiteUrl, instagram: ad.instagram, whatsapp: ad.whatsapp, youtube: ad.youtube, links: ad.links, placeName: ad.placeName, address: ad.address, mapUrl: ad.mapUrl, startsOn: ad.startsOn, endsOn: ad.endsOn, displayCount: ad.displayCount || 1, draft: ad.draft, eventIds: ad.events.map((event) => event.id) } : { ...emptyAd, startsOn: today(), endsOn: today() });
  const [events, setEvents] = useState<EventReviewItem[]>([]);
  const [eventSearch, setEventSearch] = useState("");
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    void eventReviews({ status: "published", limit: 100 }).then((result) => {
      if (!active) return;
      setEventsLoading(false);
      if (result.success && result.data) {
        const items = result.data.items;
        setEvents(items);
        setForm((current) => ({ ...current, ...eventDateRange(current.eventIds, items) }));
      }
      else setEventsError(result.message || "Approved events could not be loaded.");
    }).catch(() => {
      if (!active) return;
      setEventsLoading(false);
      setEventsError("Approved events could not be loaded.");
    });
    return () => { active = false; };
  }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pickFile = (next: File | null) => { setFile(next); setPreview(next ? URL.createObjectURL(next) : ""); };

  const set = <K extends keyof AdInput>(key: K, value: AdInput[K]) => setForm((current) => ({ ...current, [key]: value }));
  const nameOf = (eventId: string) => events.find((event) => event.id === eventId)?.name ?? ad?.events.find((event) => event.id === eventId)?.name ?? "Event";
  const candidates = events.filter((event) => !form.eventIds.includes(event.id) && event.name.toLowerCase().includes(eventSearch.trim().toLowerCase())).slice(0, 8);
  const chooseEvents = (eventIds: string[]) => setForm((current) => ({ ...current, eventIds, ...eventDateRange(eventIds, events) }));

  async function save(draft: boolean) {
    setBusy(true); setMessage(null);
    try {
      const imageUrl = file ? await uploadAdBanner(file) : form.imageUrl;
      const body: AdInput = { ...form, imageUrl, draft, links: form.links.filter((link) => link.label.trim() || link.url.trim()) };
      const result = ad ? await updateAd(ad.id, body) : await createAd(body);
      if (!result.success || !result.data) { setMessage({ kind: "danger", text: result.message || "The ad could not be saved" }); return; }
      if (!ad) { router.replace(`/ads/${result.data.id}`); return; }
      set("imageUrl", imageUrl); pickFile(null); set("draft", draft);
      setMessage({ kind: "success", text: draft ? "Draft saved." : "Ad saved." });
    } catch (e) {
      setMessage({ kind: "danger", text: e instanceof Error ? e.message : "The ad could not be saved" });
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!ad || !window.confirm("Delete this ad? Visitors will stop seeing it.")) return;
    setBusy(true);
    const result = await deleteAd(ad.id);
    setBusy(false);
    if (!result.success) { setMessage({ kind: "danger", text: result.message || "The ad could not be deleted" }); return; }
    router.replace("/ads");
  }

  const banner = preview || form.imageUrl;
  const ready = form.advertiser.trim() && form.title.trim() && banner && form.startsOn && form.endsOn;
  return (
    <>
      <PageHeader kicker="Ads" title={ad ? ad.title : "New ad"} description="What visitors see, where a tap goes, which events show it, and when." action={ad ? <StatusBadge value={ad.status} /> : undefined} />
      {message && <div className={`notice notice-${message.kind}`} role={message.kind === "danger" ? "alert" : "status"} style={{ marginTop: 18 }}>{message.text}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 320px", gap: 24, marginTop: 18, alignItems: "start" }}>
        <div style={{ display: "grid", gap: 16 }}>
          <section className="card" style={{ padding: 20, display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>What visitors see</h2>
            <label className="form-label">Advertiser<input className="text-input" value={form.advertiser} maxLength={100} onChange={(e) => set("advertiser", e.target.value)} /></label>
            <label className="form-label">Title<input className="text-input" value={form.title} maxLength={100} onChange={(e) => set("title", e.target.value)} /><small>Shown on the card. Keep it under 60 characters.</small></label>
            <label className="form-label">Description<input className="text-input" value={form.description} maxLength={500} onChange={(e) => set("description", e.target.value)} /></label>
            <label className="form-label">Banner image<input className="text-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => pickFile(e.target.files?.[0] ?? null)} /><small>{file ? file.name : "16:9, at least 1200 × 675. JPG, PNG or WebP, up to 10 MB."}</small></label>
          </section>

          <section className="card" style={{ padding: 20, display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>Rotation</h2>
            <label className="form-label">Times paid per tranche<input className="text-input" type="number" min={1} max={100} step={1} value={form.displayCount} onChange={(e) => set("displayCount", Math.max(1, Math.min(100, Number(e.target.value) || 1)))} /></label>
            <small className="caption">Each paid placement is shown for 30 seconds. After all paid placements have shown once, the tranche repeats until the event ends.</small>
          </section>

          <section className="card" style={{ padding: 20, display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>Where a tap goes</h2>
            <p className="caption" style={{ margin: 0 }}>The ad page lists every link you add.</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label className="form-label">Website<input className="text-input" value={form.websiteUrl} placeholder="https://…" onChange={(e) => set("websiteUrl", e.target.value)} /></label>
              <label className="form-label">Instagram<input className="text-input" value={form.instagram} placeholder="@handle" onChange={(e) => set("instagram", e.target.value)} /></label>
              <label className="form-label">WhatsApp or phone<input className="text-input" value={form.whatsapp} placeholder="+91 98765 43210" onChange={(e) => set("whatsapp", e.target.value)} /></label>
              <label className="form-label">YouTube<input className="text-input" value={form.youtube} placeholder="https://youtube.com/@…" onChange={(e) => set("youtube", e.target.value)} /></label>
            </div>
            {form.links.map((link, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: 8 }}>
              <input className="text-input" value={link.label} placeholder="Name, e.g. Facebook" aria-label="Link name" onChange={(e) => set("links", form.links.map((item, i) => (i === index ? { ...item, label: e.target.value } : item)))} />
              <input className="text-input" value={link.url} placeholder="https://…" aria-label="Link address" onChange={(e) => set("links", form.links.map((item, i) => (i === index ? { ...item, url: e.target.value } : item)))} />
              <button className="secondary-button" type="button" aria-label="Remove link" onClick={() => set("links", form.links.filter((_, i) => i !== index))}><X size={14} /></button>
            </div>)}
            {form.links.length < 8 && <button className="secondary-button" type="button" style={{ justifySelf: "start" }} onClick={() => set("links", [...form.links, { label: "", url: "" }])}><Plus size={14} /> Add another link (Facebook, X, LinkedIn…)</button>}
          </section>

          <section className="card" style={{ padding: 20, display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>Location</h2>
            <label className="form-label">Place name<input className="text-input" value={form.placeName} maxLength={120} onChange={(e) => set("placeName", e.target.value)} /></label>
            <label className="form-label">Address<input className="text-input" value={form.address} maxLength={300} onChange={(e) => set("address", e.target.value)} /></label>
            <label className="form-label">Map link (optional)<input className="text-input" value={form.mapUrl} placeholder="https://maps.app.goo.gl/…" onChange={(e) => set("mapUrl", e.target.value)} /></label>
          </section>

          <section className="card" style={{ padding: 20, display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>Where and when</h2>
            <div>
              <div className="caption" style={{ fontWeight: 800, marginBottom: 6 }}>Events</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {form.eventIds.map((eventId) => <span key={eventId} className="pill">{nameOf(eventId)} <button type="button" aria-label={`Remove ${nameOf(eventId)}`} style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0 }} onClick={() => chooseEvents(form.eventIds.filter((value) => value !== eventId))}><X size={12} /></button></span>)}
                {form.eventIds.length === 0 && <span className="caption">No events picked yet.</span>}
              </div>
              <input className="text-input" style={{ width: "100%", marginTop: 8 }} value={eventSearch} onChange={(e) => setEventSearch(e.target.value)} placeholder="Search approved events to add" aria-label="Search approved events" />
              <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                {eventsLoading ? <span className="caption">Loading approved events…</span> : eventsError ? <span className="caption" style={{ color: "#B42318" }}>{eventsError}</span> : candidates.length === 0 ? <span className="caption">{eventSearch.trim() ? "No approved event matches." : "All approved events are already selected."}</span> : candidates.map((event) => <button key={event.id} type="button" className="secondary-button" style={{ justifyContent: "space-between", textAlign: "left" }} onClick={() => { chooseEvents([...form.eventIds, event.id]); setEventSearch(""); }}><span><Plus size={12} /> {event.name}</span><span className="caption">{event.venueName}</span></button>)}
              </div>
              <small className="caption">Only approved events can be picked. The ad runs for the entire selected event and shows on its event page and stall search.</small>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label className="form-label">Starts<input className="text-input" type="date" value={form.startsOn} readOnly aria-readonly="true" /></label>
              <label className="form-label">Ends<input className="text-input" type="date" value={form.endsOn} readOnly aria-readonly="true" /></label>
            </div>
          </section>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="primary-button" type="button" disabled={busy || !ready} onClick={() => void save(false)}>{busy ? "Saving…" : ad && !ad.draft ? "Save changes" : "Publish ad"}</button>
            <button className="secondary-button" type="button" disabled={busy || !ready} onClick={() => void save(true)}>Save draft</button>
            {ad && <button className="danger-button" type="button" disabled={busy} onClick={() => void remove()}><Trash2 size={14} /> Delete</button>}
          </div>
        </div>

        <aside style={{ position: "sticky", top: 16 }}>
          <div className="caption" style={{ fontWeight: 800, marginBottom: 8 }}>PREVIEW · EVENT PAGE</div>
          <div style={{ background: "#0E0F12", borderRadius: 24, padding: 14, color: "#fff" }}>
            <div style={{ background: "#17191E", border: "1px solid #2A2D35", borderRadius: 18, overflow: "hidden" }}>
              <div style={{ position: "relative", height: 120, background: "#1F2228" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {banner ? <img src={banner} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
                <span style={{ position: "absolute", left: 10, top: 10, height: 22, padding: "0 9px", borderRadius: 11, background: "rgba(14,15,18,.72)", color: "#E4E6EB", fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center" }}>Sponsored</span>
              </div>
              <div style={{ padding: "10px 12px 12px" }}>
                <div style={{ fontSize: 15, fontWeight: 800 }}>{form.title || "Your title"}</div>
                <div style={{ fontSize: 12, color: "#A0A5B0", lineHeight: 1.45, marginTop: 3 }}>{form.description || "A short line about the ad."}</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#FF8A6B", marginTop: 8 }}>Learn more ›</div>
              </div>
            </div>
          </div>
          <p className="caption" style={{ marginTop: 10 }}>Visitors always see a &quot;Sponsored&quot; label. With several ads on an event, they take turns every 30 seconds.</p>
        </aside>
      </div>
    </>
  );
}
