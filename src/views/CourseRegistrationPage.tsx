"use client";

import { useT } from "../i18n";
import { href } from "../lib/router";
import PageHero from "../components/PageHero";
import { TextLink } from "../components/ui";
import CourseRegistrationForm from "../forms/CourseRegistrationForm";

/**
 * Dedicated Course Registration page (`/courses/register`), matching the
 * original React Register page layout.
 */
export default function CourseRegistrationPage({ courseId }: { courseId?: string }) {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t("Course registration", "التسجيل في الدورات")}
        trail={{ label: t("Courses", "الدورات"), to: href("courses") }}
        title={
          <>
            {t("Save your seat.", "احجز مقعدك.")} <em>{t("Up to two courses.", "حتى دورتين.")}</em>
          </>
        }
        lead={t(
          "Register for one or two courses that are currently open.",
          "سجّل في دورة أو دورتين من الدورات المتاحة حاليًا.",
        )}
      />
      <section className="section surface-ice form-section">
        <div className="container form-layout">
          <aside className="form-aside">
            <h2 className="section-title">{t("Before you start", "قبل أن تبدأ")}</h2>
            <ul className="aside-list">
              <li>
                {t(
                  "Use your full name with at least three parts (Arabic or English).",
                  "استخدم اسمك الكامل الثلاثي على الأقل بالعربية أو الإنجليزية.",
                )}
              </li>
              <li>
                {t("You can choose a maximum of two courses.", "يمكنك اختيار دورتين كحد أقصى.")}
              </li>
              <li>
                {t(
                  "Full or closed courses can’t be selected.",
                  "لا يمكن اختيار الدورات المكتملة أو المغلقة.",
                )}
              </li>
            </ul>
            <TextLink to={href("courses")}>{t("Browse the catalogue", "تصفّح الكتالوج")}</TextLink>
          </aside>
          <CourseRegistrationForm preselectCourse={courseId} />
        </div>
      </section>
    </>
  );
}
