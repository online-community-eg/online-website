"use client";

import { useState } from "react";
import { CalendarDays, CalendarX2, Clock, ExternalLink, MapPin } from "lucide-react";
import { formatDate, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content, type CommunityEvent, type EventScope } from "../services";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import Img from "../components/Img";
import { DateTile, EventRow } from "../components/Cards";
import { useToast } from "../components/Toast";
import { Async, CardSkeletons, Chips, EmptyState, TextLink } from "../components/ui";

function EventList({
  initialScope,
  initialEvents,
}: {
  initialScope: EventScope;
  initialEvents?: CommunityEvent[];
}) {
  const t = useT();
  const { lang } = useLang();
  const [scope, setScope] = useState<EventScope>(initialScope);
  const [category, setCategory] = useState("all");
  const events = useResource((signal) => content.listEvents(lang, scope, signal), [lang, scope], {
    initialData: initialEvents,
    initialDeps: ["en", initialScope],
  });
  return (
    <>
      <PageHero
        eyebrow={t("Events", "الفعاليات")}
        title={
          <>
            {t("Workshops, talks and", "ورش عمل ومحاضرات")}{" "}
            <em>{t("time together.", "ووقت نقضيه معًا.")}</em>
          </>
        }
        lead={t(
          "Public events organised by ONLINE. Everyone curious is welcome.",
          "فعاليات عامة ينظّمها ONLINE، ومرحبًا بكل فضولي.",
        )}
      />
      <section className="section section-tight">
        <div className="container">
          <div className="toolbar">
            <div
              className="segmented"
              role="tablist"
              aria-label={t("Event period", "فترة الفعاليات")}
            >
              {(["upcoming", "past"] as const).map((s) => (
                <button
                  key={s}
                  role="tab"
                  type="button"
                  aria-selected={scope === s}
                  onClick={() => {
                    setScope(s);
                    setCategory("all");
                  }}
                >
                  {s === "upcoming" ? t("Upcoming", "القادمة") : t("Past events", "السابقة")}
                </button>
              ))}
            </div>
            {events.status === "ready" && events.data.length > 0 && (
              <Chips
                label={t("Filter by type", "تصفية حسب النوع")}
                value={category}
                onChange={setCategory}
                options={[
                  { value: "all", label: t("All types", "كل الأنواع") },
                  ...Array.from(new Set(events.data.map((e) => e.category))).map((c) => ({
                    value: c,
                    label: c,
                  })),
                ]}
              />
            )}
          </div>
          <Async resource={events} skeleton={<CardSkeletons count={3} variant="row" />}>
            {(list) => {
              const filtered = list.filter((e) => category === "all" || e.category === category);
              return filtered.length ? (
                <Reveal className="stack" stagger key={scope + category}>
                  {filtered.map((e) => (
                    <EventRow key={e.id} event={e} past={scope === "past"} />
                  ))}
                </Reveal>
              ) : (
                <EmptyState
                  icon={<CalendarDays size={28} />}
                  title={
                    scope === "upcoming"
                      ? t("No upcoming events right now", "لا توجد فعاليات قادمة حاليًا")
                      : t("No past events to show", "لا توجد فعاليات سابقة لعرضها")
                  }
                  body={t(
                    "New events are announced here and on our social channels.",
                    "نعلن عن الفعاليات الجديدة هنا وعلى قنواتنا الاجتماعية.",
                  )}
                />
              );
            }}
          </Async>
        </div>
      </section>
    </>
  );
}

function EventDetail({
  id,
  initialEvent,
}: {
  id: string;
  initialEvent?: { event: CommunityEvent; scope: EventScope } | null;
}) {
  const t = useT();
  const { lang } = useLang();
  const toast = useToast();
  const result = useResource((signal) => content.getEvent(lang, id, signal), [lang, id], {
    initialData: initialEvent === undefined ? undefined : initialEvent,
    initialDeps: ["en", id],
  });
  return (
    <Async
      resource={result}
      skeleton={
        <section className="section">
          <div className="container">
            <CardSkeletons count={1} />
          </div>
        </section>
      }
    >
      {(data) => {
        if (!data)
          return (
            <section className="section">
              <div className="container">
                <EmptyState
                  icon={<CalendarX2 size={28} />}
                  title={t("This event isn’t available", "هذه الفعالية غير متاحة")}
                  action={
                    <TextLink to={href("events")}>{t("See all events", "كل الفعاليات")}</TextLink>
                  }
                />
              </div>
            </section>
          );
        const { event, scope } = data;
        const past = scope === "past";
        return (
          <>
            <PageHero
              eyebrow={event.category}
              trail={{ label: t("Events", "الفعاليات"), to: href("events") }}
              title={event.title}
              lead={event.summary}
            >
              <p className="hero-meta">
                {past
                  ? t("This event has ended", "انتهت هذه الفعالية")
                  : t("Upcoming event", "فعالية قادمة")}
              </p>
            </PageHero>
            <section className="section">
              <div className="container detail-layout">
                <div className="detail-main">
                  {event.cover && (
                    <div className="detail-cover">
                      <Img media={event.cover} sizes="(min-width: 1024px) 760px, 100vw" />
                    </div>
                  )}
                  <div className="prose">
                    {event.description.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                </div>
                <aside className="detail-aside">
                  <DateTile iso={event.startsAt} tone="dark" />
                  <ul className="facts facts-stacked">
                    <li>
                      <CalendarDays size={18} aria-hidden />
                      <time dateTime={event.startsAt}>
                        {formatDate(event.startsAt, lang, { dateStyle: "full" })}
                      </time>
                    </li>
                    <li>
                      <Clock size={18} aria-hidden />
                      {formatDate(event.startsAt, lang, { hour: "numeric", minute: "2-digit" })}
                      {event.endsAt &&
                        ` – ${formatDate(event.endsAt, lang, { hour: "numeric", minute: "2-digit" })}`}
                    </li>
                    {event.location && (
                      <li>
                        <MapPin size={18} aria-hidden />
                        {event.location}
                      </li>
                    )}
                  </ul>
                  {past ? (
                    <p className="aside-note">
                      {t(
                        "Registration is closed for past events.",
                        "التسجيل مغلق للفعاليات السابقة.",
                      )}
                    </p>
                  ) : event.registrationUrl ? (
                    <a
                      className="btn btn-primary btn-block"
                      href={event.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{t("Register for this event", "سجّل في الفعالية")}</span>
                      <ExternalLink size={17} aria-hidden />
                    </a>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-block"
                        onClick={() =>
                          toast(
                            t(
                              "Registration details will be announced soon.",
                              "سيُعلن عن تفاصيل التسجيل قريبًا.",
                            ),
                          )
                        }
                      >
                        <span>{t("Register for this event", "سجّل في الفعالية")}</span>
                      </button>
                      <p className="aside-note">
                        {t(
                          "The registration link will be shared here once it is published.",
                          "سيُشارك رابط التسجيل هنا فور نشره.",
                        )}
                      </p>
                    </>
                  )}
                </aside>
              </div>
            </section>
          </>
        );
      }}
    </Async>
  );
}

export default function Events({
  id,
  initialEvents,
  initialEvent,
}: {
  id?: string;
  initialEvents?: CommunityEvent[];
  initialEvent?: { event: CommunityEvent; scope: EventScope } | null;
}) {
  if (id === "past") return <EventList initialScope="past" initialEvents={initialEvents} />;
  return id ? (
    <EventDetail id={id} initialEvent={initialEvent} />
  ) : (
    <EventList initialScope="upcoming" initialEvents={initialEvents} />
  );
}
