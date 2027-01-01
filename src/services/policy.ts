import type { CourseRecord, EventRecord, NewsRecord, ProfileRecord } from "./types";

/**
 * Public publication rules. A real backend must enforce these on the server;
 * the frontend applies them again as defense in depth.
 */
export const isPublishedNews = (r: NewsRecord) =>
  r.status === "Published" && r.channels.includes("Website");

export const isPublicEvent = (r: EventRecord) => r.publicEvent === true && r.status !== "Cancelled";

export function seatsRemaining(r: CourseRecord): number | undefined {
  if (r.capacity == null) return undefined;
  return Math.max(0, r.capacity - (r.seatsTaken ?? 0));
}

export const isOpenCourse = (r: CourseRecord) =>
  r.publicListing === true &&
  r.status === "Registration Open" &&
  (r.capacity == null || (seatsRemaining(r) ?? 0) > 0);

export const isApprovedProfile = (r: ProfileRecord) => r.approvedForPublic === true;

export const isSafeHttpsUrl = (value?: string) => {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};
