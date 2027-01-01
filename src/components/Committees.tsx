"use client";

import { useId, useState } from "react";
import { BookOpenText, FlaskConical, Hammer, Layers, Mic } from "lucide-react";
import { pick, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { activities } from "../content/copy";
import { fetchCommittees, type CommitteeTrack } from "../services/committees";
import Reveal from "./Reveal";
import { ButtonLink, EmptyState, ErrorState } from "./ui";

function OperationalStatusBadge({ track }: { track: CommitteeTrack }) {
  const t = useT();
  const isActive = track.operationalStatus === "active";
  return (
    <span className={`committee-status ${isActive ? "is-open" : "is-closed"}`}>
      <span className="committee-status-dot" aria-hidden />
      {isActive ? t("Active", "نشط") : t("Inactive", "غير نشط")}
    </span>
  );
}

function CommitteeSkeleton({ tone }: { tone: "dark" | "light" }) {
  const t = useT();
  return (
    <div
      className={`committees committees-${tone} committee-skeleton`}
      role="status"
      aria-label={t("Loading committees", "جارٍ تحميل اللجان")}
    >
      <div className="committee-list">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="committee-item committee-item-skeleton">
            <span className="committee-skel-bar w-8" />
            <span className="committee-skel-bar w-3/4" />
            <span className="committee-skel-bar w-20" />
          </div>
        ))}
      </div>
      <div className="committee-panel">
        <span className="committee-skel-bar w-28" />
        <span className="committee-skel-bar committee-skel-title" />
        <span className="committee-skel-bar w-full" />
        <span className="committee-skel-bar w-4/5" />
      </div>
    </div>
  );
}

/**
 * Interactive committee explorer.
 * Fetches ALL committees/tracks (Active & Inactive) from
 * `GET /api/v1/committees?audience=instructor` and only exposes the
 * membership application call to action.
 */
export function CommitteeExplorer({
  tone = "dark",
  onApplyClick,
  applyLabel,
}: {
  tone?: "dark" | "light";
  onApplyClick?: () => void;
  applyLabel?: string;
}) {
  const { lang } = useLang();
  const t = useT();
  const [active, setActive] = useState(0);
  const panelId = useId();

  const resource = useResource<CommitteeTrack[]>(
    (signal) => fetchCommittees(lang, "instructor", signal),
    [lang],
  );

  if (resource.status === "loading") return <CommitteeSkeleton tone={tone} />;
  if (resource.status === "error") return <ErrorState onRetry={resource.retry} />;
  if (resource.data.length === 0) {
    return (
      <EmptyState
        icon={<Layers size={28} />}
        title={t("No committees or tracks listed right now", "لا توجد لجان أو مسارات مدرجة حاليًا")}
        body={t(
          "Committees appear here once configured in ONLINE’s directory.",
          "تظهر اللجان هنا بمجرد إضافتها إلى دليل ONLINE.",
        )}
      />
    );
  }

  const items = resource.data;
  const safeIndex = Math.min(active, items.length - 1);
  const current = items[safeIndex];
  const isActive = current.operationalStatus === "active";
  const isStudentOpen = current.studentRecruitmentStatus === "open";
  const showFullDescription =
    Boolean(current.fullDescription) && current.fullDescription !== current.shortDescription;

  return (
    <div className={`committees committees-${tone}`}>
      <ul className="committee-list">
        {items.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              className="committee-item"
              aria-pressed={i === safeIndex}
              aria-controls={panelId}
              onClick={() => setActive(i)}
              onMouseEnter={() => window.matchMedia("(hover: hover)").matches && setActive(i)}
            >
              <span className="committee-index">{String(i + 1).padStart(2, "0")}</span>
              <span className="committee-name">{c.name}</span>
              <OperationalStatusBadge track={c} />
            </button>
          </li>
        ))}
      </ul>
      <div id={panelId} className="committee-panel" aria-live="polite" key={current.id}>
        <div className="committee-panel-meta">
          <OperationalStatusBadge track={current} />
          <span className="eyebrow">
            {isStudentOpen
              ? t("Open to students", "مفتوح للطلاب")
              : t("Closed to students", "مغلق للطلاب")}
          </span>
        </div>
        <h3>{current.name}</h3>
        {current.shortDescription && <p className="committee-short">{current.shortDescription}</p>}
        {showFullDescription && <p className="committee-full">{current.fullDescription}</p>}

        {current.responsibilities.length > 0 && (
          <div className="committee-section">
            <p className="committee-roles-label">{t("Responsibilities", "المسؤوليات")}</p>
            <ul className="committee-roles">
              {current.responsibilities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {current.requiredSkills.length > 0 && (
          <div className="committee-section">
            <p className="committee-roles-label">{t("Required skills", "المهارات المطلوبة")}</p>
            <ul className="committee-roles">
              {current.requiredSkills.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {current.activities.length > 0 && (
          <div className="committee-section">
            <p className="committee-roles-label">{t("Activities", "الأنشطة")}</p>
            <ul className="committee-roles">
              {current.activities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="committee-panel-foot">
          {onApplyClick ? (
            <button type="button" className="btn btn-primary btn-small" onClick={onApplyClick}>
              {applyLabel ?? t("Apply as a Member", "التقديم كعضو")}
            </button>
          ) : (
            <ButtonLink to={href("apply", "member")} className="btn-small">
              {applyLabel ?? t("Apply as a Member", "التقديم كعضو")}
            </ButtonLink>
          )}
          {!isActive && (
            <p className="committee-closed-note" style={{ marginTop: "0.75rem" }}>
              {t(
                "Currently inactive operationally — you can still choose this committee in your membership application.",
                "غير نشط تشغيليًا حاليًا — ما زال بإمكانك اختيار هذه اللجنة في طلب العضوية.",
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const activityIcons = { learn: BookOpenText, research: FlaskConical, build: Hammer, connect: Mic };

export function ActivityList() {
  const { lang } = useLang();
  return (
    <Reveal as="ol" className="activity-list" stagger>
      {activities.map((a, i) => {
        const Icon = activityIcons[a.id];
        return (
          <li key={a.id} style={{ "--i": i } as React.CSSProperties}>
            <span className="activity-icon">
              <Icon size={22} aria-hidden strokeWidth={1.8} />
            </span>
            <div>
              <h3>{pick(a.title, lang)}</h3>
              <p>{pick(a.body, lang)}</p>
            </div>
          </li>
        );
      })}
    </Reveal>
  );
}
