"use client";

import { UsersRound } from "lucide-react";
import { pick, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content } from "../services";
import { values } from "../content/copy";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import { ActivityList, CommitteeExplorer } from "../components/Committees";
import { ProfileCard } from "../components/Cards";
import { Async, ButtonLink, CardSkeletons, EmptyState, SectionHeader } from "../components/ui";

export default function About() {
  const t = useT();
  const { lang } = useLang();
  const leaders = useResource(() => content.listLeadership(lang), [lang]);
  return (
    <>
      <PageHero
        eyebrow={t("About", "من نحن")}
        title={
          <>
            {t("Started at Capital University,", "بدأنا في جامعة العاصمة،")}{" "}
            <em>{t("growing across Egypt.", "ونتوسع في أنحاء مصر.")}</em>
          </>
        }
        lead={t(
          "ONLINE began by helping students at the Faculty of Computers and Artificial Intelligence at Capital University. We’re now expanding that support to students across Egypt through accessible learning, mentorship, research, and collaborative projects.",
          "بدأ ONLINE بمساعدة طلاب كلية الحاسبات والذكاء الاصطناعي بجامعة العاصمة. ونعمل الآن على توسيع هذا الدعم ليشمل الطلاب في أنحاء مصر من خلال التعلّم المتاح والإرشاد والبحث والمشاريع التعاونية.",
        )}
      />

      <section className="section">
        <div className="container story">
          <Reveal className="story-copy">
            <p className="eyebrow">
              <span className="eyebrow-index">01</span>
              {t("Our story", "قصتنا")}
            </p>
            <p className="story-lede">
              {t(
                "We started with our campus community. Now we’re working to make the same opportunities available to students across Egypt.",
                "بدأنا مع مجتمع جامعتنا، ونعمل الآن على إتاحة الفرص نفسها للطلاب في أنحاء مصر.",
              )}
            </p>
            <p>
              {t(
                "ONLINE began with students at the Faculty of Computers and Artificial Intelligence at Capital University, creating ways for peers to learn, explore research, and build real projects together. We’re growing that work beyond our starting point through practical learning, mentorship, research opportunities, and collaborative projects that help more students turn knowledge into confidence and skills.",
                "بدأ ONLINE مع طلاب كلية الحاسبات والذكاء الاصطناعي بجامعة العاصمة، لإتاحة فرص يتعلّم فيها الزملاء ويستكشفون البحث العلمي وينفّذون مشاريع حقيقية معًا. ونوسّع هذا العمل إلى ما بعد بدايتنا من خلال التعلّم التطبيقي والإرشاد وفرص البحث والمشاريع التعاونية، لمساعدة مزيد من الطلاب على تحويل المعرفة إلى ثقة ومهارات.",
              )}
            </p>
          </Reveal>
          <Reveal className="story-words">
            <div className="story-words-panel">
              <p className="story-words-kicker">{t("One shared path", "طريق واحد يجمعنا")}</p>
              <div className="story-words-stack">
                <span>{t("Learn", "نتعلّم")}</span>
                <span>{t("Explore", "نستكشف")}</span>
                <span>{t("Build", "نبني")}</span>
                <span>{t("Share", "نتشارك")}</span>
              </div>
              <p className="story-words-caption">
                {t(
                  "From our first campus to communities across Egypt.",
                  "من جامعتنا الأولى إلى مجتمعات في أنحاء مصر.",
                )}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="mission">
        <Reveal className="mission-half mission-dark">
          <p className="eyebrow">
            <span className="eyebrow-index">02</span>
            {t("Mission", "رسالتنا")}
          </p>
          <p className="mission-text">
            {t(
              "To help students across Egypt turn what they study into practical skills through peer learning, mentorship, research, and collaborative building.",
              "مساعدة الطلاب في أنحاء مصر على تحويل ما يدرسونه إلى مهارات عملية من خلال التعلّم بين الأقران والإرشاد والبحث والبناء المشترك.",
            )}
          </p>
        </Reveal>
        <Reveal className="mission-half mission-light">
          <p className="eyebrow">{t("Vision", "رؤيتنا")}</p>
          <p className="mission-text">
            {t(
              "An open, research-minded community where students across Egypt can share knowledge, learn from one another, and create together.",
              "مجتمع منفتح بعقلية بحثية، يتشارك فيه الطلاب في أنحاء مصر المعرفة ويتعلّمون من بعضهم ويبتكرون معًا.",
            )}
          </p>
        </Reveal>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeader
            index="03"
            eyebrow={t("Core values", "قيمنا")}
            title={t("What we hold ourselves to.", "ما نلتزم به.")}
          />
          <Reveal as="ol" className="values" stagger>
            {values.map((v, i) => (
              <li key={v.title.en} style={{ "--i": i } as React.CSSProperties}>
                <span className="value-num" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3>{pick(v.title, lang)}</h3>
                <p>{pick(v.body, lang)}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section surface-ice">
        <div className="container split">
          <SectionHeader
            index="04"
            eyebrow={t("What we do", "ما نقوم به")}
            title={t("Four ways we learn together.", "أربع طرق نتعلّم بها معًا.")}
            lead={t(
              "Each format is open to members from every year.",
              "كل نشاط مفتوح للأعضاء من جميع السنوات.",
            )}
          />
          <ActivityList />
        </div>
      </section>

      <section className="section surface-navy">
        <div className="container">
          <SectionHeader
            tone="dark"
            index="05"
            eyebrow={t("Our committees", "لجاننا")}
            title={t("Where the work happens.", "حيث يحدث العمل.")}
            lead={t(
              "Explore all ONLINE committees and apply to teach with us.",
              "استكشف جميع لجان ONLINE وتقدّم للتدريب معنا.",
            )}
          />
          <CommitteeExplorer />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeader
            index="06"
            eyebrow={t("Leadership", "القيادة")}
            title={t("The people coordinating ONLINE.", "الفريق الذي ينسّق ONLINE.")}
            lead={t(
              "Only profiles approved for public publication appear here.",
              "تظهر هنا فقط الملفات المعتمدة للنشر العام.",
            )}
          />
          <Async resource={leaders} skeleton={<CardSkeletons count={4} />}>
            {(list) =>
              list.length ? (
                <Reveal className="profile-grid" stagger>
                  {list.map((p) => (
                    <ProfileCard key={p.id} profile={p} />
                  ))}
                </Reveal>
              ) : (
                <EmptyState
                  icon={<UsersRound size={28} />}
                  title={t("Leadership profiles are coming soon", "ستُنشر ملفات القيادة قريبًا")}
                />
              )
            }
          </Async>
        </div>
      </section>

      <section className="section surface-mist">
        <div className="container cta-panel">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-index">07</span>
              {t("Join our community", "انضم إلى مجتمعنا")}
            </p>
            <h2 className="section-title">
              {t("There’s a place for you here.", "هناك مكان لك هنا.")}
            </h2>
          </div>
          <ButtonLink to={href("apply", "student")}>
            {t("Join as a Learner", "انضم كمتعلّم")}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
