"use client";

import { useState } from "react";
import { BookOpen, Check } from "lucide-react";
import { useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content, type Course } from "../services";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import { CourseCard, CourseFacts } from "../components/Cards";
import { Async, ButtonLink, CardSkeletons, Chips, EmptyState, TextLink } from "../components/ui";

function Catalogue({ initialCourses }: { initialCourses?: Course[] }) {
  const t = useT();
  const { lang } = useLang();
  const [category, setCategory] = useState("all");
  const courses = useResource((signal) => content.listOpenCourses(lang, signal), [lang], {
    initialData: initialCourses,
    initialDeps: ["en"],
  });
  return (
    <>
      <PageHero
        eyebrow={t("Courses", "الدورات")}
        title={
          <>
            {t("Learn it properly.", "تعلّمها كما يجب.")}{" "}
            <em>{t("Learn it together.", "وتعلّمها مع الآخرين.")}</em>
          </>
        }
        lead={t(
          "Current courses published by ONLINE. To join the community, apply for membership.",
          "الدورات المنشورة حاليًا من ONLINE. للانضمام إلى المجتمع، قدّم طلب العضوية.",
        )}
      />
      <section className="section section-tight">
        <div className="container">
          <Async resource={courses}>
            {(list) => {
              if (!list.length)
                return (
                  <EmptyState
                    icon={<BookOpen size={28} />}
                    title={t("Registration isn’t open right now", "التسجيل غير متاح حاليًا")}
                    body={t(
                      "New courses open each term. Follow ONLINE on our social channels to hear first, or apply for community membership.",
                      "تُفتح دورات جديدة كل فصل دراسي. تابع ONLINE على قنواتنا لتعرف أولًا، أو قدّم طلب العضوية.",
                    )}
                    action={
                      <ButtonLink to={href("apply", "member")} variant="secondary">
                        {t("Apply as a Member", "التقديم كعضو")}
                      </ButtonLink>
                    }
                  />
                );
              const filtered = list.filter((c) => category === "all" || c.category === category);
              return (
                <>
                  <div className="toolbar">
                    <Chips
                      label={t("Filter by category", "تصفية حسب التصنيف")}
                      value={category}
                      onChange={setCategory}
                      options={[
                        { value: "all", label: t("All courses", "كل الدورات") },
                        ...Array.from(new Set(list.map((c) => c.category))).map((c) => ({
                          value: c,
                          label: c,
                        })),
                      ]}
                    />
                    <TextLink to={href("courses", "register")}>
                      {t("Register for a course", "سجّل في دورة")}
                    </TextLink>
                  </div>
                  <Reveal className="card-grid" stagger key={category}>
                    {filtered.map((c) => (
                      <CourseCard key={c.id} course={c} />
                    ))}
                  </Reveal>
                </>
              );
            }}
          </Async>
        </div>
      </section>
    </>
  );
}

function CourseDetail({ id, initialCourse }: { id: string; initialCourse?: Course | null }) {
  const t = useT();
  const { lang } = useLang();
  const course = useResource((signal) => content.getCourse(lang, id, signal), [lang, id], {
    initialData: initialCourse === undefined ? undefined : initialCourse,
    initialDeps: ["en", id],
  });
  return (
    <Async
      resource={course}
      skeleton={
        <section className="section">
          <div className="container">
            <CardSkeletons count={1} />
          </div>
        </section>
      }
    >
      {(c) =>
        !c ? (
          <section className="section">
            <div className="container">
              <EmptyState
                icon={<BookOpen size={28} />}
                title={t("This course isn’t open for registration", "هذه الدورة غير متاحة للتسجيل")}
                body={t(
                  "It may be full, closed or not yet published.",
                  "ربما اكتمل العدد أو أُغلق التسجيل أو لم تُنشر بعد.",
                )}
                action={
                  <TextLink to={href("courses")}>
                    {t("See open courses", "الدورات المتاحة")}
                  </TextLink>
                }
              />
            </div>
          </section>
        ) : (
          <>
            <PageHero
              eyebrow={c.category}
              trail={{ label: t("Courses", "الدورات"), to: href("courses") }}
              title={c.title}
              lead={c.summary}
            >
              <p className="hero-meta">{t("Registration open", "التسجيل مفتوح")}</p>
            </PageHero>
            <section className="section">
              <div className="container detail-layout">
                <div className="detail-main prose">
                  {c.description.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                  {c.outcomes.length > 0 && (
                    <>
                      <h2>{t("What you’ll learn", "ماذا ستتعلّم")}</h2>
                      <ul className="outcomes">
                        {c.outcomes.map((o) => (
                          <li key={o}>
                            <Check size={18} aria-hidden />
                            {o}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
                <aside className="detail-aside">
                  <CourseFacts course={c} />
                  <ButtonLink
                    to={`${href("courses", "register")}?course=${encodeURIComponent(c.id)}`}
                    className="btn-block"
                  >
                    {t("Register for this course", "سجّل في هذه الدورة")}
                  </ButtonLink>
                  <TextLink to={href("apply", "member")}>
                    {t("Or apply as a member", "أو قدّم كعضو")}
                  </TextLink>
                  <p className="aside-note">
                    {t(
                      "Select up to two open courses. Membership applications use a separate form.",
                      "اختر حتى دورتين متاحتين. طلبات العضوية لها نموذج منفصل.",
                    )}
                  </p>
                </aside>
              </div>
            </section>
          </>
        )
      }
    </Async>
  );
}

export default function Courses({
  id,
  initialCourses,
  initialCourse,
}: {
  id?: string;
  initialCourses?: Course[];
  initialCourse?: Course | null;
}) {
  return id ? (
    <CourseDetail id={id} initialCourse={initialCourse} />
  ) : (
    <Catalogue initialCourses={initialCourses} />
  );
}
