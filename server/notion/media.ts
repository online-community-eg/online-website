import type { NotionFileEntry, NotionPropertyValue, PublicMedia } from "./types.ts";

export type PublicMediaSource = "news" | "events" | "courses" | "instructors";
export type PublicMediaProperty = "media" | "cover" | "thumbnail" | "photo";

const ALLOWED_SOURCE_PROP: Record<
  PublicMediaSource,
  { propKey: PublicMediaProperty; notionProp: string }
> = {
  news: { propKey: "media", notionProp: "Media" },
  events: { propKey: "cover", notionProp: "Cover" },
  courses: { propKey: "thumbnail", notionProp: "Thumbnail" },
  instructors: { propKey: "photo", notionProp: "Photo" },
};

export function isAllowedPublicMediaRequest(
  source: string,
  prop: string,
): source is PublicMediaSource {
  if (!Object.prototype.hasOwnProperty.call(ALLOWED_SOURCE_PROP, source)) return false;
  return ALLOWED_SOURCE_PROP[source as PublicMediaSource].propKey === prop;
}

export function getPublicNotionPropertyName(source: PublicMediaSource): string {
  return ALLOWED_SOURCE_PROP[source].notionProp;
}

/**
 * Builds a stable server proxy URL for a public Notion image attachment.
 * Never returns temporary signed S3 URLs directly in cached API payloads,
 * and never exposes private HR, CV, student, or enrollment files.
 */
export function buildPublicMediaDescriptor(
  source: PublicMediaSource,
  pageId: string,
  fileProp: NotionPropertyValue | undefined,
  alt: string,
  dimensions: { width: number; height: number } = { width: 1200, height: 675 },
): PublicMedia | undefined {
  if (!fileProp || fileProp.type !== "files" || !Array.isArray(fileProp.files)) return undefined;
  const first = fileProp.files[0];
  if (!first) return undefined;
  const rawUrl = extractFileUrl(first);
  if (!rawUrl) return undefined;
  const prop = ALLOWED_SOURCE_PROP[source].propKey;
  const params = new URLSearchParams({ source, id: pageId, prop, i: "0" });
  return {
    src: `/api/v1/media?${params.toString()}`,
    alt,
    width: dimensions.width,
    height: dimensions.height,
  };
}

export function extractFileUrl(entry: NotionFileEntry | undefined): string | null {
  if (!entry) return null;
  const url =
    entry.type === "file"
      ? entry.file?.url
      : entry.type === "external"
        ? entry.external?.url
        : undefined;
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

export function getFileUrlAtIndex(
  fileProp: NotionPropertyValue | undefined,
  index: number,
): string | null {
  if (!fileProp || fileProp.type !== "files" || !Array.isArray(fileProp.files)) return null;
  if (!Number.isInteger(index) || index < 0 || index >= fileProp.files.length) return null;
  return extractFileUrl(fileProp.files[index]);
}
