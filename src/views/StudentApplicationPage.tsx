"use client";

import { useT } from "../i18n";
import { href } from "../lib/router";
import PageHero from "../components/PageHero";
import { TextLink } from "../components/ui";
import StudentApplicationForm from "../forms/StudentApplicationForm";

/**
 * Dedicated Student Application page (`/apply/student`).
 * One of exactly two public application journeys on the website.
 */
export default function StudentApplicationPage() {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t("Join as a Learner", "انضم كمتعلّم")}
        title={
          <>
            {t("Join the learning community.", "انضم إلى المجتمع التعليمي.")}{" "}
            <em>{t("Choose your tracks.", "واختر مساراتك.")}</em>
          </>
        }
        lead={t(
          "Apply as a learner in ONLINE’s community and pick up to two learning tracks you want to explore.",
          "قدّم كمتعلّم في مجتمع ONLINE، واختر مسارًا أو مسارين تعليميين ترغب في استكشافهما.",
        )}
      />
      <section className="section surface-ice form-section">
        <div className="container form-layout">
          <aside className="form-aside">
            <h2 className="section-title">{t("Before you apply", "قبل أن تقدّم")}</h2>
            <ul className="aside-list">
              <li>
                {t(
                  "Enter your full name with at least three parts (Arabic or English).",
                  "أدخل اسمك الثلاثي على الأقل بالعربية أو الإنجليزية.",
                )}
              </li>
              <li>
                {t(
                  "Select one required learning track, and optionally a different second track.",
                  "اختر مسارًا تعليميًا واحدًا إلزاميًا، ومسارًا ثانيًا مختلفًا اختياريًا.",
                )}
              </li>
              <li>
                {t(
                  "No CV or University Student ID is required — just your details and learning preferences.",
                  "لا يلزم إرفاق سيرة ذاتية أو رقم جامعي — فقط بياناتك واهتماماتك التعليمية.",
                )}
              </li>
            </ul>
            <TextLink to={href("apply", "instructor")}>
              {t("Want to teach with ONLINE?", "هل ترغب في التدريب مع ONLINE؟")}
            </TextLink>
          </aside>
          <StudentApplicationForm />
        </div>
      </section>
    </>
  );
}
