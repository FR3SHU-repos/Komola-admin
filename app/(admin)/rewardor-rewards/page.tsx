"use client";

import { Gift, RefreshCw, Search } from "lucide-react";
import { useCallback, useState } from "react";
import { ErrorNotice, formatDate, LoadingState, MetricCard, PageHeader, StatusBadge } from "@/shared/components/AdminPrimitives";
import { useAsyncPage } from "@/shared/hooks/useAsyncPage";
import { adminApi, type OperationsList, type RewardorCampaign, unpublishRewardorCampaign } from "@/shared/lib/api/admin";

function number(value: number) { return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value || 0); }

export default function RewardorRewardsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [campaignType, setCampaignType] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback((signal: AbortSignal) => adminApi.rewardorCampaigns({ search, status, campaignType, limit: 100 }, { signal }), [campaignType, search, status]);
  const { data: result, state, error, refresh } = useAsyncPage<OperationsList<RewardorCampaign>>(load, `rewardor-rewards:${status}:${campaignType}`, "Rewardor rewards could not be loaded");
  const items = result?.items ?? [];
  const total = result?.meta?.total ?? items.length;
  const published = items.filter((item) => item.status === "published").length;
  const claims = items.reduce((sum, item) => sum + item.claims, 0);
  const pointsClaimed = items.reduce((sum, item) => sum + item.pointsClaimed, 0);

  return (
    <>
      <PageHeader kicker="Rewardor marketplace" title="Rewardor rewards" description="See the reward campaigns published by onboarded Rewardors, including their status, locality, point value, and claim activity." action={<button className="secondary-button" onClick={refresh} disabled={state === "loading"}><RefreshCw size={15} /> Refresh</button>} />
      <div className="notice notice-warning" style={{ marginTop: 24 }}><Gift size={16} /><span>Platform admins can unpublish a live campaign. Paused, expired, and archived campaigns remain visible for operational history.</span></div>
      {actionError ? <div style={{ marginTop: 14 }}><ErrorNotice message={actionError} /></div> : null}
      <div className="metric-grid" style={{ marginTop: 18 }}>
        <MetricCard label="Reward campaigns" value={number(total)} detail="Matching Rewardor campaigns" icon={Gift} />
        <MetricCard label="Published" value={number(published)} detail="Published in the current result set" icon={Gift} />
        <MetricCard label="Claims" value={number(claims)} detail="Claims on the current result set" icon={Gift} />
        <MetricCard label="Points claimed" value={number(pointsClaimed)} detail="Points attached to those claims" icon={Gift} />
      </div>
      <section className="card" style={{ marginTop: 18 }}>
        <div className="operations-filters" style={{ marginTop: 0 }}>
          <div className="search-field"><Search size={15} /><input aria-label="Search Rewardor rewards" value={search} placeholder="Search reward, Rewardor, or locality" onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") refresh(); }} /></div>
          <select className="select" aria-label="Filter rewards by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="paused">Paused</option><option value="expired">Expired</option><option value="archived">Archived</option></select>
          <select className="select" aria-label="Filter rewards by campaign type" value={campaignType} onChange={(event) => setCampaignType(event.target.value)}><option value="">All reward types</option><option value="product">Product</option><option value="offer">Offer</option><option value="online_cashback">Online cashback</option></select>
          <button className="primary-button" onClick={refresh}>Search</button>
        </div>
        {state === "loading" && <LoadingState label="Loading Rewardor rewards…" />}
        {state === "error" && <ErrorNotice message={error} />}
        {state === "ready" && <RewardTable items={items} busy={busy} onUnpublish={async (item) => { if (!window.confirm(`Unpublish “${item.title}”? It will no longer appear to buyers.`)) return; setBusy(true); setActionError(""); const result = await unpublishRewardorCampaign(item.id); setBusy(false); if (!result.success) setActionError(result.message || "Campaign could not be unpublished."); else await refresh(); }} />}
      </section>
    </>
  );
}

function RewardTable({ items, busy, onUnpublish }: { items: RewardorCampaign[]; busy: boolean; onUnpublish: (item: RewardorCampaign) => Promise<void> }) {
  if (!items.length) return <div className="empty-state">No Rewardor rewards match these filters.</div>;
  return <div className="table-wrap"><table className="admin-table"><thead><tr><th>Reward</th><th>Rewardor</th><th>Locality</th><th>Status</th><th>Points</th><th>Claims</th><th>Created</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><strong>{item.title}</strong><div className="caption">{item.campaignType.replace("_", " ")} · {item.rewardType.replace("_", " ")}</div></td><td><strong>{item.rewardorName}</strong>{item.rewardorLegalName ? <div className="caption">{item.rewardorLegalName}</div> : null}</td><td>{item.locationName}<div className="caption">{item.locationCode}</div></td><td><StatusBadge value={item.status} /></td><td>{number(item.points)}<div className="caption">per claim</div></td><td>{number(item.claims)} / {number(item.totalClaimsAllowed)}<div className="caption">{number(item.pointsClaimed)} points claimed</div></td><td>{formatDate(item.createdAt)}</td><td>{item.status === "published" ? <button className="secondary-button" onClick={() => void onUnpublish(item)} disabled={busy}>Unpublish</button> : null}</td></tr>)}</tbody></table></div>;
}
