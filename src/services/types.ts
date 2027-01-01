import type { Lang, Localized } from "../i18n";

/* ------------------------------------------------------------------ */
/* Public view models: the only shapes UI components ever receive.     */
/* ------------------------------------------------------------------ */

export type Media = { src: string; srcSet?: string; alt: string; width: number; height: number };

export type NewsArticle = {
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  category: string;
  publishedAt: string;
  cover?: Media;
};

export type EventScope = "upcoming" | "past";
export type CommunityEvent = {
  id: string;
  title: string;
  summary: string;
  description: string[];
  category: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  cover?: Media;
  /** HTTPS registration link, when one has been published. */
  registrationUrl?: string;
};

export type Course = {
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
  cover?: Media;
};

export type PublicProfile = {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo?: Media;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
};

export type Page<T> = { items: T[]; page: number; hasMore: boolean };

export type HomeContent = {
  events: CommunityEvent[];
  news: NewsArticle[];
  courses: Course[];
};

/** Everything the interface needs to read. Swap the implementation, not the UI. */
export interface ContentService {
  getHome(lang: Lang, signal?: AbortSignal): Promise<HomeContent>;
  listNews(lang: Lang, page: number, signal?: AbortSignal): Promise<Page<NewsArticle>>;
  getArticle(
    lang: Lang,
    slug: string,
    signal?: AbortSignal,
  ): Promise<{ article: NewsArticle; related: NewsArticle[] } | null>;
  listEvents(lang: Lang, scope: EventScope, signal?: AbortSignal): Promise<CommunityEvent[]>;
  getEvent(
    lang: Lang,
    id: string,
    signal?: AbortSignal,
  ): Promise<{ event: CommunityEvent; scope: EventScope } | null>;
  listOpenCourses(lang: Lang, signal?: AbortSignal): Promise<Course[]>;
  getCourse(lang: Lang, id: string, signal?: AbortSignal): Promise<Course | null>;
  listInstructors(lang: Lang, signal?: AbortSignal): Promise<PublicProfile[]>;
  listLeadership(lang: Lang, signal?: AbortSignal): Promise<PublicProfile[]>;
}

/* ------------------------------------------------------------------ */
/* Submissions: write-only. There are intentionally no read methods.   */
/* ------------------------------------------------------------------ */

export type MembershipApplication = {
  fullName: string;
  email: string;
  phone: string;
  academicYear: string;
  committees: string[];
  skills?: string;
  cv: File;
  consent: true;
};

export type CourseRegistration = {
  fullName: string;
  email: string;
  phone: string;
  university: string;
  faculty: string;
  department: string;
  academicYear: string;
  studentId?: string;
  courseIds: string[];
  consent: true;
};

export type InstructorApplication = {
  fullName: string;
  email: string;
  phone: string;
  /** Professional specialization (kept separate from committee track selection). */
  specialization: string;
  /** Selected committee/track IDs from `/api/v1/committees?audience=instructor`. */
  trackIds: string[];
  yearsOfExperience: number;
  qualifications: string;
  teachingBio: string;
  availability: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  cv: File;
  consent: true;
};

export type SubmissionReceipt = { reference: string };

export interface SubmissionService {
  submitMembership(application: MembershipApplication): Promise<SubmissionReceipt>;
  submitCourseRegistration(registration: CourseRegistration): Promise<SubmissionReceipt>;
  submitInstructorApplication(application: InstructorApplication): Promise<SubmissionReceipt>;
}

export type SubmissionErrorReason =
  | "invalid"
  | "unavailable"
  | "disabled"
  | "rate_limited"
  | "ineligible"
  | "capacity_full";

export class SubmissionError extends Error {
  constructor(
    public reason: SubmissionErrorReason,
    public serverMessage?: string,
  ) {
    super(serverMessage ?? reason);
  }
}

/* ------------------------------------------------------------------ */
/* Source records: what a provider adapter returns before the public   */
/* policy is applied. Localized fields stay together; nothing else     */
/* (owners, relations, notes) belongs in these shapes.                 */
/* ------------------------------------------------------------------ */

export type SourceMedia = {
  file: string;
  alt: Localized;
  width: number;
  height: number;
  small?: string;
};

export type NewsRecord = {
  slug: string;
  status: "Draft" | "In Review" | "Published";
  channels: string[];
  title: Localized;
  excerpt: Localized;
  body: Localized[];
  category: Localized;
  publishedAt: string;
  cover?: SourceMedia;
  sample?: boolean;
};

export type EventRecord = {
  id: string;
  publicEvent: boolean;
  status: "Scheduled" | "Completed" | "Cancelled" | "Postponed";
  title: Localized;
  summary: Localized;
  description: Localized[];
  category: Localized;
  startsAt: string;
  endsAt?: string;
  location?: Localized;
  cover?: SourceMedia;
  registrationUrl?: string;
  sample?: boolean;
};

export type CourseRecord = {
  id: string;
  publicListing: boolean;
  status: "Draft" | "Registration Open" | "Registration Closed" | "Cancelled";
  title: Localized;
  summary: Localized;
  description: Localized[];
  outcomes: Localized[];
  category: Localized;
  level: Localized;
  delivery: Localized;
  schedule?: Localized;
  capacity?: number;
  seatsTaken?: number;
  sample?: boolean;
};

export type ProfileRecord = {
  id: string;
  approvedForPublic: boolean;
  name: Localized;
  role: Localized;
  bio: Localized;
  photo?: SourceMedia;
};

export interface ContentSource {
  news(): Promise<NewsRecord[]>;
  events(): Promise<EventRecord[]>;
  courses(): Promise<CourseRecord[]>;
  instructors(): Promise<ProfileRecord[]>;
  leadership(): Promise<ProfileRecord[]>;
}
