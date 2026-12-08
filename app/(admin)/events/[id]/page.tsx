"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarDays, Check, Save, Users } from "lucide-react";
import { useCallback, useState } from "react";
import { ErrorNotice, LoadingState, PageHeader, StatusBadge, formatDate } from "@/shared/components/AdminPrimitives";
import { useAsyncPage } from "@/shared/hooks/useAsyncPage";
import { approveEvent, eventReview, sendBackEvent, updateAdminEvent, updateAdminEventDays, type EventDay, type EventReviewDetail } from "@/shared/lib/api/admin";
import { uploadEventMedia } from "@/shared/lib/supabase/event-media";

const checklist = ["Looks like a real event", "Dates and venue are clear", "Photos and description are suitable", "Organizer can be reached"];
const sendBackReasons = ["Dates unclear", "Venue missing", "Photos unsuitable", "Description unclear", "Looks like spam", "Other"];

function dayLine(day: { date: string; opens: string; closes: string }) {
  const date = new Date(`${day.date}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return `${date} · ${day.opens} – ${day.closes}`;
}

export default function EventReviewPage() {
  const { id } = useParams<{ id: string }>();
  const load = useCallback((signal: AbortSignal) => eventReview(id, { signal }), [id]);
  const { data: event, state, error, refresh } = useAsyncPage<EventReviewDetail>(load, `event-review-${id}`, "Event could not be loaded");

  return (
    <>
      <div className="detail-back"><Link href="/events"><ArrowLeft size={14} /> Events</Link></div>
      {state === "loading" && <LoadingState label="Loading event…" />}
      {state === "error" && <ErrorNotice message={error} />}
      {state === "ready" && event && <ReviewBody event={event} onDecided={refresh} />}
    </>
  );
}

function ReviewBody({ event, onDecided }: { event: EventReviewDetail; onDecided: () => void }) {
  const [checks, setChecks] = useState<boolean[]>(checklist.map(() => false));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const [sendingBack, setSendingBack] = useState(false);
  const canDecide = event.status === "in_review";

  async function approve() {
    setBusy(true);
    setMessage(null);
    const result = await approveEvent(event.id, { note });
    setBusy(false);
    if (!result.success) return setMessage({ kind: "danger", text: result.message || "The event could not be approved" });
    setMessage({ kind: "success", text: "Event approved and published." });
    onDecided();
  }

  return (
    <>
      <PageHeader kicker="Event approval" title={event.name} description={`Organizer: ${event.organizerName}`} action={<StatusBadge value={event.status} />} />
      {message && <div className={`notice notice-${message.kind}`} role={message.kind === "danger" ? "alert" : "status"} style={{ marginTop: 18 }}>{message.text}</div>}
      {event.status === "rejected" && event.reviewNote && <div className="notice notice-warning" style={{ marginTop: 18 }}>Sent back with: {event.reviewNote}</div>}
      <section className="metric-grid" style={{ marginTop: 18 }}>
        <div className="metric-card"><div className="metric-label"><span>Stalls entered</span><Users size={16} /></div><div className="metric-value">{event.metrics.sellerCount}</div><div className="metric-detail">{event.metrics.approvedSellerCount} approved</div></div>
        <div className="metric-card"><div className="metric-label"><span>Buyers coming</span><Users size={16} /></div><div className="metric-value">{event.metrics.expectedPeople}</div><div className="metric-detail">{event.metrics.visitorPlans} visit plans</div></div>
      </section>
      <AdminEventEditor event={event} onSaved={onDecided} onError={(text) => setMessage({ kind: "danger", text })} />
      <div className="detail-grid">
        <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
          <section className="card">
            <h2 className="card-title">About</h2>
            {event.coverImageUrl && <img src={event.coverImageUrl} alt="" style={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 14, marginTop: 14 }} />}
            {event.photos.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>{event.photos.map((url) => <img key={url} src={url} alt="" style={{ width: 72, height: 54, objectFit: "cover", borderRadius: 10 }} />)}</div>}
            <p className="card-description" style={{ marginTop: 14 }}>{event.description || "No description."}</p>
            <div className="detail-list">
              {event.days.map((day, index) => <div key={day.id ?? day.date}><span>Day {index + 1}</span><strong>{dayLine(day)}</strong></div>)}
              <div><span>Venue</span><strong>{event.venueName || "Not set"}</strong></div>
              {event.venueAddress && <div><span>Address</span><strong>{event.venueAddress}</strong></div>}
              <div><span>Stall layout</span><strong>{event.layoutImageUrl ? <a className="table-link" href={event.layoutImageUrl} target="_blank" rel="noreferrer">View layout</a> : "Not uploaded"}</strong></div>
              <div><span>Prices</span><strong>{event.showPrices ? "Shown to visitors" : "Hidden from visitors"}</strong></div>
            </div>
          </section>
        </div>
        <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
          <section className="card">
            <h2 className="card-title">Organizer</h2>
            <div className="detail-list">
              <div><span>Name</span><strong>{event.organizerName}</strong></div>
              <div><span>Account since</span><strong>{event.organizerSince}</strong></div>
              <div><span>Earlier events</span><strong>{event.organizerEventsRun === 0 ? "First event" : event.organizerEventsRun}</strong></div>
              <div><span>Submitted</span><strong>{formatDate(event.submittedAt)}</strong></div>
            </div>
          </section>
          <section className="card">
            <h2 className="card-title"><CalendarDays size={14} /> What to check</h2>
            <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
              {checklist.map((label, index) => (
                <label key={label} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 13, fontWeight: 650 }}>
                  <input type="checkbox" checked={checks[index]} onChange={() => setChecks((prev) => prev.map((value, i) => (i === index ? !value : value)))} /> {label}
                </label>
              ))}
            </div>
          </section>
          <section className="card">
            <h2 className="card-title">Decision</h2>
            {canDecide ? (
              <>
                <label className="form-label" htmlFor="event-note" style={{ marginTop: 14, display: "block" }}>Note for the organizer (optional when approving)</label>
                <textarea id="event-note" className="textarea" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Add a message the organizer will see…" />
                <div className="action-row" style={{ marginTop: 14, display: "flex", gap: 10 }}>
                  <button className="primary-button" type="button" disabled={busy} onClick={approve}><Check size={15} /> {busy ? "Approving…" : "Approve and publish"}</button>
                  <button className="danger-button" type="button" disabled={busy} onClick={() => setSendingBack(true)}>Send back</button>
                </div>
                <p className="caption" style={{ marginTop: 12 }}>Approving makes the event visible through its link and in the app. This decision is recorded with your account.</p>
              </>
            ) : (
              <p className="card-description" style={{ marginTop: 12 }}>This event is {event.status.replace("_", " ")}. Only events waiting for review can be decided.</p>
            )}
          </section>
        </div>
      </div>
      {sendingBack && <SendBackDialog eventID={event.id} onClose={() => setSendingBack(false)} onSent={() => { setSendingBack(false); setMessage({ kind: "success", text: "Event sent back to the organizer." }); onDecided(); }} />}
    </>
  );
}

function AdminEventEditor({ event, onSaved, onError }: { event: EventReviewDetail; onSaved: () => void; onError: (text: string) => void }) {
  const [name, setName] = useState(event.name);
  const [description, setDescription] = useState(event.description);
  const [venueName, setVenueName] = useState(event.venueName);
  const [venueAddress, setVenueAddress] = useState(event.venueAddress);
  const [coverImageUrl, setCoverImageUrl] = useState(event.coverImageUrl ?? "");
  const [layoutImageUrl, setLayoutImageUrl] = useState(event.layoutImageUrl ?? "");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [layoutFile, setLayoutFile] = useState<File | null>(null);
  const [days, setDays] = useState<EventDay[]>(event.days);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const nextCoverUrl = coverFile ? await uploadEventMedia(coverFile, event.id, "cover") : coverImageUrl;
      const nextLayoutUrl = layoutFile ? await uploadEventMedia(layoutFile, event.id, "layout") : layoutImageUrl;
      const copy = await updateAdminEvent(event.id, { name, description, venueName, venueAddress, coverImageUrl: nextCoverUrl, layoutImageUrl: nextLayoutUrl });
      if (!copy.success) { onError(copy.message || "The event details could not be saved."); return; }
      const originalDays = event.days.map(({ date, opens, closes }) => ({ date, opens, closes }));
      const nextDays = days.map(({ date, opens, closes }) => ({ date, opens, closes }));
      if (JSON.stringify(originalDays) !== JSON.stringify(nextDays)) {
        const dateResult = await updateAdminEventDays(event.id, days);
        if (!dateResult.success) { onError(dateResult.message || "The event dates could not be saved."); return; }
      }
      setCoverImageUrl(nextCoverUrl);
      setLayoutImageUrl(nextLayoutUrl);
      setCoverFile(null);
      setLayoutFile(null);
      onSaved();
    } catch (error) {
      onError(error instanceof Error ? error.message : "The event files could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  function setDay(index: number, patch: Partial<EventDay>) { setDays((current) => current.map((day, i) => i === index ? { ...day, ...patch } : day)); }

  return <section className="card" style={{ marginTop: 18 }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}><div><h2 className="card-title">Edit event</h2><p className="caption">Admin changes publish immediately and do not send the event back through approval.</p></div><button className="primary-button" type="button" onClick={() => void save()} disabled={busy}><Save size={15} /> {busy ? "Saving…" : "Save changes"}</button></div>
    <div className="form-grid" style={{ marginTop: 16 }}>
      <label className="form-label">Name<input className="text-input" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="form-label">Venue<input className="text-input" value={venueName} onChange={(e) => setVenueName(e.target.value)} /></label>
      <label className="form-label" style={{ gridColumn: "1 / -1" }}>Description<textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      <label className="form-label">Address<input className="text-input" value={venueAddress} onChange={(e) => setVenueAddress(e.target.value)} /></label>
      <label className="form-label">Cover/banner file<input className="text-input" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} />{coverFile ? <small>{coverFile.name}</small> : coverImageUrl ? <small>Current file: <a className="table-link" href={coverImageUrl} target="_blank" rel="noreferrer">View</a></small> : <small>JPG, PNG, WebP, or PDF · max 10 MB</small>}</label>
      <label className="form-label">Stall layout file<input className="text-input" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => setLayoutFile(e.target.files?.[0] ?? null)} />{layoutFile ? <small>{layoutFile.name}</small> : layoutImageUrl ? <small>Current file: <a className="table-link" href={layoutImageUrl} target="_blank" rel="noreferrer">View</a></small> : <small>JPG, PNG, WebP, or PDF · max 10 MB</small>}</label>
    </div>
    <div className="subsection-title" style={{ marginTop: 18 }}>Dates and times</div>
    <div style={{ display: "grid", gap: 8, marginTop: 10 }}>{days.map((day, index) => <div key={day.id ?? index} style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 8 }}><input className="text-input" type="date" value={day.date} onChange={(e) => setDay(index, { date: e.target.value })} /><input className="text-input" type="time" value={day.opens} onChange={(e) => setDay(index, { opens: e.target.value })} /><input className="text-input" type="time" value={day.closes} onChange={(e) => setDay(index, { closes: e.target.value })} /></div>)}</div>
  </section>;
}

function SendBackDialog({ eventID, onClose, onSent }: { eventID: string; onClose: () => void; onSent: () => void }) {
  const [reasons, setReasons] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!text.trim()) return setError("A message for the organizer is required.");
    setBusy(true);
    setError("");
    const result = await sendBackEvent(eventID, { note: text.trim(), reasons });
    setBusy(false);
    if (!result.success) return setError(result.message || "The event could not be sent back");
    onSent();
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="send-back-title" style={{ position: "fixed", inset: 0, zIndex: 50, display: "grid", placeItems: "center", background: "rgb(15 15 15 / 45%)", padding: 16 }}>
      <div className="card" style={{ width: "min(520px, 100%)" }}>
        <h2 id="send-back-title" className="card-title" style={{ fontSize: 20 }}>Send back to the organizer</h2>
        <p className="card-description">The event stays private. The organizer sees your message, can edit the event and send it again.</p>
        <div className="subsection-title" style={{ marginTop: 16 }}>What needs fixing</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {sendBackReasons.map((reason) => {
            const on = reasons.includes(reason);
            return <button key={reason} type="button" aria-pressed={on} className={`tab-button${on ? " active" : ""}`} onClick={() => setReasons((prev) => (on ? prev.filter((r) => r !== reason) : [...prev, reason]))}>{reason}</button>;
          })}
        </div>
        <label className="form-label" htmlFor="send-back-text" style={{ marginTop: 16, display: "block" }}>Message (required)</label>
        <textarea id="send-back-text" className="textarea" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Tell the organizer what to change." />
        {error && <ErrorNotice message={error} />}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
          <button className="secondary-button" type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="primary-button" type="button" onClick={submit} disabled={busy}>{busy ? "Sending…" : "Send back"}</button>
        </div>
      </div>
    </div>
  );
}
