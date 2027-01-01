"use client";

import { useT } from "../i18n";
import { href } from "../lib/router";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import { CommitteeExplorer } from "../components/Committees";
import { SectionHeader, TextLink } from "../components/ui";
import MemberApplicationForm from "../forms/MemberApplicationForm";

/**
 * Dedicated Member Application page (`/apply/member`), matching the original
 * React Join page layout (Why ONLINE, committees explorer, 4-step process, form).
 */
export default function MemberApplicationPage() {
  const t = useT();
  const scrollToForm = () => {
    document.getElementById("apply")?.scrollIntoView({ behavior: "smooth" });
  };
  const reasons = [
    {
      title: t("Learn by doing", "تعلّم بالممارسة"),
      body: t(
        "Courses, workshops and projects that go further than coursework.",
        "دورات وورش عمل ومشاريع تتجاوز المقررات الدراسية.",
      ),
    },
    {
      title: t("Find your people", "اعثر على زملائك"),
      body: t(
        "Work with students who care about the same things you do.",
        "اعمل مع طلاب يهتمون بما تهتم به.",
      ),
    },
    {
      title: t("Lead something real", "قُد شيئًا حقيقيًا"),
      body: t(
        "Organise an event, teach a session or ship a product.",
        "نظّم فعالية، أو قدّم جلسة، أو أطلق منتجًا.",
      ),
    },
  ];
  const process = [
    {
      title: t("Apply", "قدّم طلبك"),
      body: t(
        "Tell us about yourself, your technical background, and upload your CV.",
        "أخبرنا عن نفسك وخلفيتك التقنية وأرفق سيرتك الذاتية.",
      ),
    },
    {
      title: t("Review", "المراجعة"),
      body: t("People Operations reviews every application.", "تراجع لجنة عمليات الأفراد كل طلب."),
    },
    {
      title: t("We reach out", "نتواصل معك"),
      body: t(
        "We contact you by email about the next step.",
        "نتواصل معك عبر البريد بشأن الخطوة التالية.",
      ),
    },
    {
      title: t("Start contributing", "ابدأ المساهمة"),
      body: t(
        "Meet your committee and pick up your first task.",
        "تعرّف على لجنتك وابدأ أول مهامك.",
      ),
    },
  ];

  return (
    <>
      <PageHero
        eyebrow={t("Join ONLINE", "انضم إلى ONLINE")}
        title={
          <>
            {t("Bring your curiosity.", "أحضر فضولك.")}{" "}
            <em>{t("We’ll build the rest together.", "وسنبني الباقي معًا.")}</em>
          </>
        }
        lead={t(
          "Membership is open to students of every year who want to learn, contribute and grow with a community.",
          "العضوية مفتوحة لطلاب جميع السنوات الراغبين في التعلّم والمساهمة والنمو مع مجتمع.",
        )}
      >
        <div className="hero-actions">
          <a
            className="btn btn-primary"
            href="#apply"
            onClick={(e) => {
              e.preventDefault();
              scrollToForm();
            }}
          >
            <span>{t("Start your application", "ابدأ طلبك")}</span>
          </a>
        </div>
      </PageHero>

      <section className="section">
        <div className="container">
          <SectionHeader
            index="01"
            eyebrow={t("Why ONLINE", "لماذا ONLINE")}
            title={t("What membership gives you.", "ما تمنحك إياه العضوية.")}
          />
          <Reveal as="ol" className="values" stagger>
            {reasons.map((r, i) => (
              <li key={r.title} style={{ "--i": i } as React.CSSProperties}>
                <span className="value-num" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3>{r.title}</h3>
                <p>{r.body}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section surface-navy">
        <div className="container">
          <SectionHeader
            tone="dark"
            index="02"
            eyebrow={t("Areas of contribution", "مجالات المساهمة")}
            title={t("Choose where you want to contribute.", "اختر أين تريد أن تساهم.")}
            lead={t(
              "Explore ONLINE committees and technical tracks.",
              "استكشف لجان ومسارات ONLINE التقنية.",
            )}
          />
          <CommitteeExplorer
            onApplyClick={scrollToForm}
            applyLabel={t("Apply to join", "قدّم للانضمام")}
          />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeader
            index="03"
            eyebrow={t("Recruitment process", "خطوات الانضمام")}
            title={t("Four simple steps.", "أربع خطوات بسيطة.")}
          />
          <Reveal as="ol" className="process process-light" stagger>
            {process.map((s, i) => (
              <li key={s.title} style={{ "--i": i } as React.CSSProperties}>
                <span className="process-num">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section surface-ice form-section" id="apply">
        <div className="container form-layout">
          <aside className="form-aside">
            <p className="eyebrow">
              <span className="eyebrow-index">04</span>
              {t("Application", "الطلب")}
            </p>
            <h2 className="section-title">
              {t("Apply to join ONLINE.", "قدّم طلب الانضمام إلى ONLINE.")}
            </h2>
            <p className="section-lead">
              {t(
                "It takes about five minutes. Have your CV ready as a PDF (up to 5 MB).",
                "يستغرق الأمر نحو خمس دقائق، فجهّز سيرتك الذاتية بصيغة PDF (حتى ٥ ميغابايت).",
              )}
            </p>
            <ul className="aside-list">
              <li>
                {t(
                  "Course registration is handled through a separate form.",
                  "يتم التسجيل في الدورات من خلال نموذج منفصل.",
                )}
              </li>
            </ul>
            <TextLink to={href("courses", "register")}>
              {t("Course registration", "التسجيل في الدورات")}
            </TextLink>
          </aside>
          <MemberApplicationForm />
        </div>
      </section>
    </>
  );
}
