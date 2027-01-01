"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, CircleAlert, CircleCheck, LoaderCircle, ShieldCheck, Trash2 } from "lucide-react";
import {
  COURSE_REG_ACADEMIC_YEAR_OPTIONS,
  COURSE_REG_DEPARTMENT_OPTIONS,
  COURSE_REG_FACULTY_OPTIONS,
  COURSE_REG_MAX_COURSES,
  COURSE_REG_MIN_COURSES,
  COURSE_REG_UNIVERSITY_OPTIONS,
  EMPTY_COURSE_REG_DRAFT,
  countCourseRegNameParts,
  isValidCourseRegEmail,
  isValidCourseRegPhone,
  normalizeCourseRegDigits,
  normalizeCourseRegName,
  type CourseRegistrationDraftValues,
} from "../../shared/course-registration";
import { formatDate, formatNumber, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content } from "../services";
import {
  CourseRegistrationSubmitError,
  submitCourseRegistration,
} from "../services/course-registration";
import { ButtonLink, EmptyState, ErrorState } from "../components/ui";
import { RadioGroup, type ChoiceOption } from "./controls";
import {
  clearCourseRegDraft,
  loadCourseRegDraft,
  saveCourseRegDraft,
} from "./course-registration-draft";
import { ChoiceGroup, Consent, Stepper, TextField } from "./fields";

type FormErrors = Partial<Record<keyof CourseRegistrationDraftValues | "dataConsent", string>>;

const uniLabelsAr: Record<(typeof COURSE_REG_UNIVERSITY_OPTIONS)[number], string> = {
  "Capital University": "جامعة العاصمة",
  "Helwan National University": "جامعة حلوان الأهلية",
  "Cairo University": "جامعة القاهرة",
  "Ain Shams University": "جامعة عين شمس",
  Other: "أخرى",
};

const facultyLabelsAr: Record<(typeof COURSE_REG_FACULTY_OPTIONS)[number], string> = {
  "Faculty of Computers and Artificial Intelligence": "كلية الحاسبات والذكاء الاصطناعي",
  "Faculty of Engineering": "كلية الهندسة",
  "Faculty of Science": "كلية العلوم",
  Other: "أخرى",
};

const deptLabelsAr: Record<(typeof COURSE_REG_DEPARTMENT_OPTIONS)[number], string> = {
  "Computer Science (CS)": "علوم الحاسب (CS)",
  "Artificial Intelligence (AI)": "الذكاء الاصطناعي (AI)",
  "Information Systems (IS)": "نظم المعلومات (IS)",
  "Information Technology (IT)": "تكنولوجيا المعلومات (IT)",
  "Software Engineering (SE)": "هندسة البرمجيات (SE)",
  Other: "أخرى",
};

const yearLabelsAr: Record<(typeof COURSE_REG_ACADEMIC_YEAR_OPTIONS)[number], string> = {
  "Year 1": "السنة الأولى",
  "Year 2": "السنة الثانية",
  "Year 3": "السنة الثالثة",
  "Year 4": "السنة الرابعة",
  Graduate: "خريج",
};

function toOptions<T extends string>(
  values: readonly T[],
  arMap: Record<T, string>,
  lang: "en" | "ar",
): ChoiceOption[] {
  return values.map((value) => ({ value, label: lang === "ar" ? arMap[value] : value }));
}

/**
 * Independent Course Registration Form (`POST /api/v1/course-registrations`).
 * Strictly separate from Student Application learning tracks.
 */
