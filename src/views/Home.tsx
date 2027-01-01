"use client";

import { ArrowDown, BookOpen, CalendarDays, Newspaper } from "lucide-react";
import { pick, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content, type HomeContent } from "../services";
import { fetchCommittees, type CommitteeTrack } from "../services/committees";
import { beliefs } from "../content/copy";
import { ActivityList } from "../components/Committees";
import { CourseCard, EventCard, FeaturedNews, NewsCard } from "../components/Cards";
import Reveal from "../components/Reveal";
import {
  Async,
  ButtonLink,
  CardSkeletons,
  EmptyState,
  ErrorState,
  SectionHeader,
  TextLink,
} from "../components/ui";

function Hero() {
  const t = useT();
  return (
    <section className="hero">
      <div className="hero-grid" aria-hidden />
      <div className="container hero-layout">
        <div className="hero-copy">
          <h1 className="hero-title">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              {t("Together,", "معًا،")}
            </span>
            <span style={{ "--i": 1 } as React.CSSProperties}>
              {t("We", "نحن")}
            </span>
            <span className="is-accent" style={{ "--i": 2 } as React.CSSProperties}>
              {t("Can.", "نستطيع.")}
            </span>
          </h1>
          <p className="hero-lead">
            {t(
              "ONLINE began by helping students at the Faculty of Computers and Artificial Intelligence at Capital University learn, explore research, and build together. Now we’re expanding across Egypt through accessible learning, mentorship, research, and collaborative projects.",
              "بدأ ONLINE بمساعدة طلاب كلية الحاسبات والذكاء الاصطناعي بجامعة العاصمة على التعلّم واستكشاف البحث العلمي والبناء معًا. واليوم نوسّع دعمنا للطلاب في أنحاء مصر من خلال التعلّم المتاح والإرشاد والبحث والمشاريع التعاونية.",
            )}
          </p>
          <div className="hero-actions">
            <ButtonLink to={href("apply", "member")}>
              {t("Apply as a Member", "التقديم كعضو")}
            </ButtonLink>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                document
                  .getElementById("what-we-do")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              <span>{t("Explore What We Do", "اكتشف ما نقوم به")}</span>
              <ArrowDown size={18} aria-hidden />
            </button>
          </div>
        </div>
        <figure className="hero-visual">
          <div className="hero-words-stage">
            {[
              t("Learn", "تعلّم"),
              t("Explore", "استكشف"),
              t("Build", "ابنِ"),
              t("Connect", "تواصل"),
            ].map((word, i) => (
              <span key={word} style={{ "--i": i } as React.CSSProperties}>
                {word}
              </span>
            ))}
          </div>
          <figcaption className="hero-word-caption">
            <span className="hero-caption-dot" aria-hidden />
            {t("Start with curiosity. Grow together.", "ابدأ بالفضول، وانمُ معًا.")}
          </figcaption>
        </figure>
      </div>
      <div className="container hero-foot" aria-hidden>
        {[
          t("Learning", "التعلّم"),
          t("Research", "البحث العلمي"),
          t("Technology", "التكنولوجيا"),
          t("Community", "المجتمع"),
        ].map((label, i) => (
          <span key={label}>
            <small>0{i + 1}</small>
            {label}
          </span>
        ))}
      </div>
    </section>
  );
}

function Intro() {
  const t = useT();
  return (
    <section className="section">
      <div className="container intro">
        <Reveal className="intro-label">
          <p className="eyebrow">
            <span className="eyebrow-index">01</span>
            {t("About ONLINE", "عن ONLINE")}
          </p>
          <TextLink to={href("about")}>{t("Our story", "قصتنا")}</TextLink>
        </Reveal>
        <Reveal as="p" className="intro-statement">
          {t("ONLINE is a student-led community where we ", "ONLINE مجتمع يقوده الطلاب، ")}
          <mark>{t("learn together", "نتعلّم فيه معًا")}</mark>
          {t(", ", "، و")}
          <mark>{t("question research", "نناقش الأبحاث")}</mark>
          {t(" and ", "، و")}
          <mark>{t("build what we imagine", "نبني ما نتخيّله")}</mark>
          {t(" — beyond the lecture hall.", " — خارج حدود قاعة المحاضرات.")}
        </Reveal>
      </div>
    </section>
  );
}

function Beliefs() {
  const t = useT();
  const { lang } = useLang();
  return (
    <section className="section surface-ice" id="what-we-do">
      <div className="container split">
        <div>
          <SectionHeader
            index="02"
            eyebrow={t("What we believe", "ما نؤمن به")}
            title={t("Three ideas guide everything we do.", "ثلاث أفكار توجّه كل ما نقوم به.")}
          />
          <Reveal as="ol" className="belief-list" stagger>
            {beliefs.map((b, i) => (
              <li key={b.en} style={{ "--i": i } as React.CSSProperties}>
                <span className="belief-num">{String(i + 1).padStart(2, "0")}</span>
                <p>{pick(b, lang)}</p>
              </li>
            ))}
          </Reveal>
        </div>
        <div>
          <p className="eyebrow">{t("What we do", "ما نقوم به")}</p>
          <ActivityList />
        </div>
      </div>
    </section>
  );
}

