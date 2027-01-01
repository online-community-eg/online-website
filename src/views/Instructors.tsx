"use client";

import { UsersRound } from "lucide-react";
import { useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content } from "../services";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import { ProfileCard } from "../components/Cards";
import { CommitteeExplorer } from "../components/Committees";
import { Async, ButtonLink, CardSkeletons, EmptyState, SectionHeader } from "../components/ui";

export default function Instructors() {
  const t = useT();
  const { lang } = useLang();
  const list = useResource((signal) => content.listInstructors(lang, signal), [lang]);
  return (
    <>
      <PageHero
        eyebrow={t("Instructors", "المدربون")}
        title={
          <>
            {t("The people who", "الأشخاص الذين")}{" "}
            <em>{t("teach with ONLINE.", "يدرّبون مع ONLINE.")}</em>
          </>
        }
        lead={t(
          "Only instructor profiles approved for public publication are shown.",
          "تُعرض فقط ملفات المدربين المعتمدة للنشر العام.",
        )}
      />
      <section className="section section-tight">
        <div className="container">
          <Async resource={list} skeleton={<CardSkeletons count={3} />}>
            {(profiles) =>
              profiles.length ? (
                <Reveal className="profile-grid" stagger>
                  {profiles.map((p) => (
                    <ProfileCard key={p.id} profile={p} />
                  ))}
                </Reveal>
              ) : (
                <EmptyState
                  icon={<UsersRound size={28} />}
                  title={t("Instructor profiles are coming soon", "ستُنشر ملفات المدربين قريبًا")}
                  body={t(
                    "Profiles appear here after they are approved for publication.",
                    "تظهر الملفات هنا بعد اعتمادها للنشر.",
                  )}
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
            title={t("Committees open to instructors.", "اللجان المتاحة للمدربين.")}
            lead={t(
              "Explore all ONLINE committees — Active and Inactive.",
              "استكشف جميع لجان ONLINE — النشطة وغير النشطة.",
            )}
          />
          <Reveal>
            <CommitteeExplorer />
          </Reveal>
        </div>
      </section>
      <section className="section surface-ice">
        <div className="container">
          <div className="cta-panel instructors-cta-bar">
            <div>
              <p className="eyebrow">{t("Teach with us", "درّب معنا")}</p>
              <h2 className="section-title">
                {t("Know something worth teaching?", "لديك ما يستحق أن تعلّمه؟")}
              </h2>
              <p className="section-lead">
                {t(
                  "Share your expertise with students who want to learn it properly.",
                  "شارك خبرتك مع طلاب يريدون تعلّمها كما يجب.",
                )}
              </p>
            </div>
            <ButtonLink to={href("apply", "instructor")}>
              {t("Teach with ONLINE", "درّب مع ONLINE")}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
