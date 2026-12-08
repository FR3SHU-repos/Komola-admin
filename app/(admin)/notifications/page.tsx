"use client";

import { Bell, Check, RefreshCw, Smartphone } from "lucide-react";
import { useCallback, useState } from "react";
import { ErrorNotice, LoadingState, MetricCard, PageHeader } from "@/shared/components/AdminPrimitives";
import { useAsyncPage } from "@/shared/hooks/useAsyncPage";
import { notificationDevices, type NotificationAudience, type NotificationCategory, type NotificationDeviceFilter, type NotificationDevices } from "@/shared/lib/api/admin";

const platforms: Array<{ value: NotificationDeviceFilter; label: string }> = [
  { value: "all", label: "All platforms" },
  { value: "ios", label: "iOS" },
  { value: "android", label: "Android" },
];

export default function NotificationsPage() {
  const [platform, setPlatform] = useState<NotificationDeviceFilter>("all");
  const [audience, setAudience] = useState<NotificationAudience>("all");
  const [category, setCategory] = useState<NotificationCategory>("marketing");
  const load = useCallback((signal: AbortSignal) => notificationDevices({ platform, audience, category }, { signal }), [audience, category, platform]);
  const { data, state, error, refresh } = useAsyncPage<NotificationDevices>(load, `notification-devices:${platform}:${audience}:${category}`, "Notification devices could not be loaded");

  return <>
    <PageHeader kicker="Communications" title="Push notifications" description="Check eligible iOS and Android installations before sending a notification campaign." action={<button className="secondary-button" onClick={refresh} disabled={state === "loading"}><RefreshCw size={15} /> Refresh</button>} />
    <section className="card" style={{ marginTop: 18 }}>
      <div className="operations-filters">
        <select className="select" aria-label="Platform" value={platform} onChange={(event) => setPlatform(event.target.value as NotificationDeviceFilter)}>{platforms.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
        <select className="select" aria-label="Audience" value={audience} onChange={(event) => setAudience(event.target.value as NotificationAudience)}><option value="all">All audiences</option><option value="buyers">Buyers</option><option value="sellers">Sellers</option></select>
        <select className="select" aria-label="Notification category" value={category} onChange={(event) => setCategory(event.target.value as NotificationCategory)}><option value="marketing">Marketing</option><option value="product_update">Product updates</option><option value="reminder">Reminders</option></select>
        <button className="primary-button" onClick={refresh} disabled={state === "loading"}><Check size={15} /> Check devices</button>
      </div>
    </section>
    {state === "loading" && <LoadingState label="Checking eligible devices…" />}
    {state === "error" && <div style={{ marginTop: 18 }}><ErrorNotice message={error} /></div>}
    {state === "ready" && data && <div className="metric-grid" style={{ marginTop: 18 }}>
      <MetricCard label={platform === "all" ? "Eligible devices" : `${platforms.find((item) => item.value === platform)?.label ?? platform} devices`} value={data.available} detail={`${audience === "all" ? "All audiences" : audience} · ${category.replace("_", " ")}`} icon={Smartphone} />
      <MetricCard label="Selected platform" value={platform === "all" ? "iOS + Android" : platform.toUpperCase()} detail="Use the filter above to check one platform" icon={Bell} />
    </div>}
    <section className="card" style={{ marginTop: 18 }}><div className="card-title">What this count means</div><p className="card-description">This is the live number of enabled, unique devices that match the selected platform, audience, and notification preference. Devices appear here after the mobile app has opened and registered for push notifications.</p></section>
  </>;
}
