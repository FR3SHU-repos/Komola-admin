import { request, type ApiResult } from "../client";

export type NotificationDeviceFilter = "all" | "ios" | "android";
export type NotificationAudience = "all" | "buyers" | "sellers";
export type NotificationCategory = "marketing" | "product_update" | "reminder";
export type NotificationDevices = { available: number; platform: NotificationDeviceFilter; audience: NotificationAudience; category: NotificationCategory };

export function notificationDevices(params: { platform: NotificationDeviceFilter; audience: NotificationAudience; category: NotificationCategory }, init: RequestInit = {}): Promise<ApiResult<NotificationDevices>> {
  const query = new URLSearchParams(params);
  return request(`admin/notification-devices?${query.toString()}`, init);
}
