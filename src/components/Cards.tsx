"use client";

import Link from "next/link";
import { CalendarDays, Clock, Globe, MapPin, MonitorSmartphone, Signal } from "lucide-react";
import { formatDate, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import type { CommunityEvent, Course, NewsArticle, PublicProfile } from "../services";
import { isSafeHttpsUrl } from "../services/policy";
import Img from "./Img";
import { BrandIcon, LogoMark } from "./Icons";
import { Arrow } from "./ui";

export function NewsCard({ article }: { article: NewsArticle }) {
  const { lang } = useLang();
  return (
    <Link className="card news-card" href={href("news", article.slug)}>
      <div className="card-media">
        <Img
          media={article.cover}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
        />
      </div>
      <div className="card-body">
        <p className="meta">
          <span className="meta-strong">{article.category}</span>
          <span aria-hidden>·</span>
          <time dateTime={article.publishedAt}>
            {formatDate(article.publishedAt, lang, { dateStyle: "medium" })}
          </time>
        </p>
        <h3 className="card-title">{article.title}</h3>
        <p className="card-text">{article.excerpt}</p>
        <span className="card-more">
          <Arrow />
        </span>
      </div>
    </Link>
  );
}

export function FeaturedNews({ article }: { article: NewsArticle }) {
  const { lang } = useLang();
  const t = useT();
  return (
    <Link className="featured-story" href={href("news", article.slug)}>
      <div className="featured-media">
        <Img media={article.cover} sizes="(min-width: 1024px) 720px, 100vw" />
      </div>
      <div className="featured-body">
        <p className="eyebrow">{t("Featured story", "قصة مميزة")}</p>
        <h3>{article.title}</h3>
        <p>{article.excerpt}</p>
        <p className="meta">
          <span className="meta-strong">{article.category}</span>
          <span aria-hidden>·</span>
          <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, lang)}</time>
        </p>
        <span className="text-link">
          <span>{t("Read the story", "اقرأ القصة")}</span>
          <Arrow size={16} />
        </span>
      </div>
    </Link>
  );
}

export function DateTile({ iso, tone = "light" }: { iso: string; tone?: "light" | "dark" }) {
  const { lang } = useLang();
  return (
    <span className={`date-tile date-tile-${tone}`} aria-hidden>
      <strong>{formatDate(iso, lang, { day: "numeric" })}</strong>
      <span>{formatDate(iso, lang, { month: "short" })}</span>
    </span>
  );
}

export function EventCard({ event }: { event: CommunityEvent }) {
  const { lang } = useLang();
  return (
    <Link className="card event-card" href={href("events", event.id)}>
      <div className="card-media">
        <Img
          media={event.cover}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
        />
        <DateTile iso={event.startsAt} />
      </div>
      <div className="card-body">
        <p className="meta">
          <span className="meta-strong">{event.category}</span>
        </p>
        <h3 className="card-title">{event.title}</h3>
        <p className="card-text">{event.summary}</p>
        <ul className="facts">
          <li>
            <CalendarDays size={16} aria-hidden />
            <time dateTime={event.startsAt}>
              {formatDate(event.startsAt, lang, {
                weekday: "short",
                day: "numeric",
                month: "long",
                hour: "numeric",
                minute: "2-digit",
              })}
            </time>
          </li>
          {event.location && (
            <li>
              <MapPin size={16} aria-hidden />
              {event.location}
            </li>
          )}
        </ul>
      </div>
    </Link>
  );
}

export function EventRow({ event, past }: { event: CommunityEvent; past: boolean }) {
  const { lang } = useLang();
  return (
    <Link className={`event-row ${past ? "is-past" : ""}`} href={href("events", event.id)}>
      <DateTile iso={event.startsAt} />
      <div className="event-row-body">
        <p className="meta">
          <span className="meta-strong">{event.category}</span>
        </p>
        <h3>{event.title}</h3>
        <p className="card-text">{event.summary}</p>
        <ul className="facts">
          <li>
            <Clock size={16} aria-hidden />
            <time dateTime={event.startsAt}>
              {formatDate(event.startsAt, lang, {
                hour: "numeric",
                minute: "2-digit",
                weekday: "long",
              })}
            </time>
          </li>
          {event.location && (
            <li>
              <MapPin size={16} aria-hidden />
              {event.location}
            </li>
          )}
        </ul>
      </div>
      <div className="event-row-media">
        <Img media={event.cover} sizes="240px" />
      </div>
      <span className="event-row-arrow">
        <Arrow />
      </span>
    </Link>
  );
}

export function CourseFacts({ course }: { course: Course }) {
  return (
    <ul className="facts facts-inline">
      <li>
        <Signal size={16} aria-hidden />
        {course.level}
      </li>
      <li>
        <MonitorSmartphone size={16} aria-hidden />
        {course.delivery}
      </li>
      {course.schedule && (
        <li>
          <CalendarDays size={16} aria-hidden />
          {course.schedule}
        </li>
      )}
    </ul>
  );
}

export function CourseCard({ course }: { course: Course }) {
  const t = useT();
  return (
    <article className="card course-card">
      <div className="card-body">
        <p className="meta">
          <span className="meta-strong">{course.category}</span>
        </p>
        <h3 className="card-title">
          <Link href={href("courses", course.id)} className="stretched">
            {course.title}
          </Link>
        </h3>
        <p className="card-text">{course.summary}</p>
        <CourseFacts course={course} />
        <div className="course-actions">
          <Link className="btn btn-primary btn-small" href={href("courses", course.id)}>
            <span>{t("Details", "التفاصيل")}</span>
            <Arrow size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProfileCard({ profile }: { profile: PublicProfile }) {
  const t = useT();
  const links = [
    profile.linkedinUrl && isSafeHttpsUrl(profile.linkedinUrl)
      ? {
          key: "linkedin",
          url: profile.linkedinUrl,
          label: `${profile.name} — LinkedIn`,
          title: "LinkedIn",
          icon: <BrandIcon name="linkedin" size={16} />,
        }
      : null,
    profile.githubUrl && isSafeHttpsUrl(profile.githubUrl)
      ? {
          key: "github",
          url: profile.githubUrl,
          label: `${profile.name} — GitHub`,
          title: "GitHub",
          icon: <BrandIcon name="github" size={16} />,
        }
      : null,
    profile.portfolioUrl && isSafeHttpsUrl(profile.portfolioUrl)
      ? {
          key: "portfolio",
          url: profile.portfolioUrl,
          label: t(`${profile.name} — Portfolio`, `${profile.name} — معرض الأعمال`),
          title: t("Portfolio", "معرض الأعمال"),
          icon: <Globe size={16} aria-hidden />,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <article className="profile-card">
      <div className="profile-photo">
        {profile.photo ? (
          <Img media={profile.photo} sizes="240px" />
        ) : (
          <span className="profile-monogram" aria-hidden>
            <LogoMark size={44} />
          </span>
        )}
      </div>
      <div>
        <h3>{profile.name}</h3>
        <p className="profile-role">{profile.role}</p>
        <p className="card-text">{profile.bio}</p>
        {links.length > 0 && (
          <ul className="profile-links" aria-label={t("Profile links", "روابط الملف")}>
            {links.map((link) => (
              <li key={link.key}>
                <a
                  className="profile-link"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={link.label}
                  title={link.title}
                >
                  {link.icon}
                  <span className="sr-only">{link.title}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
