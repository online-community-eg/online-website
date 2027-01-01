import type {
  CommitteeOperationalStatus,
  CommitteeRecord,
  CommitteeRecruitmentStatus,
  CommitteeTrack,
} from "../../shared/committees.ts";
import type { EventScope, Locale } from "../validation/schemas.ts";

/* Minimal raw Notion API shapes (never returned to frontend). */
export interface NotionRichTextItem {
  plain_text?: string;
}

export interface NotionNamedOption {
  name?: string;
}

export interface NotionFileEntry {
  type?: "file" | "external";
  name?: string;
  file?: { url?: string; expiry_time?: string };
  external?: { url?: string };
}

export interface NotionPropertyValue {
  type?: string;
  title?: NotionRichTextItem[];
  rich_text?: NotionRichTextItem[];
  select?: NotionNamedOption | null;
  status?: NotionNamedOption | null;
  multi_select?: NotionNamedOption[];
  checkbox?: boolean;
  number?: number | null;
  date?: { start?: string | null; end?: string | null } | null;
  url?: string | null;
  email?: string | null;
  phone_number?: string | null;
  files?: NotionFileEntry[];
  relation?: { id?: string }[];
}

export interface NotionPageObject {
  id: string;
  archived?: boolean;
  in_trash?: boolean;
  created_time?: string;
  properties?: Record<string, NotionPropertyValue>;
}

export interface NotionDataSourceSchema {
  id: string;
  properties?: Record<string, { type?: string }>;
}

export interface NotionQueryResult {
  results?: NotionPageObject[];
  has_more?: boolean;
  next_cursor?: string | null;
}

/* Normalized public-safe API domain models. */
export interface PublicMedia {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface PublicNewsItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  category: string;
  publishedAt: string;
  featured: boolean;
  cover?: PublicMedia;
}

export interface PublicEventItem {
  id: string;
  title: string;
  summary: string;
  description: string[];
  category: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  cover?: PublicMedia;
  registrationUrl?: string;
}

export interface PublicCourseItem {
  id: string;
  title: string;
  summary: string;
  description: string[];
  outcomes: string[];
  category: string;
  level: string;
  delivery: string;
  schedule?: string;
  capacity?: number;
  seatsRemaining?: number;
  cover?: PublicMedia;
}

export interface PublicInstructorItem {
  id: string;
  name: string;
  role: string;
  specializations: string[];
  bio: string;
  photo?: PublicMedia;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
}

export interface SourceAvailability {
  available: boolean;
  reason?: string;
}

export interface PublicHomeResponse {
  data: {
    news: PublicNewsItem[];
    events: PublicEventItem[];
    courses: PublicCourseItem[];
    committees: CommitteeTrack[];
  };
  meta: {
    locale: Locale;
    generatedAt: string;
    sources: {
      news: SourceAvailability;
      events: SourceAvailability;
      courses: SourceAvailability;
      committees: SourceAvailability;
    };
  };
}

export interface ApiMeta {
  locale: Locale;
  generatedAt: string;
  page?: number;
  limit?: number;
  hasMore?: boolean;
  total?: number;
  audience?: "public" | "student" | "instructor";
  scope?: EventScope;
  count?: number;
}

export type {
  CommitteeOperationalStatus,
  CommitteeRecord,
  CommitteeRecruitmentStatus,
  CommitteeTrack,
};