export default function CourseRegistrationForm({
  preselectCourse,
}: {
  preselectCourse?: string;
}) {
  const t = useT();
  const { lang } = useLang();
  const openCourses = useResource((signal) => content.listOpenCourses(lang, signal), [lang]);

  const [values, setValues] = useState<CourseRegistrationDraftValues>(EMPTY_COURSE_REG_DRAFT);
  const [dataConsent, setDataConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<"idle" | "submitting" | "submitted" | "failed">("idle");
  const [reference, setReference] = useState("");
  const [courseCount, setCourseCount] = useState(0);
  const [errorReason, setErrorReason] = useState<CourseRegistrationSubmitError["reason"] | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusHeadingRef = useRef(false);

  const steps = [
    t("Choose courses", "اختيار الدورات"),
    t("Personal info", "البيانات الشخصية"),
    t("Academic details", "البيانات الأكاديمية"),
    t("Consent & submit", "الموافقة والإرسال"),
  ];

  // Hydrate draft safely after mount.
  useEffect(() => {
    const loaded = loadCourseRegDraft();
    if (loaded) {
      setValues(loaded.values);
      setDraftSavedAt(loaded.savedAt);
      setRestoredDraft(true);
    }
    setHydrated(true);
  }, []);

  // Preselect course from URL query when it matches an open course.
  useEffect(() => {
    if (!hydrated || !preselectCourse || openCourses.status !== "ready") return;
    const match = openCourses.data.find((c) => c.id === preselectCourse);
    if (!match) return;
    setValues((prev) => {
      if (prev.courseIds.includes(match.id) || prev.courseIds.length >= COURSE_REG_MAX_COURSES) {
        return prev;
      }
      return { ...prev, courseIds: [...prev.courseIds, match.id] };
    });
  }, [hydrated, preselectCourse, openCourses]);

  // Debounced draft save (never stores consent or honeypot).
  useEffect(() => {
    if (!hydrated || phase === "submitted") return;
    const hasContent =
      values.courseIds.length > 0 ||
      Object.entries(values).some(([k, v]) => k !== "courseIds" && String(v).trim().length > 0);
    if (!hasContent) return;
    const timer = window.setTimeout(() => {
      const saved = saveCourseRegDraft(values);
      if (saved) setDraftSavedAt(saved);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [hydrated, values, phase]);

  useEffect(() => {
    if (focusHeadingRef.current) {
      focusHeadingRef.current = false;
      stepHeadingRef.current?.focus();
    }
  }, [step]);

  const busy = phase === "submitting";

  function updateField<K extends keyof CourseRegistrationDraftValues>(
    key: K,
    next: CourseRegistrationDraftValues[K],
  ) {
    setValues((prev) => {
      const updated = { ...prev, [key]: next };
      if (key === "university" && next !== "Other") updated.universityOther = "";
      if (key === "faculty" && next !== "Other") updated.facultyOther = "";
      if (key === "department" && next !== "Other") updated.departmentOther = "";
      return updated;
    });
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      if (key === "university") delete copy.universityOther;
      if (key === "faculty") delete copy.facultyOther;
      if (key === "department") delete copy.departmentOther;
      return copy;
    });
    if (phase === "failed") setPhase("idle");
  }

  function validateStep(targetStep: number): FormErrors {
    const next: FormErrors = {};
    if (targetStep === 0) {
      if (
        values.courseIds.length < COURSE_REG_MIN_COURSES ||
        values.courseIds.length > COURSE_REG_MAX_COURSES
      ) {
        next.courseIds = t(
          "Choose one or two open courses.",
          "اختر دورة أو دورتين من الدورات المتاحة.",
        );
      }
    } else if (targetStep === 1) {
      if (countCourseRegNameParts(values.fullName) < 3) {
        next.fullName = t(
          "Enter at least three parts of your full name.",
          "أدخل اسمك الثلاثي على الأقل.",
        );
      }
      if (!isValidCourseRegEmail(values.email)) {
        next.email = t("Enter a valid email address.", "أدخل بريدًا إلكترونيًا صحيحًا.");
      }
      if (!isValidCourseRegPhone(values.phone)) {
        next.phone = t("Enter a valid phone number.", "أدخل رقم هاتف صحيحًا.");
      }
    } else if (targetStep === 2) {
      if (!values.university) next.university = t("Select your university.", "اختر جامعتك.");
      if (values.university === "Other" && values.universityOther.trim().length < 2) {
        next.universityOther = t("Specify your university.", "اذكر اسم جامعتك.");
      }
      if (!values.faculty) next.faculty = t("Select your faculty.", "اختر كليتك.");
      if (values.faculty === "Other" && values.facultyOther.trim().length < 2) {
        next.facultyOther = t("Specify your faculty.", "اذكر اسم كليتك.");
      }
      if (!values.department) next.department = t("Select your department.", "اختر قسمك أو تخصصك.");
      if (values.department === "Other" && values.departmentOther.trim().length < 2) {
        next.departmentOther = t("Specify your department or major.", "اذكر قسمك أو تخصصك.");
      }
      if (!values.academicYear) {
        next.academicYear = t("Select your academic year.", "اختر سنتك الدراسية.");
      }
    } else if (targetStep === 3) {
      if (!dataConsent) {
        next.dataConsent = t(
          "Please confirm data processing consent to continue.",
          "يرجى الموافقة على معالجة البيانات للمتابعة.",
        );
      }
    }
    return next;
  }

  function focusFirstError(found: FormErrors) {
    const firstKey = Object.keys(found)[0];
    if (!firstKey) return;
    const targetId = firstKey === "dataConsent" ? "consent" : `course-reg-${firstKey}`;
    window.setTimeout(() => {
      document.getElementById(targetId)?.focus({ preventScroll: false });
    }, 0);
  }

  function nextStep() {
    const found = validateStep(step);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      focusFirstError(found);
      return;
    }
    setErrors({});
    focusHeadingRef.current = true;
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    for (let i = 0; i < steps.length; i++) {
      const found = validateStep(i);
      if (Object.keys(found).length > 0) {
        setErrors(found);
        focusHeadingRef.current = true;
        setStep(i);
        focusFirstError(found);
        return;
      }
    }

    setErrors({});
    setPhase("submitting");
    setErrorReason(null);
    setErrorMessage("");
    try {
      const receipt = await submitCourseRegistration({
        fullName: normalizeCourseRegName(values.fullName),
        email: values.email.trim(),
        phone: normalizeCourseRegDigits(values.phone).trim(),
        university: values.university,
        universityOther: values.university === "Other" ? values.universityOther.trim() : "",
        faculty: values.faculty,
        facultyOther: values.faculty === "Other" ? values.facultyOther.trim() : "",
        department: values.department,
        departmentOther: values.department === "Other" ? values.departmentOther.trim() : "",
        academicYear: values.academicYear,
        courseIds: values.courseIds,
        dataConsent: true,
        website: honeypot || undefined,
      });
      clearCourseRegDraft();
      setReference(receipt.reference);
      setCourseCount(receipt.courseCount);
      setPhase("submitted");
    } catch (err) {
      if (err instanceof CourseRegistrationSubmitError) {
        setErrorReason(err.reason);
        setErrorMessage(err.serverMessage ?? "");
      } else {
        setErrorReason("unavailable");
      }
      setPhase("failed");
    }
  }

  function discardDraft() {
    clearCourseRegDraft();
    setValues(EMPTY_COURSE_REG_DRAFT);
    setDataConsent(false);
    setErrors({});
    setDraftSavedAt(null);
    setRestoredDraft(false);
    setStep(0);
  }

  if (phase === "submitted") {
    return (
      <div className="form-card form-success" role="status" aria-live="polite">
        <CircleCheck size={40} className="success-icon" aria-hidden />
        <h2>{t("Registration received", "تم استلام تسجيلك")}</h2>
        <p>
          {t(
            `Your registration for ${courseCount} course(s) has been recorded.`,
            `تم تسجيل طلبك في ${formatNumber(courseCount, lang)} دورة/دورات.`,
          )}
        </p>
        {reference && (
          <p className="reference-code" dir="ltr">
            <span>{t("Reference", "المرجع")}</span>
            <strong>{reference}</strong>
          </p>
        )}
        <div className="hero-actions">
          <ButtonLink to={href("courses")}>{t("Browse courses", "تصفّح الدورات")}</ButtonLink>
          <ButtonLink to={href("home")} variant="secondary">
            {t("Back to home", "العودة إلى الرئيسية")}
          </ButtonLink>
        </div>
      </div>
    );
  }

  const totalSteps = formatNumber(steps.length, lang);
  const currentStepLabel = formatNumber(step + 1, lang);

  return (
    <div className="form-card">
      <div className="form-head">
        <Stepper steps={steps} current={step} />
        <div className="form-step-meta">
          <p className="eyebrow">
            {t(`Step ${currentStepLabel} of ${totalSteps}`, `الخطوة ${currentStepLabel} من ${totalSteps}`)}
          </p>
          <h3 id="course-reg-step-title" ref={stepHeadingRef} tabIndex={-1}>
            {steps[step]}
          </h3>
        </div>
        {(restoredDraft || draftSavedAt) && (
          <div className="draft-bar" role="status" aria-live="polite">
            <span>
              {draftSavedAt
                ? t(
                    `Draft saved locally (${formatDate(new Date(draftSavedAt).toISOString(), lang, { hour: "numeric", minute: "2-digit" })}). Consent is never stored.`,
                    `المسودة محفوظة محليًا (${formatDate(new Date(draftSavedAt).toISOString(), lang, { hour: "numeric", minute: "2-digit" })}). لا تُحفظ الموافقة.`,
                  )
                : t("Restored your saved draft.", "تمت استعادة مسودتك المحفوظة.")}
            </span>
            <button type="button" className="draft-clear" onClick={discardDraft}>
              <Trash2 size={14} aria-hidden />
              <span>{t("Clear draft", "مسح المسودة")}</span>
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="honeypot" aria-hidden="true">
          <label htmlFor="course-reg-website">Website</label>
          <input
            id="course-reg-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 0}
          aria-labelledby="course-reg-step-title"
        >
          <legend className="sr-only">{t("Choose courses", "اختيار الدورات")}</legend>
          {openCourses.status === "loading" && (
            <p className="field-hint" role="status">
              {t("Loading open courses…", "جارٍ تحميل الدورات المتاحة…")}
            </p>
          )}
          {openCourses.status === "error" && <ErrorState onRetry={openCourses.retry} />}
          {openCourses.status === "ready" && openCourses.data.length === 0 && (
            <EmptyState
              icon={<BookOpen size={24} />}
              title={t("No courses are open right now", "لا توجد دورات متاحة حاليًا")}
              body={t(
                "New courses open each term. You can apply for community membership separately.",
                "تُفتح دورات جديدة كل فصل دراسي. ويمكنك التقديم لعضوية المجتمع من خلال نموذج منفصل.",
              )}
              action={
                <ButtonLink to={href("apply", "member")} variant="secondary">
                  {t("Apply as a Member", "التقديم كعضو")}
                </ButtonLink>
              }
            />
          )}
          {openCourses.status === "ready" && openCourses.data.length > 0 && (
            <ChoiceGroup
              id="course-reg-courseIds"
              legend={t("Select 1 or 2 open courses", "اختر دورة أو دورتين متاحتين")}
              hint={t(
                "Only courses currently open for registration are listed.",
                "تظهر هنا الدورات المتاحة للتسجيل حاليًا فقط.",
              )}
              error={errors.courseIds}
              max={COURSE_REG_MAX_COURSES}
              selected={values.courseIds}
              onChange={(next) => updateField("courseIds", next)}
              status={t(
                `Selected: ${values.courseIds.length} / ${COURSE_REG_MAX_COURSES}`,
                `المختار: ${formatNumber(values.courseIds.length, lang)} / ${formatNumber(COURSE_REG_MAX_COURSES, lang)}`,
              )}
              options={openCourses.data.map((course) => ({
                value: course.id,
                label: course.title,
                detail: [course.category, course.level, course.delivery]
                  .filter(Boolean)
                  .join(" · "),
              }))}
            />
          )}
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 1}
          aria-labelledby="course-reg-step-title"
        >
          <legend className="sr-only">{t("Personal info", "البيانات الشخصية")}</legend>
          <div className="stack-md">
            <TextField
              id="course-reg-fullName"
              label={t("Full Name (3+ parts)", "الاسم الكامل (ثلاثي على الأقل)")}
              autoComplete="name"
              value={values.fullName}
              onChange={(v) => updateField("fullName", v)}
              error={errors.fullName}
            />
            <div className="field-grid">
              <TextField
                id="course-reg-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                ltr
                label={t("Email Address", "البريد الإلكتروني")}
                placeholder="student@example.com"
                value={values.email}
                onChange={(v) => updateField("email", v)}
                error={errors.email}
              />
              <TextField
                id="course-reg-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                ltr
                label={t("WhatsApp / Phone Number", "رقم واتساب / الهاتف")}
                placeholder="+20 100 000 0000"
                value={values.phone}
                onChange={(v) => updateField("phone", v)}
                error={errors.phone}
              />
            </div>
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 2}
          aria-labelledby="course-reg-step-title"
        >
          <legend className="sr-only">{t("Academic details", "البيانات الأكاديمية")}</legend>
          <div className="stack-md">
            <RadioGroup
              id="course-reg-university"
              name="course-reg-university"
              legend={t("University", "الجامعة")}
              options={toOptions(COURSE_REG_UNIVERSITY_OPTIONS, uniLabelsAr, lang)}
              value={values.university}
              onChange={(v) => updateField("university", v)}
              error={errors.university}
            />
            {values.university === "Other" && (
              <TextField
                id="course-reg-universityOther"
                label={t("University — Other", "الجامعة — أخرى")}
                value={values.universityOther}
                onChange={(v) => updateField("universityOther", v)}
                error={errors.universityOther}
              />
            )}

            <RadioGroup
              id="course-reg-faculty"
              name="course-reg-faculty"
              legend={t("Faculty", "الكلية")}
              options={toOptions(COURSE_REG_FACULTY_OPTIONS, facultyLabelsAr, lang)}
              value={values.faculty}
              onChange={(v) => updateField("faculty", v)}
              error={errors.faculty}
            />
            {values.faculty === "Other" && (
              <TextField
                id="course-reg-facultyOther"
                label={t("Faculty — Other", "الكلية — أخرى")}
                value={values.facultyOther}
                onChange={(v) => updateField("facultyOther", v)}
                error={errors.facultyOther}
              />
            )}

            <RadioGroup
              id="course-reg-department"
              name="course-reg-department"
              legend={t("Department / Major", "القسم / التخصص")}
              options={toOptions(COURSE_REG_DEPARTMENT_OPTIONS, deptLabelsAr, lang)}
              value={values.department}
              onChange={(v) => updateField("department", v)}
              error={errors.department}
            />
            {values.department === "Other" && (
              <TextField
                id="course-reg-departmentOther"
                label={t("Department / Major — Other", "القسم / التخصص — أخرى")}
                value={values.departmentOther}
                onChange={(v) => updateField("departmentOther", v)}
                error={errors.departmentOther}
              />
            )}

            <RadioGroup
              id="course-reg-academicYear"
              name="course-reg-academicYear"
              legend={t("Academic Year", "السنة الدراسية")}
              options={toOptions(COURSE_REG_ACADEMIC_YEAR_OPTIONS, yearLabelsAr, lang)}
              value={values.academicYear}
              onChange={(v) => updateField("academicYear", v)}
              error={errors.academicYear}
              compact
            />
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 3}
          aria-labelledby="course-reg-step-title"
        >
          <legend className="sr-only">{t("Consent & submit", "الموافقة والإرسال")}</legend>
          <Consent
            checked={dataConsent}
            purpose={t("process my course registration", "معالجة تسجيلي في الدورات")}
            error={errors.dataConsent}
            onChange={(checked) => {
              setDataConsent(checked);
              setErrors((prev) => ({ ...prev, dataConsent: undefined }));
            }}
          />
        </fieldset>

        {phase === "failed" && (
          <div className="form-alert" role="alert">
            <CircleAlert size={20} aria-hidden />
            <p>
              {errorReason === "disabled"
                ? t(
                    "Course registration is currently paused until the Enrollments database includes a Course relation property.",
                    "التسجيل في الدورات متوقف مؤقتًا لحين إضافة حقل ربط الدورات في قاعدة بيانات التسجيلات.",
                  )
                : errorReason === "full"
                  ? t(
                      "One or more selected courses are now full. Please review your selection.",
                      "اكتمل العدد في إحدى الدورات المختارة. يرجى مراجعة اختيارك.",
                    )
                  : errorReason === "ineligible"
                    ? t(
                        "One or more selected courses are no longer open for registration.",
                        "إحدى الدورات المختارة لم تعد متاحة للتسجيل.",
                      )
                    : errorReason === "rate_limited"
                      ? t(
                          "Too many requests were sent. Please wait a moment and try again.",
                          "تم إرسال عدد كبير من الطلبات. انتظر قليلًا ثم أعد المحاولة.",
                        )
                      : errorMessage ||
                        t(
                          "We couldn’t submit your registration right now. Your draft is saved locally.",
                          "تعذّر إرسال تسجيلك حاليًا. مسودتك محفوظة محليًا.",
                        )}
            </p>
          </div>
        )}

        <div className="form-nav">
          {step > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => {
                focusHeadingRef.current = true;
                setStep((current) => Math.max(current - 1, 0));
              }}
            >
              {t("Back", "رجوع")}
            </button>
          )}
          {step < steps.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary form-next"
              disabled={busy || (step === 0 && openCourses.status === "ready" && openCourses.data.length === 0)}
              onClick={nextStep}
            >
              {t("Continue", "متابعة")}
            </button>
          ) : (
            <button type="submit" className="btn btn-primary form-next" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle className="spin" size={18} aria-hidden />
                  <span>{t("Submitting…", "جارٍ الإرسال…")}</span>
                </>
              ) : (
                <span>{t("Submit registration", "إرسال التسجيل")}</span>
              )}
            </button>
          )}
        </div>

        <p className="form-privacy">
          <ShieldCheck size={16} aria-hidden />
          {t(
            "Text drafts save locally for 7 days. Consent is never persisted in browser storage.",
            "تُحفظ المسودات النصية محليًا لمدة ٧ أيام. لا تُحفظ الموافقة في المتصفح أبدًا.",
          )}
        </p>
      </form>
    </div>
  );
}
