"use client";

import { createAuthBrowserClient } from "./auth-client";

const BUCKET = "product-images";
const MAX_SIZE = 10 * 1024 * 1024;

function extension(file: File): string {
  if (file.type === "application/pdf") return "pdf";
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

export async function uploadEventMedia(file: File, eventId: string, kind: "cover" | "layout"): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) && file.type !== "application/pdf") {
    throw new Error("Upload a JPG, PNG, WebP, or PDF file.");
  }
  if (file.size > MAX_SIZE) throw new Error("Event files must be 10 MB or smaller.");
  const client = createAuthBrowserClient();
  const { data: { session } } = await client.auth.getSession();
  if (!session) throw new Error("Your session has expired. Sign in again and retry.");
  const path = `events/${eventId}/${kind}/${crypto.randomUUID()}.${extension(file)}`;
  const { error } = await client.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", contentType: file.type, upsert: false });
  if (error) throw new Error(error.message || "Event file upload failed.");
  return client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Uploads an ad banner. Ads are not tied to one event, so they live under events/ads. */
export async function uploadAdBanner(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Upload a JPG, PNG, or WebP image.");
  if (file.size > MAX_SIZE) throw new Error("Banner images must be 10 MB or smaller.");
  const client = createAuthBrowserClient();
  const { data: { session } } = await client.auth.getSession();
  if (!session) throw new Error("Your session has expired. Sign in again and retry.");
  const path = `events/ads/${crypto.randomUUID()}.${extension(file)}`;
  const { error } = await client.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", contentType: file.type, upsert: false });
  if (error) throw new Error(error.message || "Banner upload failed.");
  return client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
