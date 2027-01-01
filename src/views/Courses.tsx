"use client";

import { useState } from "react";
import { BookOpen, Check } from "lucide-react";
import { useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content } from "../services";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import { CourseCard, CourseFacts } from "../components/Cards";
import { Async, ButtonLink, CardSkeletons, Chips, EmptyState, TextLink } from "../components/ui";

function Catalogue() {
  const t = useT();
  const { lang } = useLang();
  const [category, setCategory] = useState("all");
  const courses = useResource((signal) => content.listOpenCourses(lang, signal), [lang]);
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
          "Current courses published by ONLINE. Interested in learning with us? Join as a learner.",
          "الدورات المنشورة حاليًا من ONLINE. هل تودّ التعلّم معنا؟ انضم كمتعلّم.",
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
                      "New courses open each term. Follow ONLINE on our social channels to hear first, or apply to teach a course yourself.",
                      "تُفتح دورات جديدة كل فصل دراسي. تابع ONLINE على قنواتنا لتعرف أولًا، أو تقدّم لتدريس دورة بنفسك.",
                    )}
                    action={
                      <ButtonLink to={href("apply", "instructor")} variant="secondary">
                        {t("Teach with ONLINE", "درّب مع ONLINE")}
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
                    <TextLink to={href("apply", "student")}>
                      {t("Join as a Learner", "انضم كمتعلّم")}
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

function CourseDetail({ id }: { id: string }) {
  const t = useT();
  const { lang } = useLang();
  const course = useResource((signal) => content.getCourse(lang, id, signal), [lang, id]);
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
                  <ButtonLink to={href("apply", "student")} className="btn-block">
                    {t("Join as a Learner", "انضم كمتعلّم")}
                  </ButtonLink>
                  <p className="aside-note">
                    {t(
                      "Apply as a learner to share your preferred learning tracks.",
                      "قدّم كمتعلّم لتحديد مساراتك التعليمية المفضّلة.",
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

export default function Courses({ id }: { id?: string }) {
  return id ? <CourseDetail id={id} /> : <Catalogue />;
}
