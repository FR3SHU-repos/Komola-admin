"use client";

import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";
import { useCallback, useState } from "react";
import { ErrorNotice, LoadingState, PageHeader, StatusBadge } from "@/shared/components/AdminPrimitives";
import { useAsyncPage } from "@/shared/hooks/useAsyncPage";
import { adDateLabel, adminAds, type AdminAd, type AdStatus } from "@/shared/lib/api/admin";

const tabs: { value: AdStatus | "all"; label: string }[] = [
  { value: "live", label: "Live" },
  { value: "scheduled", label: "Scheduled" },
  { value: "ended", label: "Ended" },
  { value: "draft", label: "Draft" },
  { value: "all", label: "All" },
];

export default function AdsPage() {
  const [tab, setTab] = useState<AdStatus | "all">("live");
  const [query, setQuery] = useState("");
  const load = useCallback((signal: AbortSignal) => adminAds({ signal }), []);
  const { data, state, error, refresh } = useAsyncPage<{ items: AdminAd[] }>(load, "admin-ads", "Ads could not be loaded");
  const items = data?.items ?? [];
  const count = (value: AdStatus | "all") => (value === "all" ? items.length : items.filter((ad) => ad.status === value).length);
  const needle = query.trim().toLowerCase();
  const shown = items.filter((ad) => (tab === "all" || ad.status === tab) && (!needle || `${ad.title} ${ad.advertiser}`.toLowerCase().includes(needle)));
  const eventsWithAds = new Set(items.filter((ad) => ad.status === "live" || ad.status === "scheduled").flatMap((ad) => ad.events.map((event) => event.id))).size;

  return (
    <>
      <PageHeader
        kicker="Ads"
        title="Ads"
        description="Ads you sell to local businesses. They show to signed-in buyers on the event page and in stall search, only for the events you pick."
        action={<><button className="secondary-button" type="button" onClick={refresh}><RefreshCw size={15} /> Refresh</button><Link className="primary-button" href="/ads/new"><Plus size={15} /> New ad</Link></>}
      />
      <section className="metric-grid" style={{ marginTop: 18 }}>
        <div className="metric-card"><div className="metric-label"><span>Live now</span></div><div className="metric-value">{count("live")}</div></div>
        <div className="metric-card"><div className="metric-label"><span>Starting soon</span></div><div className="metric-value">{count("scheduled")}</div></div>
        <div className="metric-card"><div className="metric-label"><span>Ended</span></div><div className="metric-value">{count("ended")}</div></div>
        <div className="metric-card"><div className="metric-label"><span>Events with ads</span></div><div className="metric-value">{eventsWithAds}</div></div>
      </section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
        <div className="tab-row" role="tablist" aria-label="Ad status">
          {tabs.map((item) => <button key={item.value} type="button" role="tab" aria-selected={tab === item.value} className={`tab-button${tab === item.value ? " active" : ""}`} onClick={() => setTab(item.value)}>{item.label} · {count(item.value)}</button>)}
        </div>
        <input className="text-input" style={{ width: 260 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ad or advertiser" aria-label="Search ads" />
      </div>
      <section className="card" style={{ marginTop: 18 }}>
        {state === "loading" && <LoadingState label="Loading ads…" />}
        {state === "error" && <ErrorNotice message={error} />}
        {state === "ready" && (shown.length === 0 ? <div className="empty-state">{items.length === 0 ? "No ads yet. Create the first one." : "No ads here."}</div> : <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Ad</th><th>Shown in</th><th>Starts</th><th>Ends</th><th>Status</th><th /></tr></thead>
            <tbody>
              {shown.map((ad) => (
                <tr key={ad.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ad.imageUrl} alt="" width={64} height={36} style={{ objectFit: "cover", borderRadius: 8, background: "var(--surface-muted)" }} />
                      <div><strong>{ad.title}</strong><div className="caption">{ad.advertiser}</div></div>
                    </div>
                  </td>
                  <td>{ad.events.length === 0 ? "—" : ad.events.length === 1 ? ad.events[0].name : `${ad.events[0].name} +${ad.events.length - 1}`}</td>
                  <td>{adDateLabel(ad.startsOn)}</td>
                  <td>{adDateLabel(ad.endsOn)}</td>
                  <td><StatusBadge value={ad.status} /></td>
                  <td><Link className="table-link" href={`/ads/${ad.id}`}>Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>)}
      </section>
      <p className="caption" style={{ marginTop: 14 }}>An ad shows between its start and end dates (India time) and switches on and off by itself.</p>
    </>
  );
}
