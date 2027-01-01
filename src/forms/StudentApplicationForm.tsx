"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle, ShieldCheck, Trash2 } from "lucide-react";
import {
  EMPTY_STUDENT_DRAFT,
  STUDENT_ACADEMIC_YEAR_OPTIONS,
  STUDENT_DEPARTMENT_OPTIONS,
  STUDENT_FACULTY_OPTIONS,
  STUDENT_UNIVERSITY_OPTIONS,
  countStudentNameParts,
  isValidStudentEmail,
  isValidStudentPhone,
  normalizeStudentDigits,
  normalizeStudentFullName,
  type StudentDraftValues,
} from "../../shared/student-application";
import { formatDate, formatNumber, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content, type Course } from "../services";
import {
  StudentApplicationSubmitError,
  submitStudentApplication,
} from "../services/student-application";
import { ButtonLink, ErrorState } from "../components/ui";
import { Consent, Stepper, TextField } from "./fields";
import { StudentTrackSelect, type StudentTrackOption } from "./StudentTrackSelect";
import { clearStudentDraft, loadStudentDraft, saveStudentDraft } from "./student-draft";

type FormErrors = Partial<Record<keyof StudentDraftValues | "dataConsent", string>>;

const uniLabelsAr: Record<(typeof STUDENT_UNIVERSITY_OPTIONS)[number], string> = {
  "Capital University": "جامعة العاصمة",
  "Helwan National University": "جامعة حلوان الأهلية",
  "Cairo University": "جامعة القاهرة",
  "Ain Shams University": "جامعة عين شمس",
  Other: "أخرى",
};

const facultyLabelsAr: Record<(typeof STUDENT_FACULTY_OPTIONS)[number], string> = {
  "Faculty of Computers and Artificial Intelligence": "كلية الحاسبات والذكاء الاصطناعي",
  "Faculty of Engineering": "كلية الهندسة",
  "Faculty of Science": "كلية العلوم",
  Other: "أخرى",
};

const deptLabelsAr: Record<(typeof STUDENT_DEPARTMENT_OPTIONS)[number], string> = {
  "Computer Science (CS)": "علوم الحاسب (CS)",
  "Artificial Intelligence (AI)": "الذكاء الاصطناعي (AI)",
  "Information Systems (IS)": "نظم المعلومات (IS)",
  "Information Technology (IT)": "تكنولوجيا المعلومات (IT)",
  "Software Engineering (SE)": "هندسة البرمجيات (SE)",
  Other: "أخرى",
};

const yearLabelsAr: Record<(typeof STUDENT_ACADEMIC_YEAR_OPTIONS)[number], string> = {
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
): StudentTrackOption[] {
  return values.map((value) => ({ value, label: lang === "ar" ? arMap[value] : value }));
}