function Committees() {
  const t = useT();
  const { lang } = useLang();
  const committees = useResource<CommitteeTrack[]>(
    (signal) => fetchCommittees(lang, "instructor", signal),
    [lang],
  );
  return (
    <section className="section surface-navy">
      <div className="container">
        <SectionHeader
          tone="dark"
          index="03"
          eyebrow={t("Committees", "اللجان")}
          title={t("Our committees. One community.", "لجاننا. مجتمع واحد.")}
          lead={t(
            "Technical tracks and operational committees across ONLINE.",
            "المسارات التقنية واللجان التشغيلية في ONLINE.",
          )}
          action={
            <TextLink to={href("apply", "member")}>
              {t("Apply as a Member", "التقديم كعضو")}
            </TextLink>
          }
        />
        {committees.status === "loading" && (
          <p className="home-tracks-loading" role="status">
            {t("Loading committees and tracks…", "جارٍ تحميل اللجان والمسارات…")}
          </p>
        )}
        {committees.status === "error" && <ErrorState onRetry={committees.retry} />}
        {committees.status === "ready" &&
          (committees.data.length ? (
            <Reveal as="ul" className="home-tracks-grid" stagger>
              {committees.data.map((track, i) => (
                <li
                  key={track.id}
                  className="home-track-item"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <span className="home-track-index" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="home-track-name">{track.name}</span>
                </li>
              ))}
            </Reveal>
          ) : (
            <EmptyState
              icon={<BookOpen size={24} />}
              title={t(
                "No committees or tracks are listed yet.",
                "لا توجد لجان أو مسارات مدرجة حتى الآن.",
              )}
            />
          ))}
      </div>
    </section>
  );
}

function Featured({ initialHome }: { initialHome?: HomeContent }) {
  const t = useT();
  const { lang } = useLang();
  const home = useResource((signal) => content.getHome(lang, signal), [lang], {
    initialData: initialHome,
    initialDeps: ["en"],
  });
  return (
    <>
      <section className="section">
        <div className="container">
          <SectionHeader
            index="04"
            eyebrow={t("Upcoming events", "الفعاليات القادمة")}
            title={t("Meet us in the room.", "قابلنا في الفعاليات.")}
            action={<TextLink to={href("events")}>{t("All events", "كل الفعاليات")}</TextLink>}
          />
          <Async resource={home}>
            {(data) =>
              data.events.length ? (
                <Reveal className="card-grid" stagger>
                  {data.events.map((e) => (
                    <EventCard key={e.id} event={e} />
                  ))}
                </Reveal>
              ) : (
                <EmptyState
                  icon={<CalendarDays size={28} />}
                  title={t("No upcoming events right now", "لا توجد فعاليات قادمة حاليًا")}
                  body={t(
                    "New events are announced here and on our social channels.",
                    "نعلن عن الفعاليات الجديدة هنا وعلى قنواتنا الاجتماعية.",
                  )}
                />
              )
            }
          </Async>
        </div>
      </section>

      <section className="section surface-mist">
        <div className="container">
          <SectionHeader
            index="05"
            eyebrow={t("Latest news", "آخر الأخبار")}
            title={t("Stories from the community.", "قصص من المجتمع.")}
            action={<TextLink to={href("news")}>{t("All news", "كل الأخبار")}</TextLink>}
          />
          <Async resource={home} skeleton={<CardSkeletons count={2} />}>
            {(data) =>
              data.news.length ? (
                <Reveal className="news-home">
                  <FeaturedNews article={data.news[0]} />
                  <div className="news-home-side">
                    {data.news.slice(1, 3).map((a) => (
                      <NewsCard key={a.slug} article={a} />
                    ))}
                  </div>
                </Reveal>
              ) : (
                <EmptyState
                  icon={<Newspaper size={28} />}
                  title={t("No published news yet", "لا توجد أخبار منشورة بعد")}
                />
              )
            }
          </Async>
        </div>
      </section>

      <section className="section surface-navy">
        <div className="container">
          <SectionHeader
            tone="dark"
            index="06"
            eyebrow={t("Open for registration", "التسجيل مفتوح")}
            title={t("Courses you can join now.", "دورات يمكنك الانضمام إليها الآن.")}
            action={
              <TextLink to={href("courses")}>{t("Course catalogue", "كتالوج الدورات")}</TextLink>
            }
          />
          <Async resource={home}>
            {(data) =>
              data.courses.length ? (
                <Reveal className="card-grid" stagger>
                  {data.courses.map((c) => (
                    <CourseCard key={c.id} course={c} />
                  ))}
                </Reveal>
              ) : (
                <EmptyState
                  icon={<BookOpen size={28} />}
                  title={t(
                    "No courses are open for registration",
                    "لا توجد دورات متاحة للتسجيل حاليًا",
                  )}
                  body={t(
                    "When registration opens, courses will appear here first.",
                    "عند فتح التسجيل ستظهر الدورات هنا أولًا.",
                  )}
                />
              )
            }
          </Async>
        </div>
      </section>
    </>
  );
}

function JoinBand() {
  const t = useT();
  return (
    <section className="join-band">
      <div className="container join-band-inner">
        <Reveal>
          <p className="eyebrow">
            <span className="eyebrow-index">07</span>
            {t("Get involved", "شارك معنا")}
          </p>
          <h2 className="join-title">
            {t("Your next idea", "فكرتك القادمة")} <em>{t("needs a team.", "تحتاج إلى فريق.")}</em>
          </h2>
        </Reveal>
        <Reveal className="join-band-side">
          <p>
            {t(
              "Apply to join ONLINE as a member and find your place in our community.",
              "قدّم للانضمام إلى ONLINE كعضو واعثر على مكانك في مجتمعنا.",
            )}
          </p>
          <div className="hero-actions">
            <ButtonLink to={href("apply", "member")}>
              {t("Apply as a Member", "التقديم كعضو")}
            </ButtonLink>
            <ButtonLink to={href("courses", "register")} variant="secondary">
              {t("Course Registration", "التسجيل في الدورات")}
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home({ initialHome }: { initialHome?: HomeContent }) {
  return (
    <>
      <Hero />
      <Intro />
      <Beliefs />
      <Committees />
      <Featured initialHome={initialHome} />
      <JoinBand />
    </>
  );
}
