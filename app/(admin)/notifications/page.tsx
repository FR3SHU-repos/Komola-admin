"use client";

import { Bell, Check, RefreshCw, Send, Smartphone, X } from "lucide-react";
import { useCallback, useState } from "react";
import { ErrorNotice, LoadingState, MetricCard, PageHeader, StatusBadge } from "@/shared/components/AdminPrimitives";
import { useAsyncPage } from "@/shared/hooks/useAsyncPage";
import { cancelNotificationCampaign, createNotificationCampaign, notificationCampaigns, notificationDevices, scheduleNotificationCampaign, type NotificationAudience, type NotificationCampaign, type NotificationCategory, type NotificationDeviceFilter, type NotificationDevices } from "@/shared/lib/api/admin";
import type { ApiResult } from "@/shared/lib/api/client";

const nowInput = () => { const date = new Date(Date.now() + 5 * 60 * 1000); date.setSeconds(0, 0); return date.toISOString().slice(0, 16); };
type Workspace = { ios: NotificationDevices; android: NotificationDevices; all: NotificationDevices; campaigns: NotificationCampaign[] };

export default function NotificationsPage() {
  const [audience, setAudience] = useState<NotificationAudience>("all");
  const [category, setCategory] = useState<NotificationCategory>("marketing");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetPlatform, setTargetPlatform] = useState<NotificationDeviceFilter>("ios");
  const [deepLink, setDeepLink] = useState("");
  const [scheduledAt, setScheduledAt] = useState(nowInput);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (signal: AbortSignal): Promise<ApiResult<Workspace>> => {
    const [ios, android, all, campaigns] = await Promise.all([
      notificationDevices({ platform: "ios", audience, category }, { signal }),
      notificationDevices({ platform: "android", audience, category }, { signal }),
      notificationDevices({ platform: "all", audience, category }, { signal }),
      notificationCampaigns({ signal }),
    ]);
    const failed = [ios, android, all, campaigns].find((result) => !result.success || !result.data);
    if (failed || !ios.data || !android.data || !all.data || !campaigns.data) return { success: false, message: failed?.message || "Notification data could not be loaded", data: null, status: failed?.status ?? 500, error: failed?.error };
    return { success: true, message: "Notification data loaded", data: { ios: ios.data, android: android.data, all: all.data, campaigns: campaigns.data.items }, status: 200 };
  }, [audience, category]);
  const { data, state, error, refresh } = useAsyncPage(load, `notifications:${audience}:${category}`, "Notification data could not be loaded");

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !body.trim() || !scheduledAt) return;
    setBusy(true); setActionError("");
    const created = await createNotificationCampaign({ title: title.trim(), body: body.trim(), category, audience, targetPlatform, deepLink: deepLink.trim(), scheduledAt: new Date(scheduledAt).toISOString() });
    if (!created.success || !created.data) { setActionError(created.message || "Could not create notification."); setBusy(false); return; }
    const scheduled = await scheduleNotificationCampaign(created.data.id);
    setBusy(false);
    if (!scheduled.success) { setActionError(scheduled.message || "Draft created, but it could not be scheduled."); await refresh(); return; }
    setTitle(""); setBody(""); setDeepLink(""); setScheduledAt(nowInput()); await refresh();
  };
  const cancel = async (campaign: NotificationCampaign) => { if (!window.confirm(`Cancel “${campaign.title}”?`)) return; setBusy(true); setActionError(""); const result = await cancelNotificationCampaign(campaign.id); setBusy(false); if (!result.success) setActionError(result.message || "Could not cancel notification."); else await refresh(); };

  return <>
    <PageHeader kicker="Communications" title="Push notifications" description="Check devices, send campaigns, and review notification delivery history." action={<button className="secondary-button" onClick={refresh} disabled={state === "loading" || busy}><RefreshCw size={15} /> Refresh</button>} />
    <section className="card" style={{ marginTop: 18 }}><div className="card-title">Eligible devices</div><p className="card-description">Counts are live and filtered by audience and notification preference.</p><div className="operations-filters" style={{ marginTop: 14 }}><select className="select" aria-label="Audience" value={audience} onChange={(event) => setAudience(event.target.value as NotificationAudience)}><option value="all">All audiences</option><option value="buyers">Buyers</option><option value="sellers">Sellers</option></select><select className="select" aria-label="Notification category" value={category} onChange={(event) => setCategory(event.target.value as NotificationCategory)}><option value="marketing">Marketing</option><option value="product_update">Product updates</option><option value="reminder">Reminders</option></select><button className="primary-button" onClick={refresh} disabled={state === "loading"}><Check size={15} /> Check devices</button></div></section>
    {state === "loading" && <LoadingState label="Checking eligible devices…" />}{state === "error" && <div style={{ marginTop: 18 }}><ErrorNotice message={error} /></div>}{state === "ready" && data && <div className="metric-grid" style={{ marginTop: 18 }}><MetricCard label="iOS devices" value={data.ios.available} detail={`${audience} · ${category.replace("_", " ")}`} icon={Smartphone} /><MetricCard label="Android devices" value={data.android.available} detail={`${audience} · ${category.replace("_", " ")}`} icon={Smartphone} /><MetricCard label="All eligible devices" value={data.all.available} detail="Unique enabled installations" icon={Bell} /></div>}
    <section className="card" style={{ marginTop: 18 }}><div className="card-title">Send a notification</div><p className="card-description">The campaign is created and scheduled through the protected Go API.</p>{actionError ? <div style={{ marginTop: 14 }}><ErrorNotice message={actionError} /></div> : null}<form onSubmit={send} style={{ display: "grid", gap: 12, marginTop: 16 }}><input className="input" aria-label="Notification title" placeholder="Title" maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} required /><textarea className="textarea" aria-label="Notification message" placeholder="Message" maxLength={500} value={body} onChange={(event) => setBody(event.target.value)} required rows={4} /><div className="operations-filters"><select className="select" aria-label="Target platform" value={targetPlatform} onChange={(event) => setTargetPlatform(event.target.value as NotificationDeviceFilter)}><option value="ios">iOS only</option><option value="android">Android only</option><option value="all">iOS + Android</option></select><input className="input" aria-label="Scheduled date and time" type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} required /><input className="input" aria-label="Deep link" placeholder="Optional deep link" value={deepLink} onChange={(event) => setDeepLink(event.target.value)} /></div><button className="primary-button" type="submit" disabled={busy || !title.trim() || !body.trim()}><Send size={15} /> {busy ? "Scheduling…" : "Schedule notification"}</button></form></section>
    <section className="card" style={{ marginTop: 18 }}><div className="card-title">Notification history</div><p className="card-description">Sent, scheduled, draft, and cancelled campaigns are listed here.</p>{data?.campaigns.length ? <div className="table-wrap" style={{ marginTop: 14 }}><table className="admin-table"><thead><tr><th>Notification</th><th>Audience</th><th>Devices</th><th>Schedule</th><th>Delivery</th><th /></tr></thead><tbody>{data.campaigns.map((campaign) => <tr key={campaign.id}><td><strong>{campaign.title}</strong><div className="caption">{campaign.body}</div></td><td>{campaign.audience}<div className="caption">{campaign.category.replace("_", " ")}</div></td><td>{campaign.targetPlatform}</td><td>{new Date(campaign.scheduledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}<div className="caption"><StatusBadge value={campaign.status} /></div></td><td>{campaign.delivered} / {campaign.recipients} delivered</td><td>{campaign.status === "draft" || campaign.status === "scheduled" ? <button className="icon-button" onClick={() => void cancel(campaign)} disabled={busy} aria-label={`Cancel ${campaign.title}`}><X size={16} /></button> : null}</td></tr>)}</tbody></table></div> : <div className="empty-state">No notification campaigns yet.</div>}</section>
  </>;
}
