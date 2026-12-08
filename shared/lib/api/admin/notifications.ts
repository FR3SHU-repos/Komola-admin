import { request, type ApiResult } from "../client";

export type NotificationDeviceFilter = "all" | "ios" | "android";
export type NotificationAudience = "all" | "buyers" | "sellers";
export type NotificationCategory = "marketing" | "product_update" | "reminder";
export type NotificationDevices = { available: number; platform: NotificationDeviceFilter; audience: NotificationAudience; category: NotificationCategory };
export type NotificationCampaign = { id: string; title: string; body: string; category: NotificationCategory; audience: NotificationAudience; targetPlatform: NotificationDeviceFilter; deepLink: string; scheduledAt: string; status: string; createdAt: string; sentAt?: string | null; recipients: number; delivered: number };

export function notificationDevices(params: { platform: NotificationDeviceFilter; audience: NotificationAudience; category: NotificationCategory }, init: RequestInit = {}): Promise<ApiResult<NotificationDevices>> {
  const query = new URLSearchParams(params);
  return request(`admin/notification-devices?${query.toString()}`, init);
}

export function notificationCampaigns(init: RequestInit = {}): Promise<ApiResult<{ items: NotificationCampaign[] }>> { return request("admin/notification-campaigns", init); }
export function createNotificationCampaign(body: { title: string; body: string; category: NotificationCategory; audience: NotificationAudience; targetPlatform: NotificationDeviceFilter; deepLink: string; scheduledAt: string }): Promise<ApiResult<{ id: string }>> { return request("admin/notification-campaigns", { method: "POST", body: JSON.stringify(body) }); }
export function scheduleNotificationCampaign(id: string): Promise<ApiResult<{ id: string; status: string }>> { return request(`admin/notification-campaigns/${encodeURIComponent(id)}/send`, { method: "POST" }); }
export function cancelNotificationCampaign(id: string): Promise<ApiResult<{ id: string; status: string }>> { return request(`admin/notification-campaigns/${encodeURIComponent(id)}/cancel`, { method: "POST" }); }
