"use client";

import { useT } from "../i18n";
import { href } from "../lib/router";
import PageHero from "../components/PageHero";
import { CommitteeExplorer } from "../components/Committees";
import Reveal from "../components/Reveal";
import { SectionHeader, TextLink } from "../components/ui";
import InstructorApplicationForm from "../forms/InstructorApplicationForm";

/**
 * Dedicated Instructor Application page (`/apply/instructor`).
 * One of exactly two public application journeys on the website.
 */
export default function InstructorApplicationPage() {
  const t = useT();
  const scrollToForm = () => {
    document.getElementById("instructor-form")?.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <>
      <PageHero
        eyebrow={t("Teach with ONLINE", "درّب مع ONLINE")}
        trail={{ label: t("Instructors", "المدربون"), to: href("instructors") }}
        title={
          <>
            {t("Teach what you know.", "علّم ما تعرفه.")}{" "}
            <em>{t("Inspire what comes next.", "وألهم ما سيأتي.")}</em>
          </>
        }
        lead={t(
          "We’re looking for practitioners who explain clearly, build real projects, and enjoy mentoring students.",
          "نبحث عن ممارسين يشرحون بوضوح ويبنون مشاريع حقيقية ويستمتعون بإرشاد الطلاب.",
        )}
      />
      <section className="section">
        <div className="container">
          <SectionHeader
            title={t("Committees open to instructors.", "اللجان المتاحة للمدربين.")}
            lead={t(
              "All committees and tracks — Active and Inactive — are visible to instructor applicants.",
              "تظهر جميع اللجان والمسارات — النشطة وغير النشطة — للمتقدمين للتدريب.",
            )}
          />
          <Reveal>
            <CommitteeExplorer tone="light" onApplyClick={scrollToForm} />
          </Reveal>
        </div>
      </section>
      <section className="section surface-ice form-section" id="instructor-form">
        <div className="container form-layout">
          <aside className="form-aside">
            <h2 className="section-title">{t("Instructor review", "مراجعة طلبات المدربين")}</h2>
            <ul className="aside-list">
              <li>
                {t(
                  "All committees/tracks (both Active and Inactive) are loaded live for instructors.",
                  "تُحمَّل جميع اللجان والمسارات (النشطة وغير النشطة) مباشرة للمدربين.",
                )}
              </li>
              <li>
                {t(
                  "Attach a PDF CV (up to 5 MB) plus LinkedIn and project highlights.",
                  "أرفق سيرة ذاتية PDF (حتى ٥ ميغابايت) مع LinkedIn وأهم مشاريعك.",
                )}
              </li>
              <li>
                {t(
                  "Your public instructor profile is never enabled automatically after review.",
                  "لا يُفعّل ملفك العام كمدرّب تلقائيًا بعد المراجعة.",
                )}
              </li>
            </ul>
            <TextLink to={href("apply", "student")}>
              {t("Join as a Learner?", "هل تودّ الانضمام كمتعلّم؟")}
            </TextLink>
          </aside>
          <InstructorApplicationForm />
        </div>
      </section>
    </>
  );
}