function StudentRadioGroup({
  id,
  name,
  legend,
  error,
  options,
  value,
  onChange,
  compact = false,
}: {
  id: string;
  name: string;
  legend: string;
  error?: string;
  options: StudentTrackOption[];
  value: string;
  onChange: (next: string) => void;
  compact?: boolean;
}) {
  return (
    <fieldset
      id={id}
      className={`radio-group ${compact ? "is-compact" : ""} ${error ? "has-error" : ""}`}
      aria-describedby={error ? `${id}-error` : undefined}
      tabIndex={-1}
    >
      <legend className="field-label">
        {legend}
        <span className="field-required" aria-hidden>
          *
        </span>
      </legend>
      <div className="radio-options">
        {options.map((opt) => {
          const checked = value === opt.value;
          return (
            <label key={opt.value} className={`radio-option ${checked ? "is-checked" : ""}`}>
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => onChange(opt.value)}
              />
              <span className="radio-dot" aria-hidden />
              <span className="radio-text">{opt.label}</span>
            </label>
          );
        })}
      </div>
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

export default function StudentApplicationForm() {
  const t = useT();
  const { lang } = useLang();
  const courseResource = useResource<Course[]>(
    (signal) => content.listOpenCourses(lang, signal),
    [lang],
  );
  const courseOptions: StudentTrackOption[] =
    courseResource.status === "ready"
      ? courseResource.data.map((course) => ({ value: course.id, label: course.title }))
      : [];
  const availableCourses = courseResource.status === "ready" ? courseResource.data : undefined;
  const isOtherCourse = (id: string) =>
    courseResource.status === "ready" &&
    courseResource.data.some((course) => course.id === id && course.title === "Other");
  const steps = [
    {
      label: t("Personal", "البيانات"),
      title: t("Personal information", "البيانات الشخصية"),
      description: t(
        "Add your contact details so we can follow up on your application.",
        "أدخل بيانات التواصل لمتابعة طلبك.",
      ),
    },
    {
      label: t("Academic", "الدراسة"),
      title: t("Academic information", "المعلومات الأكاديمية"),
      description: t(
        "Tell us about your university, faculty, and current year.",
        "أخبرنا عن جامعتك وكليتك وسنتك الدراسية.",
      ),
    },
    {
      label: t("Learning tracks", "المسارات التعليمية"),
      title: t("Preferred learning tracks", "المسارات التعليمية المفضّلة"),
      description: t(
        "Choose one required track and an optional second track.",
        "اختر مسارًا واحدًا إلزاميًا ومسارًا ثانيًا اختياريًا.",
      ),
    },
    {
      label: t("Consent", "الموافقة"),
      title: t("Data processing consent", "الموافقة على معالجة البيانات"),
      description: t(
        "Review the consent details before submitting your application.",
        "راجع تفاصيل الموافقة قبل إرسال طلبك.",
      ),
    },
  ];
  const stepFields: (keyof FormErrors)[][] = [
    ["fullName", "whatsAppNumber", "email"],
    [
      "university",
      "universityOther",
      "faculty",
      "facultyOther",
      "department",
      "departmentOther",
      "academicYear",
    ],
    [
      "firstLearningTrack",
      "firstLearningTrackOther",
      "secondLearningTrack",
      "secondLearningTrackOther",
    ],
    ["dataConsent"],
  ];

  const [ready, setReady] = useState(false);
  const [values, setValues] = useState<StudentDraftValues>({ ...EMPTY_STUDENT_DRAFT });
  // Data Consent MUST always start unchecked and NEVER be restored from drafts.
  const [dataConsent, setDataConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [phase, setPhase] = useState<"idle" | "submitting" | "failed">("idle");
  const [errorReason, setErrorReason] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const receiptRef = useRef<HTMLHeadingElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusFieldRef = useRef<keyof FormErrors | null>(null);
  const focusHeadingRef = useRef(false);
  const skipFirstSave = useRef(true);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!availableCourses) return;
    const availableIds = new Set(availableCourses.map((course) => course.id));
    setValues((current) => {
      const clearFirst =
        Boolean(current.firstLearningTrack) && !availableIds.has(current.firstLearningTrack);
      const clearSecond =
        Boolean(current.secondLearningTrack) && !availableIds.has(current.secondLearningTrack);
      if (!clearFirst && !clearSecond) return current;
      return {
        ...current,
        firstLearningTrack: clearFirst ? "" : current.firstLearningTrack,
        firstLearningTrackOther: clearFirst ? "" : current.firstLearningTrackOther,
        secondLearningTrack: clearSecond ? "" : current.secondLearningTrack,
        secondLearningTrackOther: clearSecond ? "" : current.secondLearningTrackOther,
      };
    });
  }, [availableCourses]);

  // Restore saved local draft on mount (with clean loading state transition).
  useEffect(() => {
    const restored = loadStudentDraft();
    if (restored) {
      setValues(restored.values);
      setSavedAt(restored.savedAt);
    }
    setReady(true);
  }, []);

  // Debounced draft save (excludes Data Consent and honeypot/anti-spam values).
  useEffect(() => {
    if (!ready || reference) return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const ts = saveStudentDraft(values);
      if (ts) setSavedAt(ts);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [ready, values, reference]);

  useEffect(() => {
    if (reference) receiptRef.current?.focus();
  }, [reference]);

  useEffect(() => {
    if (focusFieldRef.current) {
      const field = focusFieldRef.current;
      focusFieldRef.current = null;
      document.getElementById(field === "dataConsent" ? "consent" : field)?.focus();
    } else if (focusHeadingRef.current) {
      focusHeadingRef.current = false;
      stepHeadingRef.current?.focus();
    }
  }, [step]);

  function update<K extends keyof StudentDraftValues>(key: K, next: string) {
    setValues((prev) => {
      const updated = { ...prev, [key]: next };
      if (key === "university" && next !== "Other") updated.universityOther = "";
      if (key === "faculty" && next !== "Other") updated.facultyOther = "";
      if (key === "department" && next !== "Other") updated.departmentOther = "";
      if (key === "firstLearningTrack") {
        if (!isOtherCourse(next)) updated.firstLearningTrackOther = "";
        // Revalidate Second Learning Track: clear if it collides with First.
        if (next && updated.secondLearningTrack === next) {
          updated.secondLearningTrack = "";
          updated.secondLearningTrackOther = "";
        }
      }
      if (key === "secondLearningTrack" && !isOtherCourse(next)) {
        updated.secondLearningTrackOther = "";
      }
      return updated;
    });
    setErrors((prev) => {
      const nextErrs = { ...prev, [key]: undefined };
      if (key === "university" && next !== "Other") nextErrs.universityOther = undefined;
      if (key === "faculty" && next !== "Other") nextErrs.facultyOther = undefined;
      if (key === "department" && next !== "Other") nextErrs.departmentOther = undefined;
      if (key === "firstLearningTrack") {
        if (!isOtherCourse(next)) nextErrs.firstLearningTrackOther = undefined;
        nextErrs.secondLearningTrack = undefined;
        nextErrs.secondLearningTrackOther = undefined;
      }
      if (key === "secondLearningTrack" && !isOtherCourse(next)) {
        nextErrs.secondLearningTrackOther = undefined;
      }
      return nextErrs;
    });
  }

  function validate(): FormErrors {
    const found: FormErrors = {};
    const req = t("This field is required.", "هذا الحقل مطلوب.");
    const otherReq = t("Please specify your choice.", "يرجى تحديد اختيارك.");

    if (countStudentNameParts(values.fullName) < 3) {
      found.fullName = t(
        "Enter at least three name parts (e.g. Ahmed Mohamed Ali).",
        "أدخل الاسم الثلاثي على الأقل (مثل: أحمد محمد علي).",
      );
    }
    if (!isValidStudentPhone(values.whatsAppNumber)) {
      found.whatsAppNumber = t(
        "Enter a valid WhatsApp number (8–15 digits).",
        "أدخل رقم واتساب صحيحًا من ٨ إلى ١٥ رقمًا.",
      );
    }
    if (!isValidStudentEmail(values.email)) {
      found.email = t(
        "Enter a valid email address, like student@example.com.",
        "أدخل بريدًا إلكترونيًا صحيحًا مثل student@example.com.",
      );
    }

    if (!values.university) found.university = req;
    else if (values.university === "Other" && values.universityOther.trim().length < 2) {
      found.universityOther = otherReq;
    }

    if (!values.faculty) found.faculty = req;
    else if (values.faculty === "Other" && values.facultyOther.trim().length < 2) {
      found.facultyOther = otherReq;
    }

    if (!values.department) found.department = req;
    else if (values.department === "Other" && values.departmentOther.trim().length < 2) {
      found.departmentOther = otherReq;
    }

    if (!values.academicYear) found.academicYear = req;

    const selectedFirst =
      courseResource.status === "ready"
        ? courseResource.data.find((course) => course.id === values.firstLearningTrack)
        : undefined;
    if (courseResource.status !== "ready" || courseResource.data.length === 0) {
      found.firstLearningTrack = t(
        "Courses open for registration are unavailable. Retry loading them before continuing.",
        "الدورات المفتوحة للتسجيل غير متاحة. أعد تحميلها قبل المتابعة.",
      );
    } else if (!selectedFirst) {
      found.firstLearningTrack = t("Choose your first learning track.", "اختر المسار التعليمي الأول.");
    } else if (
      selectedFirst.title === "Other" &&
      values.firstLearningTrackOther.trim().length < 2
    ) {
      found.firstLearningTrackOther = otherReq;
    }

    if (values.secondLearningTrack) {
      const selectedSecond =
        courseResource.status === "ready"
          ? courseResource.data.find((course) => course.id === values.secondLearningTrack)
          : undefined;
      if (!selectedSecond) {
        found.secondLearningTrack = t(
          "Choose an available course open for registration.",
          "اختر دورة متاحة ومفتوحة للتسجيل.",
        );
      } else if (values.secondLearningTrack === values.firstLearningTrack) {
        found.secondLearningTrack = t(
          "Choose a different track from your first choice.",
          "اختر مسارًا مختلفًا عن المسار الأول.",
        );
      } else if (
        selectedSecond.title === "Other" &&
        values.secondLearningTrackOther.trim().length < 2
      ) {
        found.secondLearningTrackOther = otherReq;
      }
    }

    if (!dataConsent) {
      found.dataConsent = t(
        "Please confirm consent so we can process your student application.",
        "يرجى تأكيد الموافقة لنتمكن من معالجة طلبك.",
      );
    }

    return found;
  }

  function nextStep() {
    const found = validate();
    const currentFields = stepFields[step];
    const currentErrors: FormErrors = {};
    for (const key of currentFields) currentErrors[key] = found[key];
    setErrors((prev) => ({ ...prev, ...currentErrors }));

    const firstError = currentFields.find((key) => currentErrors[key]);
    if (firstError) {
      document.getElementById(firstError === "dataConsent" ? "consent" : firstError)?.focus();
      return;
    }

    focusHeadingRef.current = true;
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    if (step < steps.length - 1) {
      nextStep();
      return;
    }

    const found = validate();
    setErrors(found);
    const firstKey = (Object.keys(found) as (keyof FormErrors)[])[0];
    if (firstKey) {
      const invalidStep = stepFields.findIndex((fields) => fields.includes(firstKey));
      if (invalidStep >= 0 && invalidStep !== step) {
        focusFieldRef.current = firstKey;
        setStep(invalidStep);
      } else {
        document.getElementById(firstKey === "dataConsent" ? "consent" : firstKey)?.focus();
      }
      return;
    }

    submittingRef.current = true;
    setPhase("submitting");
    setErrorReason(null);
    setErrorMessage(null);

    try {
      const result = await submitStudentApplication({
        fullName: normalizeStudentFullName(values.fullName),
        whatsAppNumber: normalizeStudentDigits(values.whatsAppNumber).trim(),
        email: values.email.trim(),
        university: values.university,
        universityOther: values.university === "Other" ? values.universityOther.trim() : "",
        faculty: values.faculty,
        facultyOther: values.faculty === "Other" ? values.facultyOther.trim() : "",
        department: values.department,
        departmentOther: values.department === "Other" ? values.departmentOther.trim() : "",
        academicYear: values.academicYear,
        firstLearningTrack: values.firstLearningTrack,
        firstLearningTrackOther: isOtherCourse(values.firstLearningTrack)
          ? values.firstLearningTrackOther.trim()
          : "",
        secondLearningTrack: values.secondLearningTrack,
        secondLearningTrackOther: isOtherCourse(values.secondLearningTrack)
          ? values.secondLearningTrackOther.trim()
          : "",
        dataConsent: true,
        website: honeypot,
      });

      // Clear ONLY the student draft after confirmed successful server submission.
      clearStudentDraft();
      setSavedAt(null);
      setValues({ ...EMPTY_STUDENT_DRAFT });
      setDataConsent(false);
      setHoneypot("");
      setErrors({});
      setStep(0);
      setReference(result.reference);
      setPhase("idle");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      // Preserve student draft on validation, network, or server failures.
      setPhase("failed");
      if (err instanceof StudentApplicationSubmitError) {
        setErrorReason(err.reason);
        setErrorMessage(err.serverMessage ?? null);
      } else {
        setErrorReason("unavailable");
      }
    } finally {
      submittingRef.current = false;
    }
  }

  function handleClearDraft() {
    clearStudentDraft();
    setSavedAt(null);
    setValues({ ...EMPTY_STUDENT_DRAFT });
    setDataConsent(false);
    setErrors({});
    setStep(0);
  }

  if (!ready) {
    return (
      <div className="form-card" role="status" aria-label={t("Loading form", "جارٍ تحميل الاستمارة")}>
        <LoaderCircle className="spin" size={24} aria-hidden />
      </div>
    );
  }

  if (reference) {
    return (
      <div className="form-card receipt" role="status">
        <span className="receipt-icon">
          <CircleCheck size={34} aria-hidden />
        </span>
        <h2 ref={receiptRef} tabIndex={-1}>
          {t("Student application received", "تم استلام طلب الطالب")}
        </h2>
        <dl className="receipt-list">
          <div>
            <dt>{t("Reference", "الرقم المرجعي")}</dt>
            <dd dir="ltr">{reference}</dd>
          </div>
        </dl>
        <p>
          {t(
            "Thank you for applying as a learner in ONLINE’s community. We’ll contact you about upcoming learning programs.",
            "شكرًا لتقديمك كمتعلّم في مجتمع ONLINE. سنتواصل معك بشأن البرامج التعليمية القادمة.",
          )}
        </p>
        <div className="hero-actions">
          <ButtonLink to={href("home")}>{t("Back to home", "العودة إلى الرئيسية")}</ButtonLink>
          <button type="button" className="btn btn-secondary" onClick={() => setReference(null)}>
            {t("Submit another application", "إرسال طلب آخر")}
          </button>
        </div>
      </div>
    );
  }

  const busy = phase === "submitting";
  return (
    <div className="form-card recruitment-form-card application-step-form-card">
      {savedAt && (
        <div className="draft-bar" role="status">
          <span>
            {t("Draft saved locally", "تم حفظ المسودة محليًا")} ·{" "}
            {formatDate(new Date(savedAt).toISOString(), lang, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </span>
          <button type="button" className="draft-clear" onClick={handleClearDraft}>
            <Trash2 size={14} aria-hidden />
            {t("Clear draft", "مسح المسودة")}
          </button>
        </div>
      )}

      <form noValidate onSubmit={handleSubmit} aria-busy={busy}>
        {/* Invisible anti-spam honeypot */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="student-website">Website</label>
          <input
            id="student-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <Stepper steps={steps.map(({ label }) => label)} current={step} />
        <div className="recruitment-step-heading">
          <span className="form-step-count">
            {t("Step", "الخطوة")} {formatNumber(step + 1, lang)} {t("of", "من")}{" "}
            {formatNumber(steps.length, lang)}
          </span>
          <h2 ref={stepHeadingRef} id="student-step-title" className="form-step-title" tabIndex={-1}>
            {steps[step].title}
          </h2>
          <p>{steps[step].description}</p>
        </div>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 0}
          aria-labelledby="student-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">01</span>
            {t("Personal information", "البيانات الشخصية")}
          </legend>
          <div className="form-fields">
            <TextField
              id="fullName"
              label={t("Full Name", "الاسم الكامل")}
              autoComplete="name"
              hint={t(
                "Enter at least three name parts in Arabic or English.",
                "أدخل الاسم الثلاثي على الأقل بالعربية أو الإنجليزية.",
              )}
              placeholder={t("e.g. Ahmed Mohamed Ali", "مثل: أحمد محمد علي")}
              value={values.fullName}
              onChange={(v) => update("fullName", v)}
              error={errors.fullName}
            />
            <TextField
              id="whatsAppNumber"
              label={t("WhatsApp Number", "رقم الواتساب")}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              ltr
              placeholder="+20 1XX XXX XXXX"
              value={values.whatsAppNumber}
              onChange={(v) => update("whatsAppNumber", v)}
              error={errors.whatsAppNumber}
            />
            <TextField
              id="email"
              label={t("Email Address", "البريد الإلكتروني")}
              type="email"
              inputMode="email"
              autoComplete="email"
              ltr
              value={values.email}
              onChange={(v) => update("email", v)}
              error={errors.email}
            />
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 1}
          aria-labelledby="student-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">02</span>
            {t("Academic information", "المعلومات الأكاديمية")}
          </legend>
          <div className="form-fields form-fields-single">
            <StudentRadioGroup
              id="university"
              name="student-university"
              legend={t("University", "الجامعة")}
              options={toOptions(STUDENT_UNIVERSITY_OPTIONS, uniLabelsAr, lang)}
              value={values.university}
              onChange={(v) => update("university", v)}
              error={errors.university}
            />
            {values.university === "Other" && (
              <div className="conditional-field">
                <TextField
                  id="universityOther"
                  label={t("Specify your university", "حدّد جامعتك")}
                  value={values.universityOther}
                  onChange={(v) => update("universityOther", v)}
                  error={errors.universityOther}
                />
              </div>
            )}

            <StudentRadioGroup
              id="faculty"
              name="student-faculty"
              legend={t("Faculty", "الكلية")}
              options={toOptions(STUDENT_FACULTY_OPTIONS, facultyLabelsAr, lang)}
              value={values.faculty}
              onChange={(v) => update("faculty", v)}
              error={errors.faculty}
            />
            {values.faculty === "Other" && (
              <div className="conditional-field">
                <TextField
                  id="facultyOther"
                  label={t("Specify your faculty", "حدّد كليتك")}
                  value={values.facultyOther}
                  onChange={(v) => update("facultyOther", v)}
                  error={errors.facultyOther}
                />
              </div>
            )}

            <StudentRadioGroup
              id="department"
              name="student-department"
              legend={t("Department / Major", "القسم / التخصص")}
              options={toOptions(STUDENT_DEPARTMENT_OPTIONS, deptLabelsAr, lang)}
              value={values.department}
              onChange={(v) => update("department", v)}
              error={errors.department}
            />
            {values.department === "Other" && (
              <div className="conditional-field">
                <TextField
                  id="departmentOther"
                  label={t("Specify your department / major", "حدّد قسمك أو تخصصك")}
                  value={values.departmentOther}
                  onChange={(v) => update("departmentOther", v)}
                  error={errors.departmentOther}
                />
              </div>
            )}

            <StudentRadioGroup
              id="academicYear"
              name="student-academicYear"
              legend={t("Academic Year", "السنة الدراسية")}
              options={toOptions(STUDENT_ACADEMIC_YEAR_OPTIONS, yearLabelsAr, lang)}
              value={values.academicYear}
              onChange={(v) => update("academicYear", v)}
              error={errors.academicYear}
              compact
            />
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 2}
          aria-labelledby="student-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">03</span>
            {t("Preferred learning tracks", "المسارات التعليمية المفضّلة")}
          </legend>
          <p className="field-hint student-track-hint">
            {t(
              "Choose one required learning track and optionally a different second track (maximum two).",
              "اختر مسارًا تعليميًا واحدًا إلزاميًا، ويمكنك اختيار مسار ثانٍ مختلف اختياريًا (بحد أقصى مسارين).",
            )}
          </p>
          <div className="form-fields form-fields-single">
            <StudentTrackSelect
              id="firstLearningTrack"
              label={t("First Learning Track", "المسار التعليمي الأول")}
              placeholder={
                courseResource.status === "loading"
                  ? t("Loading courses open for registration…", "جارٍ تحميل الدورات المفتوحة للتسجيل…")
                  : t("Select your first learning track", "اختر المسار التعليمي الأول")
              }
              searchPlaceholder={t("Search learning tracks…", "ابحث في المسارات التعليمية…")}
              options={courseOptions}
              value={values.firstLearningTrack}
              onChange={(v) => update("firstLearningTrack", v)}
              error={errors.firstLearningTrack}
              disabled={courseResource.status !== "ready" || courseOptions.length === 0}
            />
            {courseResource.status === "error" && <ErrorState onRetry={courseResource.retry} />}
            {courseResource.status === "loading" && (
              <p className="field-hint" role="status">
                {t("Loading courses open for registration…", "جارٍ تحميل الدورات المفتوحة للتسجيل…")}
              </p>
            )}
            {courseResource.status === "ready" && courseOptions.length === 0 && (
              <p className="field-hint" role="status">
                {t("No courses are open for registration right now.", "لا توجد دورات مفتوحة للتسجيل حاليًا.")}
              </p>
            )}
            {isOtherCourse(values.firstLearningTrack) && (
              <div className="conditional-field">
                <TextField
                  id="firstLearningTrackOther"
                  label={t("First Learning Track — Other", "المسار التعليمي الأول — أخرى")}
                  value={values.firstLearningTrackOther}
                  onChange={(v) => update("firstLearningTrackOther", v)}
                  error={errors.firstLearningTrackOther}
                />
              </div>
            )}

            <StudentTrackSelect
              id="secondLearningTrack"
              label={t("Second Learning Track", "المسار التعليمي الثاني")}
              optional
              hint={t(
                "Optional. Your first track choice is disabled here so both selections stay unique.",
                "اختياري. تم تعطيل مسارك الأول هنا لضمان اختلاف الاختيارين.",
              )}
              placeholder={t("Optional second learning track", "مسار تعليمي ثانٍ (اختياري)")}
              searchPlaceholder={t("Search learning tracks…", "ابحث في المسارات التعليمية…")}
              options={courseOptions}
              value={values.secondLearningTrack}
              disabledValues={values.firstLearningTrack ? [values.firstLearningTrack] : []}
              onChange={(v) => update("secondLearningTrack", v)}
              error={errors.secondLearningTrack}
              disabled={courseResource.status !== "ready" || courseOptions.length === 0}
            />
            {isOtherCourse(values.secondLearningTrack) && (
              <div className="conditional-field">
                <TextField
                  id="secondLearningTrackOther"
                  label={t("Second Learning Track — Other", "المسار التعليمي الثاني — أخرى")}
                  value={values.secondLearningTrackOther}
                  onChange={(v) => update("secondLearningTrackOther", v)}
                  error={errors.secondLearningTrackOther}
                />
              </div>
            )}
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 3}
          aria-labelledby="student-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">04</span>
            {t("Data processing consent", "الموافقة على معالجة البيانات")}
          </legend>
          <Consent
            checked={dataConsent}
            purpose={t(
              "process my student registration and contact me about ONLINE learning programs",
              "معالجة تسجيلي كطالب والتواصل معي بشأن برامج ONLINE التعليمية",
            )}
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
              {errorReason === "rate_limited"
                ? t(
                    "Too many requests were sent. Please wait a moment and try again.",
                    "تم إرسال عدد كبير من الطلبات. انتظر قليلًا ثم أعد المحاولة.",
                  )
                : errorReason === "not_configured"
                  ? t(
                      "Student applications are temporarily unavailable while integration setup finishes. Your draft is saved locally.",
                      "تقديم الطلاب غير متاح مؤقتًا لحين استكمال إعداد الربط. مسودتك محفوظة محليًا.",
                    )
                  : errorReason === "access_denied"
                    ? t(
                        "Unable to reach the student database right now. Your draft is saved locally.",
                        "تعذّر الوصول إلى قاعدة بيانات الطلاب حاليًا. مسودتك محفوظة محليًا.",
                      )
                    : errorReason === "invalid"
                      ? errorMessage ||
                        t(
                          "Please review your answers and try again.",
                          "يرجى مراجعة إجاباتك ثم إعادة المحاولة.",
                        )
                      : errorMessage ||
                        t(
                          "We couldn’t submit your student application right now. Your draft is saved locally.",
                          "تعذّر إرسال طلب الطالب حاليًا. مسودتك محفوظة محليًا.",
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
              disabled={busy}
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
                <span>{t("Submit student application", "إرسال طلب الطالب")}</span>
              )}
            </button>
          )}
        </div>

        <p className="form-privacy">
          <ShieldCheck size={16} aria-hidden />
          {t(
            "Ordinary form fields save locally as a draft for 7 days. Consent is never saved and student records remain private.",
            "تُحفظ الحقول العادية كمسودة محلية لمدة ٧ أيام. لا تُحفظ الموافقة وتبقى بيانات الطلاب خاصة.",
          )}
        </p>
      </form>
    </div>
  );
}
