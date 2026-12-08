import { request, type ApiResult } from "../client";

export type AdLink = { label: string; url: string };
export type AdEventRef = { id: string; name: string };
export type AdStatus = "draft" | "scheduled" | "live" | "ended";
export type AdminAd = {
  id: string;
  advertiser: string;
  title: string;
  description: string;
  imageUrl: string;
  websiteUrl: string;
  instagram: string;
  whatsapp: string;
  youtube: string;
  links: AdLink[];
  placeName: string;
  address: string;
  mapUrl: string;
  startsOn: string;
  endsOn: string;
  displayCount: number;
  draft: boolean;
  status: AdStatus;
  events: AdEventRef[];
  createdAt: string;
};
export type AdInput = Omit<AdminAd, "id" | "status" | "events" | "createdAt"> & { eventIds: string[] };

export function adminAds(init: RequestInit = {}): Promise<ApiResult<{ items: AdminAd[] }>> {
  return request("admin/ads", init);
}
export function adminAd(id: string, init: RequestInit = {}): Promise<ApiResult<AdminAd>> {
  return request(`admin/ads/${encodeURIComponent(id)}`, init);
}
export function createAd(body: AdInput): Promise<ApiResult<AdminAd>> {
  return request("admin/ads", { method: "POST", body: JSON.stringify(body) });
}
export function updateAd(id: string, body: AdInput): Promise<ApiResult<AdminAd>> {
  return request(`admin/ads/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(body) });
}
export function deleteAd(id: string): Promise<ApiResult<{ deleted: boolean }>> {
  return request(`admin/ads/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** "8 Dec 2026" from a plain date. */
export function adDateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00+05:30`);
  return Number.isNaN(date.valueOf()) ? "—" : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
