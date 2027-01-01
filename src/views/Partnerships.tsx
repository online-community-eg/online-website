"use client";

import { BookMarked, Compass, FlaskConical, GraduationCap, Mic, Users } from "lucide-react";
import { useT } from "../i18n";
import { href } from "../lib/router";
import { siteConfig } from "../config/site";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import { SocialLinks } from "../components/Social";
import { ButtonLink, SectionHeader } from "../components/ui";

export default function Partnerships() {
  const t = useT();
  const opportunities = [
    {
      icon: Mic,
      title: t("Workshops & talks", "ورش العمل والمحاضرات"),
      body: t(
        "Host a session on a topic your team knows well.",
        "استضف جلسة عن موضوع يتقنه فريقك.",
      ),
    },
    {
      icon: Users,
      title: t("Mentorship", "الإرشاد"),
      body: t(
        "Guide student project teams through real problems.",
        "أرشد فرق المشاريع الطلابية في مشكلات حقيقية.",
      ),
    },
    {
      icon: FlaskConical,
      title: t("Research collaboration", "التعاون البحثي"),
      body: t(
        "Discuss papers and open questions with research-minded students.",
        "ناقش الأبحاث والأسئلة المفتوحة مع طلاب ذوي عقلية بحثية.",
      ),
    },
    {
      icon: Compass,
      title: t("Student challenges", "التحديات الطلابية"),
      body: t(
        "Propose a problem for teams to explore and prototype.",
        "اقترح مشكلة تستكشفها الفرق وتبني لها نماذج.",
      ),
    },
    {
      icon: BookMarked,
      title: t("Learning resources", "مصادر التعلّم"),
      body: t(
        "Support courses with materials, tools or access.",
        "ادعم الدورات بالمواد أو الأدوات أو إتاحة الوصول.",
      ),
    },
    {
      icon: GraduationCap,
      title: t("Career insight", "رؤى مهنية"),
      body: t(
        "Help students understand how their skills are used in practice.",
        "ساعد الطلاب على فهم كيف تُستخدم مهاراتهم عمليًا.",
      ),
    },
  ];
  const interests = [
    t("Artificial intelligence", "الذكاء الاصطناعي"),
    t("Software engineering", "هندسة البرمجيات"),
    t("Data science", "علم البيانات"),
    t("Cybersecurity", "الأمن السيبراني"),
    t("Research methods", "مناهج البحث"),
    t("Product & design", "المنتج والتصميم"),
    t("Career readiness", "الجاهزية المهنية"),
  ];
  const steps = [
    {
      title: t("Reach out", "تواصل معنا"),
      body: t(
        "Email us with a short note about your organisation and idea.",
        "راسلنا بنبذة قصيرة عن مؤسستك وفكرتك.",
      ),
    },
    {
      title: t("Discovery conversation", "محادثة تعارف"),
      body: t(
        "We listen, share what students need and look for a fit.",
        "نستمع، ونشاركك احتياجات الطلاب، ونبحث عن التوافق.",
      ),
    },
    {
      title: t("Shape a proposal", "صياغة المقترح"),
      body: t(
        "Together we define goals, format and responsibilities.",
        "نحدد معًا الأهداف والشكل والمسؤوليات.",
      ),
    },
    {
      title: t("Launch & review", "التنفيذ والمراجعة"),
      body: t("We run the collaboration and review what worked.", "ننفّذ التعاون ونراجع ما نجح."),
    },
  ];
  const mail = `mailto:${siteConfig.contactEmail}?subject=${encodeURIComponent(t("Partnership inquiry", "استفسار عن شراكة"))}`;
  return (
    <>
      <PageHero
        eyebrow={t("Partnerships", "الشراكات")}
        title={
          <>
            {t("Invest in the people", "استثمر في الأشخاص")}{" "}
            <em>{t("who will build what’s next.", "الذين سيبنون المستقبل.")}</em>
          </>
        }
        lead={t(
          "ONLINE works with institutions, companies and research groups that want to support how computer science students learn.",
          "يتعاون ONLINE مع المؤسسات والشركات والمجموعات البحثية الراغبة في دعم طريقة تعلّم طلاب علوم الحاسب.",
        )}
      >
        <div className="hero-actions">
          <a className="btn btn-primary" href={mail}>
            <span>{t("Start a conversation", "ابدأ المحادثة")}</span>
          </a>
        </div>
      </PageHero>

      <section className="section">
        <div className="container split">
          <SectionHeader
            index="01"
            eyebrow={t("Who we are", "من نحن")}
            title={t("A serious community with a student’s energy.", "مجتمع جاد بطاقة الطلاب.")}
          />
          <Reveal className="prose">
            <p>
              {t(
                "We are students of the Faculty of Computers and Artificial Intelligence at Capital University who organise courses, research circles, projects and talks for our peers.",
                "نحن طلاب كلية الحاسبات والذكاء الاصطناعي بجامعة العاصمة، ننظّم الدورات وحلقات البحث والمشاريع والمحاضرات لزملائنا.",
              )}
            </p>
            <p>
              {t(
                "Partnering with ONLINE means working directly with motivated students in a format that suits both sides. We don’t display partner logos until a collaboration is real and approved.",
                "الشراكة مع ONLINE تعني العمل مباشرة مع طلاب متحمسين وبشكل يناسب الطرفين، ولا نعرض شعارات الشركاء إلا بعد تعاون حقيقي ومعتمد.",
              )}
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section surface-ice">
        <div className="container">
          <SectionHeader
            index="02"
            eyebrow={t("Collaboration opportunities", "فرص التعاون")}
            title={t("Ways we can work together.", "طرق يمكننا العمل بها معًا.")}
          />
          <Reveal className="opportunity-grid" stagger>
            {opportunities.map(({ icon: Icon, title, body }, i) => (
              <article
                key={title}
                className="opportunity"
                style={{ "--i": i } as React.CSSProperties}
              >
                <Icon size={24} aria-hidden strokeWidth={1.7} />
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <SectionHeader
            index="03"
            eyebrow={t("Areas of mutual interest", "مجالات الاهتمام المشترك")}
            title={t("Where our members want to grow.", "المجالات التي يريد أعضاؤنا النمو فيها.")}
          />
          <Reveal as="ul" className="interest-cloud">
            {interests.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section surface-navy">
        <div className="container">
          <SectionHeader
            tone="dark"
            index="04"
            eyebrow={t("Partnership process", "خطوات الشراكة")}
            title={t("Simple, transparent, mutual.", "بسيطة وواضحة ومتبادلة.")}
          />
          <Reveal as="ol" className="process" stagger>
            {steps.map((s, i) => (
              <li key={s.title} style={{ "--i": i } as React.CSSProperties}>
                <span className="process-num">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section surface-mist">
        <div className="container cta-panel">
          <div>
            <p className="eyebrow">{t("Contact", "تواصل")}</p>
            <h2 className="section-title">
              {t("Let’s talk about what we could build together.", "لنتحدث عمّا يمكن أن نبنيه معًا.")}
            </h2>
            <a className="email-inline" href={mail} dir="ltr">
              {siteConfig.contactEmail}
            </a>
            <div style={{ marginTop: "1.25rem" }}>
              <SocialLinks />
            </div>
          </div>
          <ButtonLink to={href("contact")} variant="secondary">
            {t("All contact channels", "كل قنوات التواصل")}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
