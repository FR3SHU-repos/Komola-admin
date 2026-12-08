"use client";

import Link from "next/link";
import { CalendarDays, RefreshCw } from "lucide-react";
import { useCallback, useState } from "react";
import { ErrorNotice, LoadingState, PageHeader, StatusBadge, formatDate } from "@/shared/components/AdminPrimitives";
import { useAsyncPage } from "@/shared/hooks/useAsyncPage";
import { eventDaysLabel, eventReviews, type EventReviewList } from "@/shared/lib/api/admin";

const tabs: { value: string; label: string }[] = [
  { value: "in_review", label: "Waiting" },
  { value: "published", label: "Approved" },
  { value: "rejected", label: "Sent back" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
];

export default function EventsPage() {
  const [status, setStatus] = useState("in_review");
  const load = useCallback((signal: AbortSignal) => eventReviews({ status, limit: 100 }, { signal }), [status]);
  const { data: result, state, error, refresh } = useAsyncPage<EventReviewList>(load, `event-reviews-${status}`, "Events could not be loaded");
  const counts = result?.counts ?? {};
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);

  return (
    <>
      <PageHeader
        kicker="Events"
        title="Event approvals"
        description="Review events before they become public. Buyers never see an event until you approve it."
        action={<button className="secondary-button" type="button" onClick={refresh}><RefreshCw size={15} /> Refresh</button>}
      />
      <div className="tab-row" style={{ marginTop: 24 }} role="tablist" aria-label="Event status">
        {tabs.map((tab) => {
          const count = tab.value === "all" ? total : counts[tab.value] ?? 0;
          return <button key={tab.value} type="button" role="tab" aria-selected={status === tab.value} className={`tab-button${status === tab.value ? " active" : ""}`} onClick={() => setStatus(tab.value)}>{tab.label} · {count}</button>;
        })}
      </div>
      <section className="card" style={{ marginTop: 18 }}>
        {state === "loading" && <LoadingState label="Loading events…" />}
        {state === "error" && <ErrorNotice message={error} />}
        {state === "ready" && result && <EventsTable result={result} status={status} />}
      </section>
      <p className="caption" style={{ marginTop: 14 }}>Waiting events show the oldest submission first. Decisions are recorded with who decided and when.</p>
    </>
  );
}

function EventsTable({ result, status }: { result: EventReviewList; status: string }) {
  if (!result.items.length) return <div className="empty-state">{status === "in_review" ? "No events are waiting for review." : "No events found."}</div>;
  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead><tr><th>Event</th><th>Organizer</th><th>Days</th><th>Venue</th><th>Stalls</th><th>Visitors</th><th>Status</th><th>Submitted</th><th /></tr></thead>
        <tbody>
          {result.items.map((item) => (
            <tr key={item.id}>
              <td><strong>{item.name}</strong><div className="caption">{item.organizerEventsRun === 0 ? "First event by this organizer" : `Organizer has run ${item.organizerEventsRun} event${item.organizerEventsRun === 1 ? "" : "s"}`}</div></td>
              <td>{item.organizerName}</td>
              <td><span className="pill"><CalendarDays size={12} /> {eventDaysLabel(item.days)}</span></td>
              <td>{item.venueName || "—"}</td>
              <td>{item.metrics.approvedSellerCount} approved <span className="caption">({item.metrics.sellerCount} entered)</span></td>
              <td>{item.metrics.expectedPeople} people <span className="caption">({item.metrics.visitorPlans} plans)</span></td>
              <td><StatusBadge value={item.status} /></td>
              <td>{formatDate(item.submittedAt ?? undefined)}</td>
              <td><Link className="table-link" href={`/events/${item.id}`}>Review</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
