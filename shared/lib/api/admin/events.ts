import { request, type ApiResult } from "../client";

export type EventDay = { id?: string; date: string; opens: string; closes: string };
export type EventReviewStatus = "in_review" | "published" | "rejected" | "cancelled";
export type EventReviewItem = {
  id: string;
  name: string;
  status: EventReviewStatus | "draft";
  organizerName: string;
  organizerEventsRun: number;
  venueName: string;
  submittedAt: string | null;
  reviewedAt?: string | null;
  days: EventDay[];
  metrics: EventMetrics;
};
export type EventReviewList = { items: EventReviewItem[]; counts: Record<string, number> };
export type EventReviewDetail = {
  id: string;
  shareCode: string;
  name: string;
  description: string;
  venueName: string;
  venueAddress: string;
  coverImageUrl: string | null;
  layoutImageUrl: string | null;
  status: EventReviewStatus | "draft";
  phase: string;
  showPrices: boolean;
  submittedAt?: string;
  publishedAt?: string;
  reviewNote?: string;
  days: EventDay[];
  organizerName: string;
  organizerSince: string;
  organizerEventsRun: number;
  photos: string[];
  metrics: EventMetrics;
};
export type EventMetrics = { sellerCount: number; approvedSellerCount: number; visitorPlans: number; expectedPeople: number };
export type EventDecisionInput = { note?: string; reasons?: string[] };

function listQuery(params: { status?: string; limit?: number; offset?: number }) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.limit) query.set("limit", String(params.limit));
  if (params.offset) query.set("offset", String(params.offset));
  const value = query.toString();
  return value ? `?${value}` : "";
}

export function eventReviews(params: { status?: string; limit?: number; offset?: number } = {}, init: RequestInit = {}): Promise<ApiResult<EventReviewList>> {
  return request(`admin/event-reviews${listQuery(params)}`, init);
}
export function eventReview(id: string, init: RequestInit = {}): Promise<ApiResult<EventReviewDetail>> {
  return request(`admin/event-reviews/${encodeURIComponent(id)}`, init);
}
export function approveEvent(id: string, body: EventDecisionInput = {}): Promise<ApiResult<EventReviewDetail>> {
  return request(`admin/event-reviews/${encodeURIComponent(id)}/approve`, { method: "POST", body: JSON.stringify(body) });
}
export function sendBackEvent(id: string, body: EventDecisionInput): Promise<ApiResult<EventReviewDetail>> {
  return request(`admin/event-reviews/${encodeURIComponent(id)}/send-back`, { method: "POST", body: JSON.stringify(body) });
}
export function updateAdminEvent(id: string, body: Record<string, unknown>): Promise<ApiResult<EventReviewDetail>> {
  return request(`admin/events/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(body) });
}
export function updateAdminEventDays(id: string, days: EventDay[]): Promise<ApiResult<EventReviewDetail>> {
  return request(`admin/events/${encodeURIComponent(id)}/days`, { method: "PUT", body: JSON.stringify({ days }) });
}

/** Short label for an event's days, for example "12–13 Dec" or "20 Dec". */
export function eventDaysLabel(days: EventDay[]): string {
  if (!days.length) return "No days set";
  const fmt = (value: string) => new Date(`${value}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const first = days[0].date;
  const last = days[days.length - 1].date;
  if (first === last) return fmt(first);
  const [fd, fm] = fmt(first).split(" ");
  const [ld, lm] = fmt(last).split(" ");
  return fm === lm ? `${fd}–${ld} ${lm}` : `${fd} ${fm} – ${ld} ${lm}`;
}
